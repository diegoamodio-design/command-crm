# AGENTS.md — Legacy Command CRM

Operating guide for AI agents (Codex, Claude, Antigravity) working on this repo.
Read this before making changes.

> **First time on this repo?** Read **[`HANDOFF.md`](HANDOFF.md)** — it has the
> current status, verified workflows, honest list of what's scaffolded, known
> risks, and specific Codex/Antigravity instructions.
> For database/production-readiness work, also read
> **[`DB_HARDENING_REPORT.md`](DB_HARDENING_REPORT.md)**.
>
> **Reviewing the demo-readiness branch (`claude/demo-readiness-fixes`)?** Start
> with **[`CODEX_DEMO_REVIEW_START_HERE.md`](CODEX_DEMO_REVIEW_START_HERE.md)**.

---

## Project Overview

**Legacy Command CRM** is a custom internal CRM for **Legacy Aviation Group**, a
luxury private aviation company. It is a **private aviation operating system** —
not a generic sales CRM. It models the business as it actually runs: charter,
jet cards, fractional ownership, aircraft management, aircraft sales, fleet,
and concierge/lifestyle, plus quotes, trip operations, tasks, documents, and
executive reporting.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS · Prisma ·
Recharts. **DB:** SQLite locally (instant demo), **PostgreSQL** in production
(AWS RDS). All status/category fields are portable `String`s validated in
`src/lib/constants.ts`, so the schema runs on both engines — switch with
`npm run db:use-postgres` / `npm run db:use-sqlite`.
Money/currency fields use Prisma `Decimal`; do not add new currency `Float`
fields.

---

## Brand Direction

Premium, calm, organized, high-trust. Discreet, executive-level. Palette:
**dark charcoal / near-black sidebar, warm ivory content, deep navy accents,
champagne/gold highlights, soft gray dividers.** Elegant serif headings
(Fraunces) + clean sans (Inter), generous spacing, rounded cards. Use
**aviation-specific language** (tail numbers, legs, pax, FBO, empty legs,
owner use). No neon, no generic SaaS clutter, no childish icons.

---

## AWS Production Direction

Target architecture (keep PostgreSQL — this is relational data, do NOT move to
DynamoDB):

- **Compute:** AWS App Runner first; ECS Fargate later (Dockerfile provided).
- **Database:** Amazon RDS PostgreSQL.
- **Files/documents:** Amazon S3 (pre-signed URLs) — `src/lib/aws/s3.ts`.
- **Auth:** Amazon Cognito — `src/lib/auth/cognito.ts` (scaffold only).
- **Email:** Amazon SES — `src/lib/aws/ses.ts`.
- **Secrets:** AWS Secrets Manager (inject env vars; never hardcode).
- **Logs/monitoring:** CloudWatch.
- **Background reminders later:** EventBridge + Lambda (e.g. `runAlertScan`).

See `README.md` for step-by-step AWS setup notes.

---

## MVP Sections

**Core MVP:** Dashboard, Leads, Clients, Charter Requests, Quotes, Trips,
Fleet, Tasks, Documents, Reports.

**Starter sections (lighter):** Aircraft Management, Jet Cards, Fractional
Ownership, Aircraft Sales, Concierge, Calendar, Settings.

---

## Primary Workflow

```
New Inquiry → Lead → Charter Request → Quote → Approved Quote
   → Trip → Trip Checklist → Post-flight Follow-up
```

Implemented automations (`src/lib/automations.ts`):
- New lead → auto follow-up task.
- New quote → quote follow-up task (due +2 days).
- Quote approved → one-click convert to trip.
- Trip created → checklist items generated.
- Trip completed → post-flight follow-up task.
- `runAlertScan()` → jet-card / maintenance / document / owner-report alerts
  (call on demand; wire to EventBridge+Lambda later).

---

## Engineering Rules

- **Keep the app running.** No broken routes, no broken imports, no fake
  buttons that crash. If a feature isn't built, make the entry point safe
  (toast / disabled / "coming soon") — see `src/components/ui/ComingSoon.tsx`.
- **No hardcoded secrets.** Read everything via `src/lib/env.ts`.
- **Local dev must work without AWS credentials.** AWS wrappers degrade to
  mock/no-op when their env vars are absent.
- Use realistic seeded data (`prisma/seed.ts`).
- Keep quote totals server-authoritative (`subtotal + taxesFees +
  conciergeAddOns`) and preserve the `Counter`-backed quote number strategy.
- **Run `npm run lint` and `npm run build` before finalizing.** They must pass
  with zero TypeScript errors.
- Match existing code style; keep files organized; don't redesign the app.
- Don't over-build. Stabilize and finish the MVP before adding new modules.

---

## Review Rules

- Verify `npx prisma generate`, the seed, `npm run lint`, `npm audit --audit-level=moderate`,
  and `npm run build` all pass.
- For DB production readiness, verify against live PostgreSQL before claiming
  PostgreSQL/RDS runtime support; schema validation alone is not enough.
- Sweep the main routes (see README) — all should render without errors.
- Check that scaffolded areas are clearly labeled and don't pretend to work.
- Flag anything that touches client data, documents, or auth for extra care.

---

## What NOT to Overbuild (for now)

- Don't build real payments/invoicing beyond the existing read views.
- Don't add new top-level modules before the MVP create-flows are complete.
- Don't implement custom auth crypto — use Cognito/Auth.js when the time comes.
- Don't migrate the database away from PostgreSQL.

---

## Security Concerns

This app handles sensitive data: client PII, **passports/IDs**, invoices,
private notes, travel patterns, and (later) documents and authentication.

- Auth is now **enforced** via Auth.js v5 (middleware + API 401 + RBAC helpers in
  `src/lib/auth/session.ts`; see `AUTH_RBAC_REPORT.md`). Local demo auth works
  without Cognito; the Cognito provider is wired but **not runtime-tested**. Keep
  the app private until Cognito is verified and per-route RBAC is completed.
- When wiring S3, use pre-signed URLs and least-privilege bucket policies; do
  not make document objects public.
- Extend role-based access consistently across mutating routes using the
  `User.role` field and the helpers in `src/lib/auth/session.ts`.
- Keep secrets in AWS Secrets Manager; never commit `.env`.

---

## Handoff Rules

**Codex (senior engineer QA):** Review correctness, security, AWS wiring,
PostgreSQL readiness, and finish/replace scaffolds (auth, S3 upload/download,
SES sending). Always run `npm run build` after changes. Don't redesign the UI.

**Antigravity (product/UX workflow QA):** Test the end-to-end workflow
(lead → quote → trip → checklist → follow-up), navigation, empty/loading
states, and the premium feel. Report UX gaps; don't refactor architecture.

When in doubt, prefer making the MVP stable and honest over adding features.
