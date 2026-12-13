# Next Chapter

**Next Chapter** is a student journey management platform for schools serving Classes 1–12. It brings academic operations, role-based portals, and account lifecycle management into one connected workspace for administrators, teachers, students, and parents.

This repository contains a working Next.js + Supabase application foundation with implemented school setup, student/teacher/parent management, role dashboards, and account invitation/linking flows.

> **Status note.** Core flows (auth/RBAC, school setup, academics, students, teachers, parents/guardians, role portals, account lifecycle baseline) are implemented and tested locally. Some modules remain partial/scaffolded (timetable operations depth, exams workflows, meetings/notifications center, wellbeing/career/AI). See [`docs/PROGRESS.md`](docs/PROGRESS.md).

---

## What is implemented

### Platform
- Next.js 16 App Router (TypeScript, Tailwind v4, shadcn/ui).
- Public landing page at `/` covering the product, role portals, security posture and build status.
- Supabase Auth + Postgres + Storage + RLS.
- Server-side session resolution, role mapping, route guards, and tenant-scoped school context.
- Demo-mode preview support for UI review (explicitly guarded; real writes still require real auth/membership).

### Role-based access
- Roles/workspaces: `administrator`, `teacher`, `student`, `parent`.
- Protected dashboard routes under `/dashboard/<role>/...`.
- Unknown dashboard role/module routes return 404.
- Disabled/suspended linked records are blocked from protected role access where applicable.

### Implemented modules
- **School setup**: school profile, academic years/terms, campuses/classes/sections/subjects.
- **Students**: admin CRUD, directory/search/filter/pagination, profile, enrollment, guardians, documents.
- **Teachers**: admin CRUD, directory, invite, subject/class-section assignments, class-teacher/subject-teacher responsibility model.
- **Parents/guardians**: guardian records, multi-guardian student links, parent invite/linking, parent portal with verified linked-student visibility.
- **Dashboards**: real admin/teacher/student/parent overview data where available, with empty states.
- **Account lifecycle**: invitation tracking, student/teacher/guardian/admin invite flows, resend/revoke, disable/reactivate role access, admin user-management page.

### Security model
- No public staff/platform registration.
- No client-trusted `school_id` for tenant decisions.
- Server-side permission + tenant checks on protected reads/mutations.
- Privileged Supabase admin operations are server-only.
- Parents can access only verified linked-student data.

---

## Quick start

### Prerequisites
- Node.js 20+
- npm
- Supabase project (or local Supabase) for real auth/data

### Install
```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

### Environment
Set values in `.env.local` (see `.env.example`):

- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_DEMO_MODE` (`true` for preview mode; `false` for real auth enforcement)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` / publishable key
- `SUPABASE_SECRET_KEY` (server-only; required for admin invite/link flows)

Never commit `.env.local` or secret keys.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript checks |
| `npm test` | Vitest tests |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright e2e (expects local app/Supabase setup) |
| `npm run check` | lint + typecheck + test |

---

## Database / Supabase

Migrations live in `supabase/migrations/` (applied in timestamp order). See [`docs/DATABASE.md`](docs/DATABASE.md).

Core tables include school/academic structure, users/roles/memberships, students/enrollments/documents, teachers/assignments, guardians/links, parent-portal records, and account invitations.

For local Supabase CLI workflows:
```bash
supabase start
supabase db reset
```

Before production use, apply migrations to the target project and verify RLS/access behavior (see `docs/DATABASE.md` and `docs/PROGRESS.md`).

---

## Project docs

- [`docs/PROGRESS.md`](docs/PROGRESS.md) — implemented / partial / pending status
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — architecture and access patterns
- [`docs/DATABASE.md`](docs/DATABASE.md) — schema/migrations/RLS notes
- [`docs/ACCOUNT_LIFECYCLE.md`](docs/ACCOUNT_LIFECYCLE.md) — account provisioning/linking/deactivation
- [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md) — roadmap
- [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) — contribution workflow

---

## Known limitations / follow-up

- Some modules are still scaffolded/partial (timetable, exams workflows, meetings, notifications center, wellbeing/career/AI).
- Account lifecycle baseline exists, but follow-ups remain: bulk student import, Supabase Auth user ban/revocation on deactivation, invitation acceptance reconciliation/webhook, last-login display, password reset UI, full school-admin provisioning UX.
- Teacher/parent assignment scoping is enforced in server/app queries; some RLS policies can be tightened further.
- Production Supabase migration + RLS verification should be recorded for the deployed project.

---

## License

No license file is currently included. Add one before external distribution.
