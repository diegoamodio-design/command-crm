# Codex Demo Review Handoff — Legacy Command CRM

Start here for the senior-engineer review of the demo-readiness work.

## 1. Branch To Review
- **Branch:** `claude/demo-readiness-fixes`
- **Codex QA follow-up branch:** `codex/demo-readiness-qa` (minimal validation
  and documentation accuracy fixes only)
- **Base branch:** `codex/mvp-qa-fixes` (this branch is a clean descendant — your earlier QA commit `a5d6ed9 Codex QA fixes for MVP stability` is intact in history)
- **Latest demo-readiness commit:** `2dba603 Implement demo-ready charter quote client and document flows`
- **Purpose:** Close the five internal-demo blockers Antigravity identified, with minimal, safe changes — no redesign, no new modules, no AWS/auth/S3/SES production work.

## 2. Why This Branch Exists
Antigravity's product QA marked **INTERNAL_DEMO_READY: NO** because five core demo workflows were missing:
1. Missing Charter Request intake form.
2. Missing Charter Request detail view.
3. Missing Quote creator / pricing estimator.
4. Read-only client profiles (no edit).
5. Missing document metadata "upload".

This branch implements all five so the primary workflow is demoable end-to-end from the UI:
`Lead → Charter Request → Quote → Approved Quote → Trip → Trip Checklist → Post-flight Follow-up`.

## 3. Files Codex Must Read First
- `README.md`
- `AGENTS.md`
- `HANDOFF.md`
- `CODEX_QA_REPORT.md`
- `ANTIGRAVITY_START_HERE.md`
- `DEMO_READINESS_REPORT.md`
- `CODEX_DEMO_REVIEW_START_HERE.md` (this file)
- `package.json`
- `prisma/schema.prisma`
- `prisma/seed.ts`
- `src/lib/automations.ts`

## 4. New Or Changed Areas To Review

### API routes
- `POST /api/charter-requests` — **new** (`src/app/api/charter-requests/route.ts`)
- `PATCH /api/charter-requests/[id]` — **new** (`src/app/api/charter-requests/[id]/route.ts`)
- `POST /api/quotes` — **new** (`src/app/api/quotes/route.ts`); creates Quote + QuoteAircraftOption rows, fires `onQuoteCreated`
- `POST /api/documents` — **new** (`src/app/api/documents/route.ts`); metadata + mock file URL
- `PATCH /api/clients/[id]` — **reused** (unchanged; consumed by the new client edit modal)
- `POST /api/quotes/[id]/convert` — **reused** (unchanged; idempotency preserved)

### UI
- `src/app/(app)/charter-requests/page.tsx` — now renders the client component
- `src/components/charter-requests/CharterRequestsClient.tsx` — **new** (table + detail drawer + edit)
- `src/components/charter-requests/NewCharterRequestModal.tsx` — **new** (intake form)
- `src/app/(app)/quotes/page.tsx` — renders the builder button; fetches charter requests + fleet
- `src/components/quotes/NewQuoteModal.tsx` — **new** (exports `NewQuoteButton`; quote builder)
- `src/app/(app)/clients/[id]/page.tsx` — adds Edit Profile button; fetches companies
- `src/components/clients/EditClientProfileModal.tsx` — **new**
- `src/app/(app)/documents/page.tsx` — adds Add Document Record button + scaffold caption
- `src/components/documents/NewDocumentModal.tsx` — **new**

> Note: `src/components/ui/ComingSoon.tsx` is now unused (the "coming soon" dead ends were replaced). Decide whether to remove it.

## 5. Workflows Codex Should Verify
- Create Charter Request from UI/API.
- Open Charter Request detail drawer/view.
- Edit Charter Request status/notes.
- Create Quote from UI/API.
- Create QuoteAircraftOption records.
- Trigger the quote-created automation (`onQuoteCreated` → follow-up task in 2 days).
- Approve Quote.
- Convert approved Quote to Trip.
- Confirm duplicate quote conversion does **not** create duplicate trips (idempotent — verified: 1 trip per quote).
- Edit Client Profile.
- Add Document metadata.
- Trip checklist still works.
- Trip completion still creates a post-flight follow-up task.
- Main routes still render.

## 6. Engineering Risks Codex Should Inspect
- TypeScript errors (run `npm run lint` = `tsc --noEmit`).
- Next.js 16 route-handler compatibility (`params`/`searchParams` are Promises and must be awaited).
- Broken imports / broken route handlers.
- Incorrect Prisma field names vs `schema.prisma`.
- Missing or weak input validation on the new POST/PATCH routes.
- Bad dates, bad numbers, invalid status/type values, and missing linked records
  should return 400/404 rather than leaking generic 500s.
