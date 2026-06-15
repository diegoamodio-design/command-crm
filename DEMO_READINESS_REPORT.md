# Legacy Command CRM — Demo-Readiness Report

Branch: `claude/demo-readiness-fixes` (from `codex/mvp-qa-fixes`)

This pass closed the five demo blockers Antigravity flagged (`INTERNAL_DEMO_READY: NO`).
It does **not** add advanced modules, change the design, or touch AWS/auth
production integration. Honest status below.

> Codex QA follow-up: `codex/demo-readiness-qa` keeps the same feature scope and
> adds validation/documentation hardening for the retest handoff.

> **For the next Codex review, start with [`CODEX_DEMO_REVIEW_START_HERE.md`](CODEX_DEMO_REVIEW_START_HERE.md).**

---

## 1. What Was Implemented

**Charter Request create form** — `New Request` opens a full intake modal
(client, trip type, route, dates, pax, aircraft class, urgency, budget,
coordinator, pets, baggage/catering/ground/special notes). `POST /api/charter-requests`
with validation; default status `Intake`.

**Charter Request detail drawer** — clicking a row opens a drawer showing all
operational fields (previously trapped in the DB), related quote/trip links, a
workflow progress bar, and inline editing of status + urgency + aircraft class +
baggage/catering/ground/special notes via `PATCH /api/charter-requests/[id]`.

**Quote Builder** — `Create Quote` opens a builder linked to an active Charter
Request (derives client + route server-side), with flight hours, subtotal,
taxes, concierge, margin, live total, expiration, internal notes, and one or
more aircraft options (selectable from the fleet, with a "winning option"
radio). `POST /api/quotes` creates the quote + `QuoteAircraftOption` rows, fires
`onQuoteCreated`, and opens the new quote's detail page.

**Client Profile edit** — `Edit Profile` modal on `/clients/[id]` edits identity,
classification, assistant, full travel preferences, and discretion fields via
the existing `PATCH /api/clients/[id]`. Email is format-validated.

**Mock Document record** — `Add Document Record` modal saves metadata
(`POST /api/documents`) with type/status, optional links to client/trip/aircraft/
quote, optional expiration, and a generated **mock** `https://mock-s3.local/...`
file URL. The UI clearly labels that real file storage (S3) is scaffolded.

**Dead ends removed** — `New Request`, `Create Quote`, the client-profile
`Create Quote`/`Add Trip` quick actions, and `Schedule Follow-up` now all open
real working modals (the `?new=1` deep links open the relevant create flow).
The old "coming soon" toasts for charter/quotes are gone.

**Mutation polish** — every new form has loading state, disabled submit while
pending, success/error toasts, and `router.refresh()`; modals/drawers reuse the
existing premium components.

---

## 2. What Is Now Demo-Ready

The full primary workflow is demoable end-to-end **from the UI**:

```
Lead → Charter Request (create) → Quote (build) → Approve → Convert to Trip
     → Trip Checklist → Complete → Post-flight Follow-up task
```

Plus: client profile editing, document metadata capture, lead pipeline,
dashboard/reports from seeded data, fleet, concierge board, tasks.

---

## 3. What Remains Scaffolded (unchanged this pass)

- **Authentication / RBAC** — NOT enforced. `/login` is a demo door; all routes
  and APIs remain public. Cognito is config-only (`src/lib/auth/cognito.ts`).
- **S3 document upload/download** — files are NOT uploaded. Documents store
  metadata + a mock URL. `src/lib/aws/s3.ts` presigned-URL helpers are unwired.
- **SES email** — no email is sent; helpers in `src/lib/aws/ses.ts` are unwired.
- **PostgreSQL / RDS** — schema validates against the Postgres provider but has
  NOT been runtime-tested against a live database (no Docker/psql here).
- **AWS deployment** — Dockerfile/compose exist; nothing is built or deployed.
- **Advanced automations** — `runAlertScan()` is not scheduled.
- **Payments/invoicing** — read-only `Invoice` views; no processing.
- **Settings** — display/reference only (toggles are visual).

---

## 4. What Still Blocks Production

1. Enforced auth + middleware route protection + RBAC.
2. Live PostgreSQL/RDS runtime test and migration deploy.
3. Real S3 upload/download with private buckets + pre-signed URLs.
4. SES sending (only after explicit approval).
5. Secrets Manager + App Runner/Fargate deployment and CloudWatch.

Demo-ready ≠ production-ready.

---

## 5. What Codex Should Review Next

- New API routes for input validation, authorization gaps, and error handling:
  `POST /api/charter-requests`, `PATCH /api/charter-requests/[id]`,
  `POST /api/quotes`, `POST /api/documents`.
- `nextQuoteNumber()` sequence generation — fine for demo, but it scans all
  quotes and is not concurrency-safe; consider a DB sequence/counter for prod.
- Quote total is server-authoritative (subtotal+taxes+concierge); confirm that
  matches business expectations vs. the per-option `estimatedPrice`.
- Confirm convert-to-trip remains idempotent after these changes (verified: 1
  trip per quote).
- Whether `ComingSoon` (now unused) should be removed.
- Money handling uses `Float`; flag if `Decimal`/cents is wanted before prod.

## 6. What Antigravity Should Retest Next

- Create a Charter Request from the UI and confirm it appears + opens in the drawer.
- Build a Quote from that request, approve it, convert to a trip, walk the checklist.
- Edit a client profile and confirm changes persist on the profile tabs.
- Add a document record and confirm it appears in the table (note the mock label).
- Re-assess `INTERNAL_DEMO_READY` and whether the flow now feels like a credible
  private-aviation operating system end-to-end.

---

## 7. Checks Run (this pass)

| Command | Result |
|---|---|
| `npx prisma generate` | PASS |
| `npm run db:seed` | PASS |
| `npm run lint` (`tsc --noEmit`) | PASS |
| `npm run build` (Next 16) | PASS |
| `npm audit --audit-level=moderate` | PASS (0 vulnerabilities) |
| Route sweep (18 routes + 4 detail pages) | PASS (all 200, no runtime errors) |
| Workflow API sweep (charter→quote→approve→trip→complete) | PASS |
| Idempotent quote→trip | PASS (1 trip per quote) |
| Automation side-effects (onQuoteCreated, checklist x10, post-flight, client edit) | PASS |
