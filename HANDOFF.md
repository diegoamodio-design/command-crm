# Legacy Command CRM — Agent Handoff

This document orients another AI coding/review agent (Codex, Antigravity, or a
future Claude session) to the project. It is **honest about what works and what
is only scaffolded.** Read this first. See also `AGENTS.md` (working rules),
`README.md` (full setup + AWS notes), **`DEMO_READINESS_REPORT.md`** (latest
demo-readiness sprint on branch `claude/demo-readiness-fixes`), and
**`DB_HARDENING_REPORT.md`** (Decimal money fields, quote counter, and
PostgreSQL runtime-test status).

> **Codex reviewer:** start with **`CODEX_DEMO_REVIEW_START_HERE.md`** — it scopes
> exactly what to review on the `claude/demo-readiness-fixes` branch.

---

## 1. Project Overview

- **Name:** Legacy Command CRM
- **Purpose:** A custom internal CRM for **Legacy Aviation Group**, a luxury
  private aviation company. It is a **private aviation operating system**, not a
  generic SaaS CRM.
- **Core business areas:** Charter, Clients, Companies, Quotes, Trips, Fleet,
  Aircraft Management, Jet Cards, Fractional Ownership, Aircraft Sales,
  Concierge, Tasks, Documents, Reports.
- **Design direction:** Premium, calm, discreet, executive-level. Dark charcoal
  sidebar, warm ivory content, deep navy + champagne/gold accents, elegant
  serif (Fraunces) + sans (Inter) typography, aviation-specific language.

---

## 2. Tech Stack

