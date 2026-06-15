# Codex QA Report - Legacy Command CRM

## 1. Executive Summary

The MVP is stable for product QA. It seeds, builds, typechecks, audits cleanly,
renders the requested routes, and the core lead -> charter / quote -> trip /
checklist workflows pass API-backed verification.

This is still not production-ready. Auth and authorization are not enforced, S3
document upload/download is not wired, SES email sending is not wired, and
PostgreSQL was schema-validated but not runtime-tested against a live database.
AWS readiness is partial.

Branch: `codex/mvp-qa-fixes`

Codex QA commit: `a5d6ed9 Codex QA fixes for MVP stability`

## 2. Checks Run

| Command | Result | Notes |
|---|---|---|
| `npm install` | PASS | Installed dependencies and regenerated Prisma. |
| `npx prisma generate` | PASS | Prisma Client generated. |
| `npm run db:seed` | PASS | Seeded SQLite demo database. |
| `npm run lint` | PASS | Runs `tsc --noEmit`. |
| `npm audit --audit-level=moderate` | PASS | 0 vulnerabilities after Next/PostCSS updates. |
| `npm run build` | PASS | Next.js 16 production build passed. |
| `npm run db:use-postgres && DATABASE_URL=... npx prisma validate && npm run db:use-sqlite` | PASS | PostgreSQL provider schema validated only. |
| `docker --version` / `docker compose version` | FAIL | Docker is not installed in this environment. |
| Standalone route sweep | PASS | Main routes and seeded detail routes returned expected statuses. |
| API workflow sweep | PASS | Lead, quote, trip, checklist, and follow-up workflows verified. |

## 3. What Was Broken

- `next@14.2.18` had npm audit security findings.
- Next 16 required App Router `params` and `searchParams` compatibility edits.
- `npm run lint` used removed `next lint` behavior.
- Quote conversion could create duplicate trips on repeat conversion.
- Lead "To Fractional" action sent the internal value `jetcard`.
- `next.config.mjs` allowed all HTTPS image hosts.
- Empty `public/` directory was not tracked, which could affect standalone Docker copy behavior.
- Auth and authorization are still not enforced.

## 4. What I Fixed

- Upgraded to `next@16.2.9`.
- Pinned Node engine to `>=20.9.0`.
- Added a PostCSS override and updated direct PostCSS dependency so audit passes.
- Updated App Router pages and API handlers for promised `params` / `searchParams`.
- Changed `npm run lint` to `tsc --noEmit`.
- Made quote conversion idempotent.
- Aligned lead fractional conversion UI/API naming.
- Removed the broad image remote pattern.
- Added `public/.gitkeep`.
- Updated Dockerfile guidance around migrations.
- Updated `README.md`, `HANDOFF.md`, and `AGENTS.md` with latest status.

## 5. What Still Needs Work

### Critical Before AWS Deployment

- Enforce real authentication and authorization.
- Add Cognito/Auth.js login enforcement and middleware route protection.
- Add RBAC checks for roles and sensitive records.
- Runtime-test PostgreSQL against a live RDS or local Postgres database.
- Wire private S3 document upload/download.
- Wire SES email sending only after approved.
- Configure Secrets Manager/App Runner production environment variables.

### Important Before Internal Demo

- Charter Request create form.
- Quote create/builder flow.
- Docker image build test on a machine with Docker.
- More form validation and visible error states.
- Product QA for dead ends and workflow clarity.

### Nice To Have Later

- EventBridge/Lambda scheduled alert scan.
- Automated Playwright route/workflow tests.
- SES workflow emails.
- More polished empty/loading states after product QA identifies gaps.

## 6. PostgreSQL / AWS Readiness

PostgreSQL status: schema validated only, not runtime-tested. Docker is not
installed locally, so no live Postgres test was practical in this environment.

AWS readiness: partial. Dockerfile, `.dockerignore`, `.env.example`, RDS notes,
S3 wrapper, SES wrapper, Cognito scaffold, and CloudWatch/App Runner direction
exist. The app is not AWS production-ready until live RDS, route protection,
secrets, S3, SES, and App Runner deployment are configured and tested.

Do not convert this CRM to DynamoDB. The app has relational data that belongs in
PostgreSQL.

## 7. Security Notes

- No real secrets were added.
- `.env` is ignored and should remain untracked.
- SQLite DB files are ignored and should remain untracked.
- `npm audit --audit-level=moderate` passes with 0 vulnerabilities.
- All routes and API endpoints are currently public.
- The app handles sensitive client data, VIP notes, travel patterns,
  documents, IDs/passports, invoices, and internal notes.
- Do not expose the app publicly until auth, RBAC, and document access controls
  are implemented.
- S3 objects must remain private when document upload/download is wired.
- AWS keys should not be hardcoded; use IAM roles and Secrets Manager.

## 8. Antigravity Readiness

ANTIGRAVITY_READY: YES

The app is ready for Antigravity product QA because:

- Build passes.
- Seed passes.
- Typecheck passes.
- Audit passes.
- Main routes render.
- Seeded client, quote, trip, and aircraft detail pages render.
- Core workflows are meaningfully testable.
- No known crash-level bugs remain from the Codex QA pass.

Ready for product QA does not mean production-ready.

## 9. Recommended Antigravity Test Focus

- New Inquiry -> Lead -> follow-up task.
- Lead stage change.
- Lead -> Charter Request.
- Client profile tabs: overview, travel preferences, quotes, trips, documents,
  and notes/activity.
- View charter request workflow status.
- Approve Quote -> Convert to Trip.
- Trip checklist generation.
- Complete checklist item.
- Trip completion -> post-flight follow-up.
- Dashboard metrics from seeded data.
- Reports from seeded data.
- Fleet availability and aircraft detail pages.
- UX gaps around scaffolded Charter Request and Quote create flows.
- Whether the app feels aviation-specific and premium enough for an internal
  Legacy Aviation demo.
