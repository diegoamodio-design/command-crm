# Legacy Command CRM

**The private aviation operating system for Legacy Aviation Group.**

A purpose-built internal CRM for a luxury private jet company — not a generic
sales CRM. It covers the business as it actually runs: charter, jet cards,
fractional ownership, aircraft management, aircraft sales, fleet, and
concierge/lifestyle, with quote building, trip operations, owner relationships,
tasks, documents, and executive reporting.

> **Status:** MVP, stabilized. Builds clean on Next.js 16, audit is clean, all
> main routes render, and core workflows work. The demo-readiness branch adds
> charter request intake, a quote builder, client profile editing, and document
> metadata capture. **Authentication is now enforced** (Auth.js — local demo auth
> + Cognito provider; see [`AUTH_RBAC_REPORT.md`](AUTH_RBAC_REPORT.md)), though
> Cognito is not yet runtime-tested against a live pool. Database hardening has
> moved money fields to Prisma Decimal and made quote totals/server numbering
> safer; live PostgreSQL runtime is still not tested here (Docker unavailable).
> Real S3 uploads/downloads and SES email remain **scaffolded** — see [What's scaffolded](#-whats-scaffolded-not-production-ready).
>
> **Reviewing or handing off this repo?** Start with **[`HANDOFF.md`](HANDOFF.md)**
> (status, verified workflows, risks, Codex/Antigravity instructions) and
> **[`AGENTS.md`](AGENTS.md)** (working rules).

---

## Agent Handoff Files

- **[`AUTH_RBAC_REPORT.md`](AUTH_RBAC_REPORT.md)** - **auth/RBAC foundation** (Auth.js + Cognito + local demo auth, route protection, role helpers).
- **[`CODEX_DEMO_REVIEW_START_HERE.md`](CODEX_DEMO_REVIEW_START_HERE.md)** - start here for the Codex review of the demo-readiness branch.
- **[`HANDOFF.md`](HANDOFF.md)** - current project status, verified workflows, and known risks.
- **[`DB_HARDENING_REPORT.md`](DB_HARDENING_REPORT.md)** - Decimal money strategy, quote counter, server-authoritative totals, and PostgreSQL runtime-test status.
- **[`DEMO_READINESS_REPORT.md`](DEMO_READINESS_REPORT.md)** - demo-readiness sprint (charter/quote/client/document create flows).
- **[`CODEX_QA_REPORT.md`](CODEX_QA_REPORT.md)** - Codex senior engineer QA report.
- **[`ANTIGRAVITY_START_HERE.md`](ANTIGRAVITY_START_HERE.md)** - exact product QA instructions for Antigravity.
- **[`AGENTS.md`](AGENTS.md)** - operating rules for Codex, Claude, and Antigravity.

---

## ✨ Highlights

- **18 sections** — Dashboard, Leads, Clients, Companies, Charter Requests,
  Quotes, Trips, Fleet, Aircraft Management, Jet Cards, Fractional, Aircraft
  Sales, Concierge, Tasks, Calendar, Documents, Reports, Settings.
- **Real CRUD** — leads (create/edit/delete/convert), clients, tasks; charter
  request intake/status editing; quote builder/status transitions +
  convert-to-trip; trip ops checklist; concierge board; notes & activity
  timelines.
- **Workflow automations** — new lead → follow-up task; approved quote → trip +
  checklist; trip completed → post-flight task; alert scan for jet-card /
  maintenance / document / owner-report.
- **Executive reports** (Recharts) and a premium, discreet design system.
- **Realistic seeded data** — 8 users, 20 companies, 80 clients, 60 leads,
  30 quotes, 25 trips, 20 aircraft, jet cards, deals, concierge, 120 tasks,
  80 documents, 200 notes, invoices.

---

## 🧱 Tech Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS · Prisma · Recharts ·
lucide-react. **SQLite** locally, **PostgreSQL** in production.

### Portable schema (SQLite ⇄ PostgreSQL)
Every status/category field is a portable `String` validated in
`src/lib/constants.ts` (not a native DB enum), so the **same** schema runs on
both engines. Switch the datasource provider with a script:

```bash
npm run db:use-postgres   # provider = "postgresql"
npm run db:use-sqlite     # provider = "sqlite"  (default for local demo)
```

Money/currency fields use Prisma `Decimal` for safer storage across SQLite and
PostgreSQL. Quote creation calculates totals server-side and issues quote
numbers through a `Counter` row inside the creation transaction. See
[`DB_HARDENING_REPORT.md`](DB_HARDENING_REPORT.md) before changing financial
fields or the production database path.

---

## 🚀 Local Development (instant, SQLite)

```bash
npm install
cp .env.example .env        # defaults to SQLite — no AWS needed
npm run setup               # prisma generate + db push + seed
npm run dev                 # http://localhost:3000
```

Open `/login` and sign in with any seeded user email plus the local demo
password (`LOCAL_DEV_PASSWORD`, default `demo`). Auth.js sessions are enforced;
the app still runs fully **without any AWS credentials** for local demo work.

### Scripts
| Script | Description |
|--------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Production build (`prisma generate && next build`) |
| `npm run start` | Run the production build |
| `npm run lint` | TypeScript validation (`tsc --noEmit`) |
| `npm run setup` | First-time: generate + push + seed |
| `npm run db:seed` | (Re)seed demo data |
| `npm run db:reset` | Force-reset DB and reseed |
| `npm run db:use-postgres` / `db:use-sqlite` | Switch Prisma provider |

---

## ☁️ Production Deployment — AWS (primary target)

Target architecture:

| Concern | Service |
|--------|---------|
| Compute | **AWS App Runner** (first) → **ECS Fargate** (later) |
| Database | **Amazon RDS PostgreSQL** |
| Files | **Amazon S3** (pre-signed URLs) |
| Auth | **Amazon Cognito** |
| Email | **Amazon SES** |
| Secrets | **AWS Secrets Manager** |
| Logs/metrics | **Amazon CloudWatch** |
| Scheduled jobs (later) | **EventBridge + Lambda** |

> Keep PostgreSQL. This is relational data (clients, companies, leads, charter
> requests, quotes, trips, aircraft, tasks, documents, jet cards, management
> accounts, invoices, notes). **Do not move to DynamoDB.**

### 1. Amazon RDS (PostgreSQL)
1. Create an RDS PostgreSQL instance (start `db.t4g.micro`), DB name
   `legacy_command`, in private subnets.
2. Security group: allow `5432` only from the App Runner/Fargate VPC connector
   (and your IP temporarily for `db push`).
3. Connection string:
   `postgresql://USER:PASSWORD@HOST:5432/legacy_command?schema=public`
4. Initialize the schema (from a machine that can reach RDS):
   ```bash
   npm run db:use-postgres
   export DATABASE_URL="postgresql://...rds.amazonaws.com:5432/legacy_command?schema=public"
   npx prisma db push      # dev/first bring-up only; prefer migrations for releases
   npm run db:seed          # optional demo data
   ```

**Migrations:** for repeatable production schema changes, generate migrations
against a dev Postgres database, commit `prisma/migrations/`, and run
`npx prisma migrate deploy` as a release step. Do not rely on ad hoc `db push`
for production data once RDS is live.

### 2. Docker image (App Runner / Fargate)
A multi-stage `Dockerfile` is included; it uses Next.js **standalone** output
and flips Prisma to PostgreSQL at build time.

```bash
docker build -t legacy-command-crm .
docker run -p 3000:3000 -e DATABASE_URL="postgresql://..." legacy-command-crm
```

For local standalone testing against SQLite, use an absolute SQLite URL:
`DATABASE_URL="file:/absolute/path/to/prisma/dev.db" node .next/standalone/server.js`.
The relative demo URL (`file:./dev.db`) is intended for `npm run dev`,
`npm run setup`, and `npm run build`.

### 3. AWS App Runner
1. Push the image to **Amazon ECR**, or point App Runner at this repo with the
   included Dockerfile.
2. Port: **3000**. Health check path: `/`.
3. Add a **VPC connector** so App Runner can reach RDS in private subnets.
4. Set environment variables (from Secrets Manager) — see `.env.example`.
5. Deploy. ECS Fargate is the later "advanced" option using the same image.

### 4. Amazon S3 (documents)
1. Create a **private** bucket (e.g. `legacy-command-documents`); block public
   access; set `S3_BUCKET_NAME` and `S3_DOCUMENTS_PREFIX`.
2. Grant the task role least-privilege `s3:GetObject/PutObject/DeleteObject` on
   `arn:aws:s3:::<bucket>/documents/*`.
3. Document **metadata** stays in PostgreSQL (`Document` model); **files** go to
   S3 via pre-signed URLs (`src/lib/aws/s3.ts`). *(Wrapper ready; UI wiring is a
   later pass — currently document file URLs are placeholders.)*

### 5. Amazon Cognito (auth)
1. Create a **User Pool** + **App Client**; set `COGNITO_CLIENT_ID`,
   `COGNITO_CLIENT_SECRET`, and `COGNITO_USER_POOL_ID` + `COGNITO_REGION`
   (or `COGNITO_ISSUER`), plus `AUTH_SECRET`.
2. Auth **is enforced** via Auth.js (`src/auth.ts`, `src/middleware.ts`). Setting
   the Cognito vars switches the login from local demo auth to real Cognito and
   disables the local fallback. **Verify against a live pool** (callback URL,
   client secret, issuer, role mapping) — not yet runtime-tested. See
   [`AUTH_RBAC_REPORT.md`](AUTH_RBAC_REPORT.md).

### 6. Amazon SES (email)
1. Verify a sending domain/address; set `SES_FROM_EMAIL`; move out of sandbox
   for production.
2. Helpers for quote/follow-up/notification emails are in `src/lib/aws/ses.ts`.
   *(Ready; not yet wired into workflows — local dev logs instead of sending.)*

### 7. AWS Secrets Manager
Store `DATABASE_URL` and any AWS keys as secrets; inject them as env vars into
App Runner/Fargate. Prefer an **IAM task role** over static access keys — leave
`AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` blank and the SDK uses the role.

### 8. CloudWatch
App Runner/Fargate ship stdout/stderr to CloudWatch Logs automatically. Add
metric filters/alarms for error rates and latency.

### 9. EventBridge + Lambda (later)
Schedule `runAlertScan()` (from `src/lib/automations.ts`) on a cron via
EventBridge → Lambda (or an App Runner cron endpoint) to generate jet-card,
maintenance, document, and owner-report alerts automatically.

### Local PostgreSQL test (Docker Compose)
```bash
docker compose up -d db
npm run db:use-postgres
export DATABASE_URL="postgresql://legacy:legacy@localhost:5432/legacy_command?schema=public"
npx prisma db push && npm run db:seed && npm run build
npm run db:use-sqlite       # switch back to the instant demo
```

### Optional alternatives
Railway or Vercel + a managed Postgres also work (run `db:use-postgres`, set
`DATABASE_URL`, `prisma db push`, build). **AWS is the primary target.**

---

## 🔧 Environment Variables

See `.env.example`. Core: `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `NODE_ENV`.
AWS (all optional locally): `AWS_REGION`, `AWS_ACCESS_KEY_ID`,
`AWS_SECRET_ACCESS_KEY`, `S3_BUCKET_NAME`, `S3_DOCUMENTS_PREFIX`,
`COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`, `COGNITO_REGION`, `SES_FROM_EMAIL`.

---

## 🧭 Route Map

`/` · `/login` · `/leads` · `/clients` (+ `/clients/[id]`) · `/companies` ·
`/charter-requests` · `/quotes` (+ `/quotes/[id]`) · `/trips` (+ `/trips/[id]`) ·
`/fleet` (+ `/fleet/[id]`) · `/aircraft-management` · `/jet-cards` ·
`/fractional` (alias `/fractional-ownership`) · `/aircraft-sales` ·
`/concierge` · `/tasks` · `/calendar` · `/documents` · `/reports` · `/settings`.

---

## 🟡 What's Scaffolded (not production-ready)

- **Authentication** — ✅ **enforced** (Auth.js v5): middleware protects all pages
  (redirect → `/login`) and APIs (401). Local demo auth works out of the box; the
  Cognito provider is wired but **not runtime-tested against a live pool**. RBAC
  helpers exist and gate documents + quote-approval; full per-route RBAC is
  partial. See [`AUTH_RBAC_REPORT.md`](AUTH_RBAC_REPORT.md).
- **S3 document upload/download** — wrapper ready; real file transfer is not
  wired; document UI stores metadata and mock file URLs only.
- **SES email** — helpers ready; not triggered by any workflow; logs locally.
- **PostgreSQL/RDS** — schema is portable and validates for Postgres, money
  fields now use Prisma Decimal, and quote numbering is safer. Full runtime has
  still **not** been tested in this environment (Docker/Postgres unavailable).
- **Production document storage** — document records can be created for demo,
  but file bytes are not uploaded/downloaded yet.

---

## 📐 Structure

```
prisma/            schema.prisma (portable String enums) + seed.ts
scripts/           set-db-provider.mjs (sqlite ⇄ postgresql)
src/app/(app)/     authenticated shell + all sections
src/app/login/     Auth.js login page (local demo auth or Cognito)
src/app/api/       route handlers (CRUD + automations)
src/components/    layout, ui, charts, feature components
src/lib/           prisma, env, constants, automations, dates, nav, utils
src/lib/aws/       s3.ts, ses.ts          (AWS wrappers — graceful local fallback)
src/lib/auth/      session.ts, cognito.ts (auth/RBAC helpers + Cognito refs)
Dockerfile, docker-compose.yml, .dockerignore, .nvmrc
AGENTS.md          guide for Codex / Claude / Antigravity
```

This is an internal tool inspired by [Legacy Aviation Group](https://legacyaviationgroup.com/);
original software, fictional seed data.
