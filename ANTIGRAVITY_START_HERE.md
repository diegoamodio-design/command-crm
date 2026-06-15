# Antigravity Start Here - Legacy Command CRM

This repo is ready for Antigravity product QA on branch
`codex/mvp-qa-fixes`. Produce a product QA report only.

## Read First

Read these files before testing:

- `README.md`
- `AGENTS.md`
- `HANDOFF.md`
- `CODEX_QA_REPORT.md`
- `package.json`
- `.env.example`
- `prisma/schema.prisma`

## Run Locally

```bash
npm install
npx prisma generate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Primary Product QA Workflow

Test this business flow end to end:

```text
New Inquiry -> Lead -> Charter Request -> Quote -> Approved Quote -> Trip -> Trip Checklist -> Post-flight Follow-up
```

## Primary Sections To Test

- Dashboard
- Leads
- Clients
- Charter Requests
- Quotes
- Trips
- Fleet
- Tasks
- Documents
- Reports

## Starter Sections To Sanity Check

- Aircraft Management
- Jet Cards
- Fractional Ownership
- Aircraft Sales
- Concierge
- Calendar
- Settings

## Known Production Blockers

- No enforced auth/authorization.
- No real Cognito login enforcement.
- No RBAC enforcement.
- No real S3 upload/download.
- No real SES email sending.
- PostgreSQL was schema-validated but not runtime-tested against a live DB.
- AWS App Runner/RDS has not been deployed.
- Document access controls are not production-ready.

## Antigravity Instructions

- Do not rewrite the app.
- Do not redesign the app.
- Do not add features.
- Do not make code changes on the first pass.
- Produce a product QA report only.
- Focus on usability, workflow clarity, dead ends, aviation specificity, and
  internal demo readiness.

## Product QA Focus

Prioritize:

- Whether a Legacy Aviation team member can understand the flow quickly.
- Whether the app feels like a private aviation operating system, not generic SaaS.
- Where buttons or routes lead to dead ends.
- Whether scaffolded sections are clear and safe.
- Whether client profile data is easy to scan.
- Whether quote/trip/checklist flow feels credible for charter operations.
- Whether dashboard, reports, and fleet views support internal demo decisions.
