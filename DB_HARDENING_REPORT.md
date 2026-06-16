# Database Hardening Report — Legacy Command CRM

Branch: `codex/postgres-db-hardening` (from `codex/auth-rbac-qa`)

Scope: database production-readiness only. No redesign, no new CRM modules, no
AWS deployment, no S3/SES wiring, no mass email work, and no auth behavior
changes.

## Executive Summary

This pass hardens the database path in three places:

- Money/currency fields now use Prisma `Decimal` instead of `Float`.
- Quote creation calculates totals on the server with Decimal math.
- Quote numbers now use a transaction-backed `Counter` row instead of scanning
  all quotes and incrementing outside the write path.

SQLite local development still works. The PostgreSQL provider schema validates,
but a live PostgreSQL runtime test was **not run** because Docker/Postgres are
not installed in this environment.

## PostgreSQL Runtime Test

Result: **NOT TESTED**

Commands/results:

| Command | Result | Notes |
|---|---|---|
| `docker --version` | FAIL | `command not found: docker` |
| `docker compose version` | FAIL | `command not found: docker` |
| `docker compose up -d db` | FAIL | `command not found: docker` |
| `npm run db:use-postgres` | PASS | Prisma provider switched to PostgreSQL. |
| `DATABASE_URL=postgresql://legacy:legacy@localhost:5432/legacy_command?schema=public npx prisma validate` | PASS | PostgreSQL-provider schema validation only. |
| `npm run db:use-sqlite` | PASS | Restored local default provider. |
| `npx prisma generate` | PASS | Prisma Client generated after restoring SQLite. |

What did **not** run:

- `npx prisma db push` against live PostgreSQL.
- `npm run db:seed` against live PostgreSQL.
- `npm run build` while connected to live PostgreSQL.
- Any AWS RDS runtime verification.

## Money Strategy

Chosen strategy: **Prisma `Decimal`**

Why:

- Least disruptive to the existing schema and UI because field names stay the
  same.
- Works across SQLite local development and PostgreSQL production provider
  validation.
- Avoids binary floating-point storage for CRM currency values.
- Keeps form payloads simple while allowing server-side Decimal math for quote
  totals.

This is **not** full production accounting. It does not add ledger entries,
invoice/payment workflows, tax rules, audit trails, or currency conversion.

## Money Fields Updated

Changed from `Float` to `Decimal`:

- `Client.lifetimeValue`
- `Lead.estimatedValue`
- `Quote.subtotal`
- `Quote.taxesFees`
- `Quote.conciergeAddOns`
- `Quote.total`
- `Quote.margin` (percentage, but now Decimal for precision)
- `QuoteAircraftOption.estimatedPrice`
- `Aircraft.hourlyRate`
- `AircraftManagementAccount.charterRevenueEstimate`
- `JetCardMembership.hourlyRate`
- `FractionalOwnershipOpportunity.budget`
- `AircraftSalesDeal.budgetOrAskingPrice`
- `Invoice.amount`

Remaining `Float` fields are operational/non-currency values:

- `Quote.estimatedFlightHours`
- `AircraftOwner.ownershipPct`
- `AircraftManagementAccount.monthlyUtilization`
- `JetCardMembership.hoursPurchased`
- `JetCardMembership.hoursUsed`
- `JetCardMembership.hoursRemaining`

## Code Updates

- Added `src/lib/money.ts` for Decimal-safe display conversion, summing, and
  non-negative money input parsing.
- Updated `formatCurrency()` to accept Decimal-like values safely.
- Updated dashboard, reports, quote, lead, client, aircraft-management,
  aircraft-sales, and fractional pages to convert Decimal values before numeric
  reductions/charts.
- Updated lead/client/quote APIs to validate money inputs as non-negative
  currency values with up to two decimals.
- Updated `prisma/seed.ts` to seed Decimal-backed fields and initialize the quote
  counter.

## Quote Number Strategy

Added:

- `Counter` Prisma model with `name` primary key and integer `value`.
- `POST /api/quotes` now runs quote creation inside a Prisma transaction.
- `nextQuoteNumber(tx)` increments the `quoteNumber` counter in that transaction
  and returns the issued `LQ-####`.
