# API Explorer

The **API Explorer** is a lightweight web application that retrieves API documentation and categories from one or more **Apigee X organisations** and presents them in a searchable, filterable catalogue.

It provides a **single consolidated view of APIs** across environments and organisations, making it easier for users to discover and understand available APIs.

---

## Features

- Retrieves **API Docs** and **API Categories** from Apigee X
- Supports **multiple Apigee organisations**
- Consolidates APIs with the same title into a single entry
- Extracts environments from API titles (e.g. `Dev`, `UAT`, `Prod`)
- Displays environments as badges per API
- Category filtering with:
  - Grouped categories (Status, Sandbox Available, Clinical Area)
  - Multi-select checkboxes with **AND logic**
  - API counts per category
  - Disabled categories that would return zero results
- Alphabetical navigation by API title
- Deep-linkable filters via URL parameters
- Simple Bootstrap-based UI

---

## Architecture Overview


- **Backend (Node.js / Express)**  
  Handles all communication with Apigee X, consolidates and normalises API data.

- **Frontend (Static HTML + JavaScript)**  
  Renders the API catalogue and filtering UI.

---

## Prerequisites

- Node.js 18+
- Access to Apigee X Management API
- Credentials with permission to read:
  - API Docs
  - API Categories

---

## Configuration

### Apigee Organisations and Sites

The backend is configured to pull APIs from multiple Apigee organisations and their corresponding sites.

Example configuration in `server.js`:

```js
const APIGEE_ORGS = [
  "apim-apigee-test",
  "apim-apigee-prod"
];

const APIGEE_PORTALS = {
  "apim-apigee-test": "apim-apigee-test-nhswalesnonprod",
  "apim-apigee-prod": "apim-apigee-prod-nhswales"
};
