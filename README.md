# Baraka ERP

Baraka is an open product prototype for exploring finance, procurement, inventory, sales, controls, reporting, and administration workflows for organizations in the UAE.

## Run locally

~~~bash
npm install
npm run dev
~~~

Open the local URL shown by Next.js, usually http://localhost:3000.

## What the current app does

- The manager and employee workspaces are public demo views. The workspace cookie only switches navigation; it is not authentication or access control.
- Most records and workflow changes are stored in the current browser with sample values. They are not shared between users or saved to a business database.
- Finance, approvals, bank matching, credit holds, and exception actions are previews. They do not move money, post ledger entries, enforce order blocks, or create an audit trail.
- The Arabic control currently changes page direction only; most interface copy remains in English.
- Do not enter real customer, employee, supplier, financial, or other confidential data.

## Supabase schema

The SQL migrations are an early schema draft, not a production-ready multi-tenant ERP. Apply them only in an isolated development project. Migration 004 removes broad client access until organization, branch, and role-scoped policies are designed. The schema still needs tenant identifiers, branch-aware authorization, complete audit controls, and reviewed accounting rules before it can hold business data.

The current interface uses browser storage and mock data. Supabase clients and the authenticated admin user route are groundwork for future integration; the operational screens do not load or save those records to Supabase.

## Invoice scanning

The scanner performs OCR in the browser for JPG, PNG, and WebP images up to 8 MB. Azure Document Intelligence is optional and disabled for public uploads by default. To enable it deliberately, configure server-only variables and set AZURE_OCR_PUBLIC_UPLOADS_ENABLED=true:

~~~env
AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT=https://your-resource.cognitiveservices.azure.com
AZURE_DOCUMENT_INTELLIGENCE_KEY=your-secret-key
AZURE_DOCUMENT_INTELLIGENCE_API_VERSION=2024-11-30
AZURE_OCR_PUBLIC_UPLOADS_ENABLED=true
~~~

When enabled, uploaded bills are sent to the configured Azure resource. The route applies image type and size checks and a per-instance request limit. A distributed rate limiter and a privacy/retention policy are still required before enabling this on a public production site. Never use NEXT_PUBLIC_ for the Azure key.

## Validation

~~~bash
npm run lint
npm run build
~~~