- Seed initializes `Counter(name="quoteNumber")` to the highest seeded quote.

This is materially safer than scanning all quotes and incrementing outside the
write path. It is still backed by the unique `Quote.quoteNumber` constraint.
It has not been load-tested under high concurrency on PostgreSQL.

## Server-Authoritative Quote Totals

Quote creation now calculates and saves:

```text
subtotal + taxesFees + conciergeAddOns = total
```

The client may show a preview, but `POST /api/quotes` ignores any client-supplied
`total` and persists the server-calculated Decimal result.

Regression verified by sending `total: "1.00"` with:

```text
subtotal 10000.10 + taxesFees 750.20 + conciergeAddOns 1000.30 = 11750.60
```

Saved DB result: `11750.6`.

## Commands Run

| Command | Result |
|---|---|
| `npx prisma format` | PASS |
| `npx prisma generate` | PASS |
| `npm run lint` | PASS |
| `npx prisma db push --accept-data-loss` | PASS (SQLite local demo DB; expected Float→Decimal cast warnings) |
| `npm run db:seed` | PASS |
| `npm run build` | PASS |
| `npm audit --audit-level=moderate` | PASS (0 vulnerabilities) |
| `docker compose up -d db` | FAIL (Docker unavailable) |
| `npm run db:use-postgres` | PASS |
| `DATABASE_URL=postgresql://legacy:legacy@localhost:5432/legacy_command?schema=public npx prisma validate` | PASS |
| `npm run db:use-sqlite` | PASS |

Final check commands should still be run before merge/release:

```bash
npx prisma generate
npm run db:seed
npm run lint
npm run build
npm audit --audit-level=moderate
```

## Regression Results

API-backed local regression on SQLite:

- Seed: PASS
- Build: PASS
- Auth/login: PASS (local Admin session role verified)
- Dashboard: PASS (`/` 200 after login)
- Reports: PASS (`/reports` 200)
- Client profile: PASS (`/clients/[id]` 200 and `lifetimeValue` Decimal write)
- Quote create: PASS
- Server-authoritative quote total: PASS
- Quote number counter: PASS (`LQ-2630` after seeded `LQ-2629`)
- Quote approval: PASS
- Quote to trip: PASS
- Duplicate trip prevention: PASS (second convert returned same trip, count = 1)
- Trip checklist: PASS (10 generated items)
- Document metadata: PASS (session user used for `uploadedById`)

## What Remains Incomplete

- PostgreSQL runtime test against live Postgres: **not complete**.
- RDS runtime test: **not complete**.
- Migration strategy for production release: **not complete** (`db push` was used
  for local/dev validation; production should use committed migrations).
- Cognito runtime test: **not complete**.
- Full per-route RBAC: **not complete**.
- S3 upload/download: **not implemented**.
- SES sending: **not implemented**.
- AWS App Runner/RDS deployment: **not started**.
- Mass email: **not implemented and intentionally out of scope**.

## AWS/RDS Readiness Notes

AWS readiness remains **partial**. The schema is more production-suitable for
money fields, and the PostgreSQL provider validates. Before AWS deployment:

1. Run a live PostgreSQL runtime test (`db push` or migrations, seed, lint,
   build) against Docker Postgres or a dev RDS instance.
2. Generate and commit Prisma migrations for repeatable production deployment.
3. Verify `DATABASE_URL` and SSL/connectivity from App Runner/Fargate to RDS.
4. Keep `npm run db:use-sqlite` as the local default unless the project changes
   local development convention.
5. Do not claim production readiness until Cognito, RBAC, S3, SES, secrets, and
   runtime monitoring are also verified.

## Risks

- Decimal field changes require careful migration planning for existing
  production data once there is real data.
- SQLite accepted the local schema update with cast warnings; production should
  use a real migration, not ad hoc `db push`.
- The counter strategy reduces duplicate quote-number risk, but it should be
  concurrency-tested against live PostgreSQL before public/internal production
  use.
- Financial display is safer, but accounting-grade behavior is still out of
  scope.
