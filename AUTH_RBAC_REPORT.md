# Auth & RBAC Foundation Report — Legacy Command CRM

Branch: `claude/auth-rbac-foundation` (from `codex/demo-readiness-qa`)

Scope: authentication, session handling, route protection, and RBAC foundations
only. **No** new CRM modules, no AWS deployment, no S3/SES work, no redesign.

> Honest summary: **authentication is now enforced** (every app route + API is
> protected; unauthenticated users are redirected / get 401). RBAC has a working
> foundation (helpers + two routes gated). **Cognito is wired in code but has NOT
> been runtime-tested against a live Cognito pool** (none available here). This is
> a foundation — see "What remains incomplete."

---

## 1. What Was Implemented
- **Auth.js (NextAuth v5, `next-auth@5.0.0-beta.31`)** — confirmed compatible with Next 16 / React 18.
- `src/auth.config.ts` — edge-safe config (used by middleware; JWT session strategy, `pages.signIn = /login`, token→session mapping). No Prisma/Node.
- `src/auth.ts` — full config with providers and a Prisma-backed `jwt` callback that attaches `id` + `role` to the session token.
- `src/app/api/auth/[...nextauth]/route.ts` — Auth.js route handlers.
- `src/middleware.ts` — route protection (redirect pages → `/login`, 401 JSON for `/api/*`), excludes `/api/auth`, `/login`, and static assets.
- `src/lib/auth/session.ts` — session accessors + RBAC helpers/guards.
- `src/components/auth/LoginForm.tsx` + rebuilt `src/app/login/page.tsx` — real sign-in (local credentials or Cognito), already-signed-in redirect, clear mode banner.
- Logout wired into the Topbar profile menu (`signOut`).
- `AppLayout` now reads the **authenticated session user** (no more hard-coded "first Admin").
- `src/lib/env.ts` — `env.auth` (secret, local toggle, demo password) + `env.cognito` (clientId/secret/issuer); `isCognitoConfigured()`, `isLocalAuthEnabled()`. `.env.example` updated. `src/lib/auth/cognito.ts` updated to the new env shape.

### Codex QA Follow-up (`codex/auth-rbac-qa`)
- Quote conversion now requires the same `canApproveQuotes` capability as explicit quote approval.
- Document creation now attributes `uploadedById` to the authenticated session user instead of accepting a client-supplied uploader id.
- The app layout now requires an authenticated session instead of rendering an Admin-looking fallback.
- The local demo password is no longer passed from the server into the client bundle; the UI defaults to `demo` for local convenience, and custom `LOCAL_DEV_PASSWORD` values must be entered manually.
- Provider registration now also requires `AUTH_SECRET` in production, so missing session-secret configuration fails closed before Cognito sign-in is offered.

## 2. Local Demo Auth Behavior
- Active only when `NODE_ENV !== production` and `ALLOW_LOCAL_AUTH` is not set to `false`.
- A **Credentials** provider (`id: "local"`) accepts any **seeded user email** + the demo password (`LOCAL_DEV_PASSWORD`, default `demo`).
- Login page shows a **"Local demo auth mode — not production Cognito"** banner and a click-to-enter list of seeded users.
- The client UI no longer receives the server-side `LOCAL_DEV_PASSWORD`; default local demo installs still prefill `demo`.
- No AWS/Cognito credentials required. `AUTH_SECRET` falls back to a dev-only value locally so the app boots with zero config.
- Verified: sign-in establishes a JWT session carrying `id` + `role`.

## 3. Cognito Production Auth Behavior
- When `COGNITO_CLIENT_ID` + an issuer (`COGNITO_ISSUER`, or derived from `COGNITO_USER_POOL_ID` + `COGNITO_REGION`) are set, the **Auth.js Cognito provider** is enabled and the login page shows "Sign in with Amazon Cognito".
- On Cognito sign-in the `jwt` callback resolves the user's **role from the DB by email** (least-privilege `Executive Viewer` fallback).
- **Fail-closed:** in production with no Cognito configured there are **no providers** — sign-in is unavailable rather than silently insecure. Local credentials are disabled in production even if `ALLOW_LOCAL_AUTH=true`. Missing `AUTH_SECRET` in production also fails closed.
- ⚠️ **Not runtime-tested against a real Cognito User Pool** (none available in this environment). The wiring is standard Auth.js, but Codex/ops should verify against an actual pool (callback URL, client secret, issuer, role mapping).

