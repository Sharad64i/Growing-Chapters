# Architecture

Next Chapter is a **modular monolith**: one Next.js application for all roles, with domain code separated by feature folders and shared contracts. The system is server-first, tenant-safe, and role-aware.

---

## 1. Design principles

1. **Server-first, client where it earns its place.**
   Data access, authorization, and privileged mutations run on the server. Client components are used for interaction (forms, dialogs, menus, tables).

2. **Tenant isolation is structural.**
   School-owned records carry `school_id`. The client never supplies trusted tenant scope. School context is resolved from authenticated membership (`getSchoolClient()` / `requireSchoolMembership()`) and enforced again by Supabase RLS.

3. **Role is part of the URL.**
   Workspaces are explicit: `/dashboard/<role>/<module>`. `src/proxy.ts` rejects unknown role/module pairs early; server guards enforce role access again.

4. **Real data where implemented, safe empty states elsewhere.**
   Implemented modules use real Supabase-backed data and server actions. Modules not yet built show empty/placeholder states, not fake records presented as live data.

5. **No second auth system.**
   Supabase Auth is the identity provider. The app layers session resolution, role mapping, school membership, account linking, and guards on top.

---

## 2. Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js 16.5.0 (App Router) | Server Components by default; route handlers for auth callbacks. |
| Language | TypeScript (strict) | Shared domain + DB types. |
| Styling | Tailwind CSS v4 + shadcn/ui | Tokenized UI primitives. |
| Validation | Zod | Env and form/action input validation. |
| Data/Auth | Supabase (Postgres, Auth, Storage, RLS) | Browser/server/admin clients; migrations in `supabase/`. |
| Testing | Vitest + Testing Library + Playwright | Unit/component tests and e2e specs. |

---

## 3. Route map

### Public/auth
- `/` landing
- `/sign-in` sign-in
- `/auth/callback` Supabase auth callback / code exchange
- `/auth/sign-out` sign-out route
- `/access-pending` authenticated but missing/disabled role access

### App (protected)
- `/dashboard` role redirect
- `/dashboard/<role>` role dashboard
- `/dashboard/<role>/<module>` role module pages

Implemented role portals (real data where available):
- **Administrator**: overview, school setup, academics, students, teachers, parents, users/account lifecycle.
- **Teacher**: overview, assigned-class student visibility (assignment-scoped).
- **Student**: overview/profile/academic summary for linked student record.
- **Parent**: overview and linked-child progress views (verified guardian links only).

`src/proxy.ts` refreshes Supabase sessions and performs coarse auth/route gating. It does **not** replace server-side authorization.

---

## 4. Source layout (high level)

```text
src/
  app/                      # routes (public, auth, dashboards)
  components/               # UI/layout/shared components
  config/                   # navigation, dashboard/module config
  features/                 # domain modules (actions, queries, schemas, components)
    accounts/
    admissions/
    classes/
    parents/
    school/
    students/
    teachers/
    ...
  lib/
    auth/                   # session, guards, permissions, role mapping
    supabase/               # browser/server/admin/proxy clients
    school-context.ts       # tenant-scoped server client/context
    form-state.ts           # server action result helpers
  types/                    # domain + database types
supabase/
  migrations/
  seed.sql
docs/
tests/
```

---

## 5. Auth, roles, and guards

### Session/context
`src/lib/auth/session.ts` resolves the signed-in user, profile, active school memberships, and role assignments. Disabled role assignments (`user_roles.disabled_at`) are ignored.

### Role mapping
Supabase role keys map to dashboard roles:
- `platform_admin`, `school_admin`, `principal`, `accountant` -> `administrator`
- `teacher`, `counsellor` -> `teacher`
- `student` -> `student`
- `parent` -> `parent`

### Guards
- `requireAuth()` – requires real session (preview mode exception is explicit/documented for UI review only).
- `requireRoleAccess(role)` – enforces role workspace access; redirects to own dashboard/access pending.
- `requireSchoolMembership()` / `getSchoolClient()` – resolves tenant context for data reads/mutations.

Guards also block inactive/suspended linked records where applicable (e.g., inactive teacher, suspended/withdrawn student).

---

## 6. Data access patterns

### Reads
- Server Components / server queries load data with tenant-aware Supabase clients.
- Parent reads use verified guardian-student link checks.
- Teacher student visibility is scoped by teacher assignments.

### Mutations
- Server Actions validate input with Zod.
- Actions check permissions and tenant context before writes.
- Privileged operations (invites, auth-admin lookups, role assignment/linking) use `createAdminClient()` server-side only.

### No client-trusted tenancy
Do not accept `school_id` from client payloads for authorization decisions. Resolve from membership/session.

---

## 7. Domain modules (current)

- **School setup / academics**: school profile, academic years/terms, classes, sections, subjects.
- **Students**: CRUD, directory/search/filter/pagination, profile, enrollment, guardians, documents.
- **Teachers**: CRUD, directory, invitation, subject/class/section assignments, class-teacher/subject-teacher scope.
- **Parents/guardians**: guardian records, student links, invitation, parent dashboard, linked-student progress views.
- **Accounts/lifecycle**: invitation tracking, resend/revoke, disable/reactivate role access, admin user-management UI.
- **Dashboards**: role-specific real summaries and empty states.

Planned/partial modules (timetable, attendance workflows, exams operations, meetings, notifications center, wellbeing/career/AI) remain scaffolded or partial unless explicitly implemented.

---

## 8. Account lifecycle

See `docs/ACCOUNT_LIFECYCLE.md` for the detailed flow.

Key rules:
- No public registration for staff/platform roles.
- Student/teacher/guardian accounts are invited/linked by authorized admins.
- No automatic email-match linking; linking is explicit and school-scoped.
- Deactivation revokes access without deleting records.
- Invitation tokens/delivery are handled by Supabase; app tracks invitation records/status.

---

## 9. Security notes

- Keep service-role keys server-only.
- Server-side permission checks on every protected read/mutation.
- RLS is mandatory defense in depth.
- Preview/demo mode must never bypass real write protections.
- Sensitive wellbeing/counselling/safety data is excluded from ordinary parent surfaces.

---

## 10. Testing and verification

Current verification baseline:
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`

Playwright e2e specs exist (including role portals). Local e2e can be sensitive to dev-server warmup/environment; run against a stable local app + Supabase state.

See `docs/PROGRESS.md` for implementation status and known gaps.
