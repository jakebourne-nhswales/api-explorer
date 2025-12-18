import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import { GoogleAuth } from "google-auth-library";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.use(cors());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

const APIGEE_ORG = process.env.APIGEE_ORG || "apim-apigee-test";
const APIGEE_PORTAL = process.env.APIGEE_PORTAL || "apim-apigee-test-nhswalesnonprod";

/* --------------------------------------------------------
   GOOGLE AUTH
-------------------------------------------------------- */
const auth = new GoogleAuth({
  scopes: ["https://www.googleapis.com/auth/cloud-platform"]
});

async function getAccessToken() {
    return "ya29.a0Aa7pCA-z1CZ87VtB-IeAppdmcAtHcsxMppLXAPZ4iAPYy9GOTjnYsG6cBcbbvqsD7pZmmFP4ijUmoGTKy6Ek_iynXIRs4d3z9bisFQsp7wv-FH0rvNZL1mKpjPhCKI4073xk8TIdpzO199-nEQCgI7FiqkpSPXi3gYKkhBg6FIAjb-lWiJ6v8eJuMiMUauUYqyyNIz5cNJgL2BNb02D5n2KSr2KwTdzYiRa6lLtxU35YSC2GOXk1UqjZznTtvWNp3Ku-DU2uOLW-mHoUhRspi7uLYvTXOwvuCSw8_Cm8jQhGY9MuiQgdwaE7htH2LrMDcAxmhQIwEt2KLUB7iCwoakkfdylEXnE3fnn8aCgYKAWkSARMSFQHGX2MiKQzO2AdomXTG4aIOSklXAQ0363";

  //const client = await auth.getClient();
  //const { token } = await client.getAccessToken();
  //return token;
}

/* --------------------------------------------------------
   FETCH APIGEE DATA (NODE ONLY)
-------------------------------------------------------- */
async function fetchApigee(path) {
  const token = await getAccessToken();

    //console.log(`https://apigee.googleapis.com/v1/${path}`);

    const res = await fetch(
        `https://apigee.googleapis.com/v1/${path}`,
        {
        headers: { Authorization: `Bearer ${token}` }
        }
    );

    if (!res.ok) {
        throw new Error(await res.text());
    }

  return res.json();
}

/* --------------------------------------------------------
   API ENDPOINT FOR FRONTEND
-------------------------------------------------------- */
app.get("/api/apis", async (req, res) => {
    try {
      const APIGEE_ORGS = ["apim-apigee-test", "apim-apigee-prod"];
      const APIGEE_PORTALS = {
        "apim-apigee-test": "apim-apigee-test-nhswalesnonprod",
        "apim-apigee-prod": "apim-apigee-prod-nhswales"
      };
  
      const allApis = [];
      const ENV_CATEGORY_REGEX = /^(Dev|SIT|Sandbox|UAT|Prod)\s+Environment$/i;
      const TITLE_ENV_REGEX = /\((Dev|SIT|Sandbox|UAT|Prod)\s+Environment\)/i;
  
      for (const org of APIGEE_ORGS) {
        const site = APIGEE_PORTALS[org];
        if (!site) {
          console.warn(`No site mapping found for org ${org}, skipping`);
          continue;
        }
  
        // Use 'sites' instead of 'portals' in path
        const categoriesPath = `organizations/${org}/sites/${site}/apicategories`;
        const docsPath = `organizations/${org}/sites/${site}/apidocs?pageSize=1000`;
  
        const orgCategoriesRes = await fetchApigee(categoriesPath);
        const orgDocsRes = await fetchApigee(docsPath);
  
        const categories = Array.isArray(orgCategoriesRes?.data) ? orgCategoriesRes.data : [];
        const docs = Array.isArray(orgDocsRes?.data) ? orgDocsRes.data : [];
  
        // Build category lookup (exclude ENV categories)
        const categoryLookup = {};
        categories.forEach(cat => {
          if (cat?.id && cat?.name && !ENV_CATEGORY_REGEX.test(cat.name)) {
            const cleanName = cat.name.replace(/^Environment:\s*/i, "").trim();
            categoryLookup[cat.id] = cleanName;
          }
        });
  
        // Parse docs
        docs.forEach(doc => {
          const rawTitle = doc?.title || "";
          const match = rawTitle.match(TITLE_ENV_REGEX);
          const environment = match ? match[1] : "Unknown";
          const cleanTitle = rawTitle.replace(TITLE_ENV_REGEX, "").trim();
  
          const categoriesForDoc = (doc?.categoryIds || [])
            .map(id => categoryLookup[id])
            .filter(Boolean);
  
          allApis.push({
            title: cleanTitle,
            description: doc?.description || "",
            environments: [environment],
            categories: categoriesForDoc,
            org
          });
        });
      }
  
      // Consolidate duplicates
      const apiMap = new Map();
      allApis.forEach(api => {
        if (!apiMap.has(api.title)) {
          apiMap.set(api.title, {
            title: api.title,
            description: api.description,
            environments: new Set(api.environments),
            categories: new Set(api.categories),
            orgs: new Set([api.org])
          });
        } else {
          const entry = apiMap.get(api.title);
          api.environments.forEach(e => entry.environments.add(e));
          api.categories.forEach(c => entry.categories.add(c));
          entry.orgs.add(api.org);
          if (!entry.description && api.description) entry.description = api.description;
        }
      });
  
      const consolidatedApis = Array.from(apiMap.values()).map(api => ({
        title: api.title,
        description: api.description,
        environments: Array.from(api.environments).sort(),
        categories: Array.from(api.categories).sort(),
        orgs: Array.from(api.orgs)
      }));
  
      res.json(consolidatedApis);
  
    } catch (err) {
      console.error("Apigee fetch failed:", err);
      res.json([]);
    }
  });
  
  
    
  
    

/* --------------------------------------------------------
   START SERVER
-------------------------------------------------------- */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