- **Next.js:** 16.2.9 (App Router)
- **Language:** TypeScript (strict)
- **Styling:** Tailwind CSS 3 (custom luxury design tokens in `tailwind.config.ts`)
- **ORM:** Prisma 5.22
- **Local database:** SQLite (`prisma/dev.db`) — zero-config instant demo
- **Production database (intended):** PostgreSQL on **Amazon RDS**
- **Charts:** Recharts 2
- **Other packages:** lucide-react (icons), date-fns, clsx + tailwind-merge,
  `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `@aws-sdk/client-ses`
- **Node:** pinned to 20 LTS via `.nvmrc` + `package.json` engines (`>=20.9`)

**Portability:** all status/category fields are stored as portable `String`s
(validated in `src/lib/constants.ts`), so the same schema runs on SQLite and
PostgreSQL. Money/currency fields use Prisma `Decimal`. Switch with
`npm run db:use-postgres` / `npm run db:use-sqlite`.

---

## 3. How to Run Locally

```bash
npm install
npx prisma generate
npm run db:seed          # (first time: npm run setup = generate + push + seed)
npm run dev              # http://localhost:3000
npm run lint             # TypeScript validation
npm run build            # production build — must pass before handoff
```

The app runs **without any AWS credentials**. Login is at `/login` (demo users).

---

## 4. Important Routes

| Route | Notes |
|-------|-------|
| `/` | Dashboard — "Legacy Command Center" (live metrics) |
| `/login` | Auth.js sign-in (local demo credentials or Cognito provider) |
| `/leads` | Kanban + table, CRUD, convert |
| `/clients` (+ `/clients/[id]`) | List + 10-tab profile |
| `/companies` | List |
| `/charter-requests` | List + intake modal + workflow detail drawer/edit |
| `/quotes` (+ `/quotes/[id]`) | List + quote builder + detail + approve/convert actions |
| `/trips` (+ `/trips/[id]`) | List + ops checklist |
| `/fleet` (+ `/fleet/[id]`) | Cards by category + detail |
| `/tasks` | Saved views, toggle, create |
| `/documents` | List + status |
| `/reports` | Executive charts |
| `/aircraft-management` | Owner accounts |
| `/jet-cards` | Memberships + alerts |
| `/fractional-ownership` | **307-redirects to `/fractional`** (canonical) |
| `/aircraft-sales` | Pipeline board |
| `/concierge` | Status board |
| `/calendar` | Month + agenda |
| `/settings` | Team, reference data, automation rules (display) |

---

## 5. Important Files & Folders

| Path | What it is |
|------|------------|
| `prisma/schema.prisma` | 25+ models, portable `String` enums, datasource provider |
| `prisma/seed.ts` | Realistic demo data seeder |
| `scripts/set-db-provider.mjs` | Switch Prisma provider sqlite⇄postgresql |
| `src/app/(app)/` | Authenticated shell (sidebar + topbar) + all sections |
| `src/app/login/` | Auth.js login UI (no shell) |
| `src/app/api/` | Route handlers (CRUD + automation triggers) |
| `src/components/` | `layout/`, `ui/`, `charts/`, feature components |
| `src/lib/prisma.ts` | Prisma client singleton |
| `src/lib/constants.ts` | Source of truth for enum values + badge styling |
| `src/lib/automations.ts` | Workflow automations (Part 18) |
| `src/lib/env.ts` | Type-safe env access; never throws; `is*Configured()` |
| `src/lib/aws/s3.ts` | S3 document storage wrapper (scaffold, graceful fallback) |
| `src/lib/aws/ses.ts` | SES email wrapper (scaffold, logs locally) |
| `src/lib/auth/session.ts` | Session accessors and RBAC helper predicates/guards |
| `src/lib/auth/cognito.ts` | Cognito endpoint helpers; provider is wired in `src/auth.ts` |
| `src/lib/money.ts` | Decimal-safe display conversion, summing, and money input parsing |
| `README.md` | Setup + AWS deployment notes |
| `AGENTS.md` | Operating rules for agents |
| `DB_HARDENING_REPORT.md` | Database hardening status, Decimal strategy, quote counter, Postgres runtime blocker |
| `.env.example` | All env vars (core + AWS) |
| `Dockerfile` / `docker-compose.yml` / `.dockerignore` | Container + local Postgres |

---

## 6. What Is Fully Working

- `npm audit --audit-level=moderate` passes with **zero vulnerabilities**.
- Production build (`npm run build`) passes with **zero TypeScript errors**;
  all 26 pages compile.
- Prisma generate + `db:seed` populate a realistic dataset (8 users, 20
  companies, 80 clients, 60 leads, 35 charter requests, 30 quotes, 25 trips, 20
  aircraft, jet cards, fractional + sales deals, concierge, 120 tasks, 80
  documents, 200 notes, 70 invoices).
- **All routes render with no runtime errors** (full sweep below in §13).
- **Leads:** create, edit, delete, stage change, add note, convert to
  client/charter/sales/fractional — all via API, verified.
- **Clients:** create + 10-tab profile (overview, travel prefs, charter,
  quotes, trips, jet card, fractional, concierge, documents, activity).
- **Quotes:** status transitions (Sent/Viewed/Approved/Declined) + **idempotent
  convert-to-trip**, with aircraft options and cost breakdown.
- **Charter Requests:** intake modal, workflow detail drawer, status/urgency and
  operational notes editing.
- **Quote Builder:** creates quotes from charter requests, creates aircraft
  options, calculates server-authoritative totals, and schedules follow-up.
- **Database hardening:** money/currency fields use Prisma `Decimal`; quote
  totals are server-authoritative Decimal calculations; quote numbers use a
  transaction-backed `Counter` row. SQLite local seed/build passed.
- **Clients/Documents:** client profile editing and mock document metadata record
  creation work for internal demo.
- **Trips:** interactive checklist toggles, service-status controls, manifest.
- **Concierge:** status board with live status changes.
- **Tasks:** saved views, toggle complete, create, delete.
- **Dashboard, Reports:** metrics/charts computed from seeded data.
- **Automations (verified):** new lead → follow-up task; quote approved →
  trip + 10 checklist items; (also: new quote → task, trip completed → task).
- **Auth/RBAC foundation:** Auth.js sessions are enforced on pages and APIs;
  quote approval/conversion and document creation have capability checks.

---

## 7. What Is Scaffolded Only (NOT production-ready)

| Area | Status |
|------|--------|
| **Authentication** | ✅ **Enforced** via Auth.js v5 (branch `claude/auth-rbac-foundation`): middleware redirects pages → `/login` and returns 401 for APIs. Local demo auth + RBAC helpers. See `AUTH_RBAC_REPORT.md`. |
| **Cognito** | Wired as the Auth.js production provider (`src/auth.ts`); enabled when env vars are set. **Not yet runtime-tested against a live Cognito pool.** |
| **S3 uploads/downloads** | `src/lib/aws/s3.ts` — pre-signed URL helpers ready, **not wired for real file transfer**; Documents UI creates metadata records with mock URLs only. |
| **SES email** | `src/lib/aws/ses.ts` — send + templated helpers ready, **not triggered by any workflow**; logs instead of sending locally. |
| **PostgreSQL / RDS** | Schema **validated** against the postgres provider after Decimal/counter hardening, but **no live runtime test** (Docker/Postgres unavailable in this environment). |
| **App Runner / Fargate** | Dockerfile + compose provided; **not built or deployed** here. |
| **Document upload/download** | UI shows metadata + statuses only; no file transfer yet. |
| **Real email sending** | None — see SES above. |
| **Payment / invoicing** | `Invoice` model + read views only; no payment processing. |
| **Advanced automations** | `runAlertScan()` exists but is **not scheduled** (wire to EventBridge+Lambda later). |
| ~~Create flows for Charter Requests & Quotes~~ | ✅ **Implemented** on branch `claude/demo-readiness-fixes` (create form + builder + charter detail drawer + client edit + mock document record). See `DEMO_READINESS_REPORT.md`. |
| **Settings** | Display/reference only (toggles are visual, not persisted). |

---

## 8. Verified Workflows

| Workflow | Result |
|----------|--------|
| Create lead | ✅ Works (API 201) |
| Lead creates follow-up task | ✅ Auto-task generated (verified in DB) |
| Change lead stage | ✅ Works (logs activity) |
| Open client profile | ✅ Works (all 10 tabs render) |
| View client travel preferences / quotes / trips / docs / activity | ✅ Works |
| Approve quote | ✅ Works (status → Approved) |
| Convert approved quote to trip | ✅ Works (returns trip; redirect) |
| Trip checklist generation | ✅ 10 items created on conversion |
| Complete checklist item | ✅ Toggle persists |
| Dashboard metrics | ✅ Computed from seed |
| Seed data loading | ✅ Works |

---

## 9. Known Risks (honest)

- **SQLite → PostgreSQL:** schema is portable and **validated** for Postgres
  with Decimal money fields and the quote counter, but the production DB path
  has **not been runtime-verified** (Docker/Postgres unavailable here). First
  RDS bring-up should run `db:use-postgres` → migrations or `prisma db push`
  against a live Postgres → `db:seed` → `build` and watch for engine/SSL issues.
- **Money/accounting:** risky currency `Float` fields were moved to Prisma
  `Decimal`, but this is not a full accounting system. Invoices remain read
  views; no ledger, payment processing, tax logic, or audit trail was added.
- **Auth/security:** Authentication is now **enforced** (Auth.js — local demo +
  Cognito provider; middleware + 401 + RBAC helpers). **Still not production-ready:**
  Cognito is not runtime-tested against a live pool, per-route RBAC is partial, and
  there's no rate limiting / audit logging / session-cookie hardening yet. Handles
  sensitive data (PII, passports/IDs, invoices, notes) — keep private until verified.
- **AWS deployment:** **NOT complete.** Dockerfile/compose are provided and the
  empty `public/` directory is tracked for standalone builds, but the image has
  not been built/deployed; App Runner/RDS/S3/Cognito/SES are unconfigured.
- **Document storage:** S3 file transfer is not wired; document records store
  metadata and mock file URLs.
- **Email sending:** SES not wired; no email is actually sent.
- **Internal-demo scope:** Charter Request and Quote create flows are now built
  for demo. Production-grade validation, permissions, audit trails, and file
  transfer still need hardening.

---

## 10. AWS Production Direction

- **Compute:** AWS App Runner first; ECS Fargate later (same Docker image).
- **Database:** Amazon RDS PostgreSQL (keep relational — do NOT use DynamoDB).
- **Files:** Amazon S3 (pre-signed URLs); metadata stays in Postgres.
- **Auth:** Amazon Cognito (User Pool + App Client) + route protection.
- **Email:** Amazon SES (quote/follow-up/notification).
- **Secrets:** AWS Secrets Manager → injected env vars (prefer IAM task role).
- **Logs/metrics:** Amazon CloudWatch.
- **Scheduled jobs (later):** EventBridge + Lambda running `runAlertScan()`.

Step-by-step setup notes are in `README.md` → "Production Deployment — AWS".

---

## 11. Instructions for Codex (senior engineer QA)

- **Do not redesign the app. Do not rebuild from scratch.**
- First run: `npm install` → `npx prisma generate` → `npm run db:seed` →
  `npm run build`. Confirm all pass.
- Review for: broken routes, TypeScript errors, Prisma issues, seed issues,
  AWS wiring blockers, security risks, and any fake/crashing buttons.
- Validate the PostgreSQL path: `npm run db:use-postgres`, point `DATABASE_URL`
  at a Postgres instance (or `docker compose up -d db`), `prisma db push`,
  `db:seed`, `build`. Report results. Then `npm run db:use-sqlite`.
- For database work, read `DB_HARDENING_REPORT.md`. Do not claim PostgreSQL
  runtime readiness until the schema and seed actually run against live
  PostgreSQL/RDS.
- Finish/replace scaffolds only when explicitly scoped (auth, S3 wiring, SES
  wiring) — make **minimal, safe fixes** and keep the MVP stable.
- **Always run `npm run build` after changes.** Don't touch the UI design.

---

## 12. Instructions for Antigravity (product/UX workflow QA)

- **Do not rewrite the app.** Run/open it and test the experience.
- Walk the primary workflow:
  `Lead → (Charter Request) → Quote → Approve → Convert to Trip → Checklist →
  Post-flight follow-up`, plus client profiles, fleet, dashboard, reports.
- Produce a **prioritized product QA report** focused on: usability, dead ends,
  confusing states, empty/loading states, the premium private-aviation feel,
  and workflow clarity.
- Note where scaffolded production gaps (auth, S3 file transfer, SES, settings)
  hurt confidence or workflow clarity.

---

## 13. Final Status

```
BUILD_STATUS:          PASS
SEED_STATUS:           PASS
PRISMA_STATUS:         PASS
AUDIT_STATUS:          PASS   (0 vulnerabilities at moderate+)
ROUTE_SWEEP_STATUS:    PASS   (all routes 200, no runtime errors; /fractional-ownership 307→/fractional)
POSTGRES_STATUS:       SCHEMA VALIDATED ONLY   (no live DB runtime test — Docker unavailable)
DB_HARDENING_STATUS:   PASS   (Decimal money fields, server totals, quote counter; live Postgres runtime blocked)
AWS_READY_STATUS:      PARTIAL   (Dockerfile, env, S3/SES/Cognito wrappers, RDS path; not deployed/wired)
CODEX_READY:           COMPLETE
ANTIGRAVITY_READY:     YES
DEMO_QA_STATUS:        PASS   (codex/demo-readiness-qa; validation/docs follow-up)
ANTIGRAVITY_RETEST_READY: YES
AUTH_RBAC_STATUS:      FOUNDATION   (enforced auth; partial capability RBAC)
```

**CODEX_READY: COMPLETE** — Codex QA is complete on branch
`codex/mvp-qa-fixes`; build passes, Prisma generates, seed runs, all main routes
render, repo is committed, README + AGENTS + HANDOFF + .env.example +
CODEX_QA_REPORT + ANTIGRAVITY_START_HERE exist, and no known crash-level bugs
remain from the Codex pass. Demo-readiness QA follow-up is on
`codex/demo-readiness-qa`; it keeps the same feature scope and hardens API
validation plus handoff accuracy.

**DB_HARDENING_STATUS: PASS** — database hardening is complete on branch
`codex/postgres-db-hardening` for SQLite local dev and PostgreSQL-provider
schema validation. Money/currency fields use Prisma `Decimal`, quote totals are
server-authoritative, and quote numbers use a transaction-backed `Counter`.
Live PostgreSQL/RDS runtime remains **not tested** because Docker/Postgres are
unavailable in this environment.

**ANTIGRAVITY_READY: YES** — app runs locally, the main workflow is testable,
and all UI pages render. **ANTIGRAVITY_RETEST_READY: YES** for internal-demo
product QA. This does not mean production-ready.

**AUTH_RBAC_STATUS: FOUNDATION** — Auth.js route/API protection is in place and
the `codex/auth-rbac-qa` review tightened quote conversion, document uploader
attribution, layout fallback behavior, and local demo password handling. Cognito
is still not runtime-tested and full per-route RBAC remains pending.

> Reminder: "ready for QA" ≠ "production-ready." Cognito runtime verification,
> full RBAC, PostgreSQL runtime, S3, SES, and AWS deployment are **not** complete
> (see §7 and §9).
