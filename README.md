# Legacy Command CRM

**The private aviation operating system for Legacy Aviation Group.**

A purpose-built internal CRM for a luxury private jet company — not a generic sales CRM. It covers the business as it actually runs: charter, jet cards, fractional ownership, aircraft management, aircraft sales, fleet, and concierge/lifestyle, with quote building, trip operations, owner relationships, tasks, documents, and executive reporting.

Inspired by the concept in *"Your CRM Sucks, Build One With Claude Code."*

---

## ✨ Highlights

- **18 functional sections** — Dashboard, Leads, Clients, Companies, Charter Requests, Quotes, Trips, Fleet, Aircraft Management, Jet Cards, Fractional, Aircraft Sales, Concierge, Tasks, Calendar, Documents, Reports, Settings.
- **Real CRUD** — create/edit/delete leads, clients, tasks; quote status transitions; trip operations; concierge board; notes & activity timelines.
- **Kanban + table views** for the lead pipeline; status boards for fractional, sales, and concierge.
- **Quote builder** with multiple aircraft options, cost breakdown, and one-click **convert-to-trip**.
- **Trip operations** with interactive checklist, service statuses, and passenger manifest.
- **Workflow automations** — new leads auto-create follow-up tasks, approved quotes generate trips with checklists, completed trips create post-flight follow-ups, plus a scan for jet-card / maintenance / document / owner-report alerts.
- **Executive reports** with revenue, pipeline, conversion, utilization, and team charts (Recharts).
- **Premium, discreet design** — charcoal sidebar, warm ivory content, deep navy + champagne gold accents, elegant serif/sans typography.
- **Realistic seeded data** — 8 users, 20 companies, 80 clients, 60 leads, 35 charter requests, 30 quotes, 25 trips, 20 aircraft, jet cards, fractional & sales deals, concierge, 120 tasks, 80 documents, 200 notes, and more.

---

## 🧱 Tech Stack

| Layer | Choice |
|------|--------|
| Framework | **Next.js 14** (App Router) |
| Language | **TypeScript** |
| Styling | **Tailwind CSS** (custom luxury design system) |
| ORM | **Prisma** |
| Database | **SQLite** (local) → **PostgreSQL** (production) |
| Charts | **Recharts** |
| Icons | **lucide-react** |

### Why SQLite locally, PostgreSQL in production
So the project runs **instantly with zero setup** (no Docker/Postgres needed to demo), every status/category field is stored as a **portable `String`** (validated via `src/lib/constants.ts`) rather than a native DB enum. That means switching to PostgreSQL for Railway/Vercel is a **one-line provider change** — no schema rewrite, no migration surprises. See [Deployment](#-deployment).

---

## 🚀 Getting Started (local)

```bash
# 1. Install dependencies
npm install

# 2. Create your env file
cp .env.example .env        # defaults to SQLite — nothing else needed

# 3. Set up the database + generate client + seed demo data
npm run setup               # = prisma generate && prisma db push && seed

# 4. Run the dev server
npm run dev
```

Open **http://localhost:3000** → you land on the **Legacy Command Center** dashboard.
A scaffolded login lives at **/login** with clickable demo users.

### Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (`prisma generate && next build`) |
| `npm run start` | Run the production build |
| `npm run setup` | Generate client, push schema, seed (first-time setup) |
| `npm run db:push` | Push the Prisma schema to the database |
| `npm run db:seed` | Seed/reset demo data |
| `npm run db:reset` | Force-reset the DB and reseed |

---

## ☁️ Deployment (Railway / Vercel + PostgreSQL)

1. **Provision a PostgreSQL database** (Railway plugin, Neon, Supabase, Vercel Postgres, etc.).
2. **Switch the Prisma provider** in `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"   // was "sqlite"
     url      = env("DATABASE_URL")
   }
   ```
3. **Set the `DATABASE_URL`** environment variable to your Postgres connection string.
4. **Build & migrate:**
   ```bash
   npx prisma db push      # create tables
   npm run db:seed         # optional: load demo data
   npm run build
   ```
   On Vercel, the `build` script runs `prisma generate` automatically (also wired via `postinstall`).

> Because all enum-like fields are portable `String`s, **no model changes are required** when moving from SQLite to PostgreSQL.

### Environment variables

```
DATABASE_URL          # SQLite: file:./dev.db   |   Postgres: postgresql://...
NEXT_PUBLIC_APP_NAME   # "Legacy Command CRM"
```

---

## 📐 Project Structure

```
prisma/
  schema.prisma          # 25+ models (portable String enums)
  seed.ts                # realistic luxury-aviation demo data
src/
  app/
    (app)/               # authenticated shell (sidebar + topbar) — all sections
      page.tsx           # Dashboard — "Legacy Command Center"
      leads/ clients/ companies/ charter-requests/ quotes/ trips/
      fleet/ aircraft-management/ jet-cards/ fractional/ aircraft-sales/
      concierge/ tasks/ calendar/ documents/ reports/ settings/
    api/                 # route handlers (CRUD + automations)
    login/               # scaffolded auth (no shell)
    layout.tsx           # root layout (fonts, globals)
  components/
    layout/              # AppLayout, Sidebar, Topbar
    ui/                  # StatCard, DataTable, Badge, Modal, Drawer,
                         # ActivityTimeline, NoteComposer, AircraftCard, …
    charts/              # Recharts wrappers
    leads/ clients/ quotes/ trips/ concierge/ tasks/   # feature components
  lib/
    prisma.ts            # Prisma singleton
    constants.ts         # portable enums + badge styling (source of truth)
    automations.ts       # Phase 18 workflow automations
    utils.ts dates.ts nav.ts
```

---

## 🤖 Workflow Automations (`src/lib/automations.ts`)

Action-triggered (run inline from API routes):
1. **New lead** → auto-create a follow-up task.
2. **New quote** → quote follow-up task due in 2 days.
3. **Quote approved** → one-click conversion to a trip.
4. **Trip created** → auto-generated checklist tasks.
5. **Trip completed** → post-flight follow-up task.

Scan-based (`runAlertScan()` — call on demand or from a cron):
- Jet card hours below 10 → low-hours alert
- Jet card renewal within 30 days → renewal alert
- Aircraft maintenance due within 14 days → maintenance reminder
- Document expired / expiring → document alert
- Owner report due → reminder

---

## 🔐 Authentication

A clean **login page** (`/login`) with seeded demo users and a session-free "click to enter" flow is included as a scaffold. The app shell is isolated in the `(app)` route group, so wiring real auth (e.g. **NextAuth/Auth.js** or **Clerk**) is a focused next step:

1. Add the auth provider and session handling.
2. Add `middleware.ts` to protect the `(app)` group and redirect unauthenticated users to `/login`.
3. Replace the demo-user picker with real credential/OAuth sign-in.
4. Read the current user from the session in `AppLayout` instead of the first Admin.

Roles already exist on the `User` model: Admin, Executive Viewer, Sales Advisor, Charter Coordinator, Aircraft Manager, Concierge Coordinator, Finance/Admin.

---

## 📝 Notes

- This is an internal tool inspired by **[Legacy Aviation Group](https://legacyaviationgroup.com/)** — original software, not affiliated branding.
- Aircraft imagery uses elegant placeholders; drop real photos into `Aircraft.imageUrl` and they'll render.
- Seed data is fictional.