## 4. Protected Routes And APIs
- **Pages:** all routes except `/login` (and static) require a session → unauthenticated users get **307 → /login** (verified).
- **APIs:** all `/api/*` except `/api/auth/*` require a session → unauthenticated requests get **401 JSON** (verified on `POST /api/leads`). This centrally covers leads, clients, charter-requests, quotes, trips, documents, tasks, notes, checklist, concierge.
- **Per-route RBAC (demonstrated):**
  - `POST /api/documents` → requires `canManageDocuments` (403 otherwise — verified).
  - `PATCH /api/quotes/[id]` with `status: "Approved"` → requires `canApproveQuotes` (403 otherwise — verified); other quote edits require auth only.
  - `POST /api/quotes/[id]/convert` → requires `canApproveQuotes` because conversion approves the quote and creates trip operations.

## 5. Role/RBAC Helpers Added (`src/lib/auth/session.ts`)
- Accessors: `getSessionUser()`, `requireAuth()` (page redirect), `requireApiAuth()` (→ user | 401), `requireRole(roles)` (→ user | 401/403), `requireCapability(fn)` (→ user | 401/403).
- Pure predicates: `isAdmin`, `canView`, `canEdit`, `canDelete`, `canManageDocuments`, `canApproveQuotes`.
- Roles use the existing `User.role` values (Admin, Executive Viewer, Sales Advisor, Charter Coordinator, Aircraft Manager, Concierge Coordinator, Finance/Admin, Operations Team).

## 6. Verification (this pass)
| Check | Result |
|---|---|
| `npx prisma generate` / `npm run db:seed` | PASS |
| `npm run lint` (`tsc --noEmit`) | PASS |
| `npm run build` (Next 16, middleware compiled) | PASS |
| `npm audit --audit-level=moderate` | PASS (0 vulnerabilities) |
| Unauthenticated `/` → redirect `/login` | PASS (307) |
| Unauthenticated `POST /api/leads` → 401 | PASS |
| Local sign-in (Admin) → session with role | PASS |
| Authenticated `/` → 200 | PASS |
| Workflow after login (charter→quote→approve→trip) | PASS |
| RBAC allow (Admin: approve/convert quote, manage docs) | PASS (200/201) |
| RBAC deny (Executive Viewer: approve/convert/docs → 403; view → 200) | PASS |
| Logout from profile menu | Wired (`signOut`) |

## 7. What Remains Incomplete
- **Cognito not runtime-tested** against a live pool (callback/issuer/secret/role mapping unverified).
- **Per-route RBAC is partial** — authentication is enforced everywhere; role/capability checks are wired into documents + quote approval/conversion as the pattern. Extending `canEdit`/`canDelete`/etc. to every mutating route is the next step.
- **No account provisioning/JIT** — Cognito users must already exist in the `User` table to get a non-default role.
- **No session refresh/rotation hardening, CSRF review beyond Auth.js defaults, rate limiting, or audit logging.**
- **UI does not yet hide/disable actions by role** (server enforces; client still shows controls — server returns 403).
- AWS deploy, Secrets Manager wiring, S3, SES remain out of scope / scaffolded.

## 8. What Codex Should Review Next
- Cognito provider config + callback URLs + role-mapping against a real pool.
- Edge/runtime split (auth.config vs auth.ts) — confirm no Prisma leaks into the edge middleware bundle.
- `AUTH_SECRET` handling and the production fail-closed behavior.
- Extending per-route RBAC consistently across all mutating routes.
- Whether to add `requireApiAuth` defense-in-depth inside individual handlers (currently centralized in middleware).
- Cookie/session security flags for production (Secure, SameSite) and `AUTH_URL`/`trustHost` behind App Runner.

## 9. Known Production Caveats (honest)
- Do **not** treat Cognito as production-verified until tested against a live pool.
- Local/demo auth is disabled whenever `NODE_ENV=production`.
- RBAC is foundational, not exhaustive — sensitive routes beyond documents/quote-approval rely on authentication (not fine-grained role checks) for now.
- Still no S3/SES; AWS not deployed. Keep the repo private; don't expose with real client data until Cognito + full RBAC + transport security are verified.