- Date parsing (`datetime-local` / `date` → `new Date(...)`).
- Number parsing (`Number(...)` on form strings; NaN handling).
- Nullable-field assumptions (optional fields coerced to `null`).
- **Server-side quote total** = `subtotal + taxesFees + conciergeAddOns` (server-authoritative; client-sent total ignored) — confirm this matches business intent vs per-option `estimatedPrice`.
- **Duplicate quote→trip risk** — `convertQuoteToTrip` returns the existing trip if one exists for the quote.
- **Quote number concurrency** — `nextQuoteNumber()` scans all quotes and is NOT concurrency-safe; fine for demo, needs a DB sequence/counter for production.
- **Money stored as `Float`** — acceptable for demo; flag if `Decimal`/integer-cents is wanted before production.
- Toast/modal refresh behavior; `router.refresh()` usage after mutations.
- Document metadata is clearly **mock-only** (mock `https://mock-s3.local/...` URL; UI labels storage as scaffolded).
- No hardcoded secrets; no production security overclaims in code or docs.

## 7. Known Production Blockers (honest)
- **Auth/RBAC is NOT enforced** — every route and API is public.
- **Cognito** is scaffolded only (`src/lib/auth/cognito.ts`; `verifyIdToken` throws).
- **S3** upload/download is scaffolded only (`src/lib/aws/s3.ts`); documents store metadata + a mock URL.
- **SES** is scaffolded only (`src/lib/aws/ses.ts`); no email is sent.
- **PostgreSQL** has been schema-validated against the postgres provider but **not runtime-tested** against a live database (no Docker/psql in this environment).
- **AWS App Runner / RDS** is not deployed.
- **Secrets Manager** is not configured; **CloudWatch** is not configured.
- **Money/currency handling** needs production hardening (`Float`).
- **Quote number generation** may need a production-safe sequence/counter.
- Do not expose this app publicly with real client data yet.

## 8. What Codex Should NOT Do
- Do not redesign the UI.
- Do not rebuild the app.
- Do not add advanced modules.
- Do not implement full auth yet.
- Do not implement full AWS deployment yet.
- Do not implement real S3 uploads yet (unless required to fix a clear bug).
- Do not add drag-and-drop Kanban yet.
- Do not remove major CRM sections.
- Make minimal, safe fixes only; run `npm run build` after any change.

## 9. Current Verification Status
Latest run on branch `claude/demo-readiness-fixes`:

| Check | Result |
|---|---|
| `npx prisma generate` | PASS |
| `npm run db:seed` | PASS |
| `npm run lint` (`tsc --noEmit`) | PASS (0 errors) |
| `npm run build` (Next 16) | PASS |
| `npm audit --audit-level=moderate` | PASS (0 vulnerabilities) |
| Route sweep (18 routes incl. `/fractional-ownership`→`/fractional`) | PASS (all render, no runtime errors) |
| Detail pages (client, quote, trip, aircraft) | PASS |
| Workflow API sweep (charter→quote→approve→trip→complete) | PASS |
| Idempotent quote→trip | PASS (1 trip per quote) |
| Automation side-effects (onQuoteCreated, checklist ×10, post-flight, client edit) | PASS |

## 10. Recommended First Prompt For Codex

> You are doing a senior-engineer code review of branch `claude/demo-readiness-fixes` (based on `codex/mvp-qa-fixes`) for Legacy Command CRM. Read `CODEX_DEMO_REVIEW_START_HERE.md` first, then `DEMO_READINESS_REPORT.md`, `HANDOFF.md`, and `AGENTS.md`.
>
> Do NOT redesign or rebuild the app, add modules, or start auth/AWS/S3/SES production work. Make minimal, safe fixes only and run `npm run build` after each change.
>
> Setup: `npm install`, `npx prisma generate`, `npm run db:seed`, `npm run lint`, `npm run build`, `npm audit --audit-level=moderate`.
>
> Review the new/changed API routes (`POST /api/charter-requests`, `PATCH /api/charter-requests/[id]`, `POST /api/quotes`, `POST /api/documents`) and components (`charter-requests/CharterRequestsClient.tsx`, `NewCharterRequestModal.tsx`, `quotes/NewQuoteModal.tsx`, `clients/EditClientProfileModal.tsx`, `documents/NewDocumentModal.tsx`).
>
> Focus on: input validation, Next 16 handler correctness, Prisma field accuracy, date/number parsing, nullable handling, server-authoritative quote total, idempotent quote→trip, the non-concurrency-safe `nextQuoteNumber()` (recommend a DB counter for prod), `Float` money, and whether unused `ComingSoon` should be removed. Flag (do not fix) the known production blockers: auth/RBAC not enforced, Cognito/S3/SES scaffolded, PostgreSQL not runtime-tested, AWS not deployed.
>
> Produce a short report with a `CODEX_APPROVED: YES/NO` decision and a prioritized list of any required fixes.
