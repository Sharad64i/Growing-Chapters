# Next Chapter

**Next Chapter** is a student journey management platform for schools serving Classes 1–12. It brings academic operations, whole-child support, and future-readiness into one connected workspace for administrators, teachers, students, and parents.

This repository contains the **Day 1 foundation**: a production-shaped Next.js application shell, four role-based preview dashboards, a modular domain structure, an authentication foundation, and a tenant-aware PostgreSQL schema with Row Level Security.

> **Preview status.** The dashboards are intentionally populated with clearly labelled sample data. No student record is read from or written to Supabase yet. The database migrations are written but have not been applied or RLS-tested against a live Supabase project in this environment. See [Known limitations](#known-limitations).

---

## What is included

### Application

- Premium education SaaS visual language: neutral surfaces, restrained indigo accent, dense but calm information hierarchy.
- Responsive application shell with desktop sidebar, mobile navigation sheet, sticky topbar, profile menu, school and academic-year context.
- Four role experiences with distinct navigation and dashboards:
  - **Administrator** — enrolment, attendance, fee collection, students needing attention, announcements.
  - **Teacher** — timetable, grading queue, class pulse, student notes.
  - **Student** — timetable, assignments, subject progress, wellbeing check-in, achievements.
  - **Parent** — child overview, attendance, teacher feedback, messages, upcoming dates.
- Preview role switch in the profile menu. Each role has shareable, role-scoped URLs.
- Reusable UI kit: page headers, stat cards, status badges, data tables, section cards, empty/loading states, charts, activity feeds, schedules, assignment lists, avatars.
- 15 module foundation pages rendered from a single module registry.
- Sign-in screen with React Hook Form + Zod validation, a real Supabase server action, and an auth callback route handler.
- Accessible foundations: skip link, semantic landmarks, labelled controls, focus-visible styles, reduced-motion support.

### Database

- PostgreSQL schema for schools, users, profiles, roles, academic years, campuses, classes, sections, subjects, students, teachers, guardians, and student–guardian relationships.
- UUID primary keys, `created_at` / `updated_at` timestamps, composite tenant-safe foreign keys, and targeted indexes.
- `auth.users` → `public.users` / `public.user_profiles` trigger.
- Row Level Security enabled on every application table, with security-definer helpers for tenant and role checks.
- Private Supabase Storage buckets and owner-scoped avatar policies.
- Idempotent local seed data for one demo school, Classes 1–12, sections, subjects, and sample people.

### Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — runtime layers, module boundaries, routing, and extension rules.
- [`docs/DATABASE.md`](docs/DATABASE.md) — schema, tenancy, RLS policy matrix, local setup, and verification checklist.
- [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md) — Day 1 delivery and the 30-day build sequence.
- [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) — conventions, checks, migration rules, and PR checklist.

---

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js `16.5.0` (App Router, Turbopack, Cache Components) |
| UI runtime | React `19.3.1` |
| Language | TypeScript `5` (strict) |
| Styling | Tailwind CSS `4.3.3` |
| Components | shadcn/ui `4.24.1` (`radix-nova` preset, unified `radix-ui`) |
| Database & auth | Supabase PostgreSQL, Supabase Auth, Supabase Storage |
| Supabase clients | `@supabase/supabase-js` `2.120.0`, `@supabase/ssr` `0.12.7` |
| Validation | Zod `4.6.7` |
| Forms | React Hook Form `7.93.0`, `@hookform/resolvers` `7.0.12` |
| Icons | Lucide React |
| Linting | ESLint `9.39.5` with `eslint-config-next` |

Next.js 16 conventions used here:

- `src/proxy.ts` replaces `middleware.ts`.
- Async `cookies()`, `headers()`, `params`, and `searchParams`.
- `cacheComponents` and `partialPrefetching` are enabled.
- Request-bound shells opt out with `export const instant = false` where a blocking route is the honest choice.

---

## Quick start

### 1. Install dependencies

```bash
npm install
```

### 2. Create local environment values

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Preview mode is on by default, so the dashboards work without Supabase. To connect a real project, fill in:

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public | Canonical app origin used for metadata. Defaults to `http://localhost:3000`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key; RLS still applies. |
| `NEXT_PUBLIC_DEMO_MODE` | Public | `true` keeps preview mode open. Set `false` to require authentication. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Privileged jobs only. Bypasses RLS. Never import into client code. |

### 3. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to `/dashboard/administrator`.

---

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to the administrator dashboard. |
| `/dashboard/administrator` | Administrator dashboard. |
| `/dashboard/teacher` | Teacher dashboard. |
| `/dashboard/student` | Student dashboard. |
| `/dashboard/parent` | Parent dashboard. |
| `/dashboard/[role]/[module]` | Role-scoped module foundation page. |
| `/sign-in` | Email/password sign-in screen. |
| `/auth/callback` | Supabase email-confirmation / OAuth code exchange. |

Module URLs are role-scoped so the active workspace is unambiguous and shareable, for example:

- `/dashboard/administrator/students`
- `/dashboard/teacher/assignments`
- `/dashboard/student/wellbeing`
- `/dashboard/parent/academics`

Valid module keys are defined in `src/config/modules.ts`.

---

## Supabase setup

The repository includes SQL migrations and a seed file but does not bundle a Supabase project.

### Option A — hosted project

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Then apply the seed in the Supabase SQL editor or with:

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
```

### Option B — local Supabase

```bash
npx supabase init
npx supabase start
npx supabase db reset
```

`supabase db reset` applies every migration and then runs `supabase/seed.sql`.

### Generate database types

Once the schema is applied, replace the hand-maintained `src/types/database.ts` with generated types:

```bash
npx supabase gen types typescript --linked > src/types/database.ts
```

### Create your first real user

The seed deliberately does **not** insert into `auth.users`. Create accounts through Supabase Auth (dashboard, invite flow, or Admin API). The `on_auth_user_created` trigger creates the matching `public.users` and `public.user_profiles` rows. Then grant a role:

```sql
insert into public.user_roles (user_id, role_id, school_id)
select '<auth-user-uuid>', r.id, '<school-uuid>'
from public.roles r
where r.key = 'school_admin';
```

See [`docs/DATABASE.md`](docs/DATABASE.md) for the full bootstrap sequence and RLS verification checklist.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create a production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint. |
| `npx tsc --noEmit` | Type-check without emitting. |

Recommended pre-merge check:

```bash
npx tsc --noEmit && npm run lint && npm run build
```

---

## Project structure

```text
src/
  app/
    (app)/                     Authenticated application shell
      dashboard/
        administrator/         Role dashboard
        teacher/
        student/
        parent/
        [role]/[module]/       Role-scoped module foundation pages
    (auth)/sign-in/            Sign-in experience
    auth/callback/             Supabase code exchange
  components/
    layout/                    App shell, sidebar, topbar
    shared/                    Domain-agnostic UI kit
    ui/                        shadcn/ui primitives
  config/                      Navigation, roles, module registry
  features/
    authentication/            Schema, form, server action
    dashboard/                 Preview data and dashboard components
    <domain>/module.ts         Module manifest for each domain
  lib/
    supabase/                  Browser, server, proxy, and admin clients
    storage/                   Storage provider interface
    env.ts                     Public environment validation
    env.server.ts              Server-only environment validation
  types/                       Database and domain types
supabase/
  migrations/                  Schema, RLS, storage
  seed.sql                     Local demo data
docs/                          Architecture, database, plan, contributing
```

### Module contract

Every domain owns a manifest:

```ts
export const studentsModule: DomainModule = {
  key: "students",
  name: "Students",
  summary: "A longitudinal student record...",
  status: "foundation",
  capabilities: ["Admission and enrolment records", "..."],
};
```

Feature implementation code belongs in `src/features/<module>/`. The manifest is metadata only; it is not a claim that the domain is complete.

---

## Known limitations

These are deliberate Day 1 boundaries, not hidden production claims:

- **Sample data only.** Dashboards read from `src/features/dashboard/data/preview.ts`. Nothing is fetched from Supabase.
- **Migrations not applied here.** The SQL is written for Supabase PostgreSQL. It has not been executed against a live project or local Supabase stack in this environment.
- **RLS not yet verified.** Policies and helper functions are defined, but they must be exercised with real users before production. Follow the checklist in `docs/DATABASE.md`.
- **Authentication is a foundation.** Sign-in and the callback exist. Sign-up, password recovery, invitations, MFA, and session revocation are Day 2+ work.
- **No CRUD yet.** Module pages describe planned capabilities; they do not create or edit records.
- **Hand-written database types.** `src/types/database.ts` must be regenerated from the applied schema.
- **Preview mode is open by design.** `NEXT_PUBLIC_DEMO_MODE` defaults to `true`. Set it to `false` before any deployed environment.
- **No automated tests yet.** TypeScript, ESLint, the production build, and route smoke checks are the current verification gate.

---

## Next step

Read [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md) for the Day 2 priorities: apply the schema, verify RLS with real users, complete the authenticated shell, and ship the first student-management vertical slice.
