# Architecture

Next Chapter is a **modular monolith**. One deployable Next.js application owns the experience for every role, while domain code is separated by feature folders and a shared contract. The goal is to keep the Day 1 surface small enough to reason about, but shaped so that attendance, assessment, wellbeing, and career guidance can grow without turning into a tangle.

---

## 1. Design principles

1. **Server-first, client where it earns its place.**
   Data access, authorization, and mutations run on the server. Client components are reserved for interaction: menus, sheets, forms, and the role switcher.

2. **Tenant isolation is structural.**
   Every school-owned table carries `school_id`. Composite foreign keys keep related rows inside the same tenant. The client never supplies a trusted `school_id`; it is resolved from the authenticated user's membership and enforced again by RLS.

3. **Role is part of the URL.**
   A workspace is always explicit: `/dashboard/teacher/students` is the teacher's students module, not a global students page with hidden state. URLs are shareable and the active role is unambiguous during server rendering.

4. **Honest preview mode.**
   Sample data is labelled as sample data. Preview mode is a design and demo aid, not a fake production implementation. It is controlled by one environment flag and must be disabled in deployed environments.

5. **Domain boundaries before features.**
   Each domain owns a manifest and a feature folder. A manifest describes scope; it is not evidence that the domain is built.

6. **Database changes are migrations.**
   Schema, indexes, triggers, and RLS policies are versioned SQL. Applied migrations are never edited; corrections are new migrations.

---

## 2. Runtime layers

```text
Browser
  │
  ├─ React Server Components (pages, layouts, server-rendered data)
  ├─ Client Components (shell interactions, forms, menus)
  │
  ▼
Next.js server
  │
  ├─ src/proxy.ts              Session refresh + authentication gate
  ├─ Server Actions            Validated mutations
  ├─ Route Handlers            Auth callback, future webhooks
  │
  ▼
Supabase
  ├─ PostgreSQL + RLS          Tenant and role enforcement
  ├─ Auth                      Sessions, email confirmation, OAuth
  └─ Storage                   Private buckets + object policies
```

### Next.js 16 specifics

This project uses the App Router with **Cache Components** and **Partial Prefetching** enabled in `next.config.ts`.

- `src/proxy.ts` is the Next.js 16 replacement for `middleware.ts`. It refreshes the Supabase session and redirects unauthenticated users when preview mode is off.
- `cookies()`, `headers()`, `params`, and `searchParams` are asynchronous.
- Routes that read the session or URL state are request-bound. Where blocking is the honest behaviour, the route exports `instant = false`:
  - `src/app/(app)/layout.tsx` — the shell derives the active role from the URL and will eventually read the real session.
  - `src/app/(auth)/sign-in/page.tsx` — reads the session cookie and the `next` search param.
  - `src/app/(app)/dashboard/[role]/[module]/page.tsx` — resolves role and module from the URL.
- Valid role/module pairs are enumerated with `generateStaticParams` so their placeholder shells can be prerendered.
- Unknown role/module pairs are rejected in `src/proxy.ts` **before** the streaming shell starts. Cache Components otherwise streams a soft 404 with a `200` status; the proxy rewrites to the not-found UI with a real `404`.

This is a deliberate trade-off: correctness and a clear auth boundary first, then finer-grained caching once real data access exists.

---

## 3. Directory map

```text
src/
  app/
    layout.tsx                 Root document, fonts, metadata, tooltip provider
    page.tsx                   Redirect to the administrator dashboard
    error.tsx                  Global error boundary
    not-found.tsx              Global 404
    (app)/
      layout.tsx               Application shell boundary
      loading.tsx              Shell-level loading state
      dashboard/
        page.tsx               Redirect to the administrator dashboard
        administrator/page.tsx Administrator dashboard
        teacher/page.tsx       Teacher dashboard
        student/page.tsx       Student dashboard
        parent/page.tsx        Parent dashboard
        [role]/[module]/       Role-scoped module foundation page
    (auth)/
      layout.tsx               Auth surface layout
      sign-in/page.tsx         Sign-in screen
    auth/callback/route.ts     Supabase code exchange
  components/
    layout/                    AppShell, SidebarContent, Topbar
    shared/                    Reusable, domain-agnostic UI
    ui/                        shadcn/ui primitives
  config/
    navigation.ts              Role configs, navigation, href helpers
    modules.ts                 Module registry
  features/
    authentication/            Schema, form, server action, manifest
    dashboard/                 Preview data, stat grid
    <domain>/module.ts         One manifest per domain
  lib/
    env.ts                     Public env validation
    env.server.ts              Server-only env validation
    safe-redirect.ts           Internal redirect guard
    supabase/                  Browser, server, proxy, admin clients
    storage/                   Storage provider interface
  types/
    database.ts                Supabase schema types
    domain.ts                  Role, module, navigation, result types
supabase/
  migrations/                  Schema, RLS, storage
  seed.sql                     Local demo data
```

---

## 4. Feature module contract

Every domain in `src/types/domain.ts` has a key in `MODULE_KEYS` and a manifest:

```ts
export type DomainModule = {
  key: ModuleKey;
  name: string;
  summary: string;
  status: "foundation" | "planned" | "in_progress";
  capabilities: readonly string[];
};
```

The registry in `src/config/modules.ts` is the single source of truth used by:

- the role-scoped module route,
- the module placeholder page,
- metadata generation.

### Adding a domain

1. Add the key to `MODULE_KEYS` in `src/types/domain.ts`.
2. Create `src/features/<key>/module.ts` with the manifest.
3. Register it in `src/config/modules.ts`.
4. Add navigation entries in `src/config/navigation.ts` where the role should see it.
5. Add tables, indexes, and RLS in a new migration.
6. Add server queries and actions in `src/features/<key>/`.
7. Replace the placeholder with real screens incrementally.

A module is **not** considered delivered because its placeholder exists. Delivery requires real data access, authorization, validation, states, and tests.

---

## 5. Routing and role model

### Dashboard routes

```text
/dashboard/administrator
/dashboard/teacher
/dashboard/student
/dashboard/parent
```

Each has a dedicated page so the role experience can diverge freely.

### Module routes

```text
/dashboard/[role]/[module]
```

`[role]` must be one of the four dashboard roles. `[module]` must be a registered dashboard module key. Invalid combinations are rejected in `src/proxy.ts` with a `404` rewrite; the page also calls `notFound()` as a defensive fallback.

Navigation links are generated by `getNavHref(role, href)`:

- `/dashboard/administrator` stays as-is.
- `/students` becomes `/dashboard/administrator/students` for the administrator.
- `/students` becomes `/dashboard/teacher/students` for the teacher.

This keeps one navigation config while producing role-scoped URLs.

### Role configuration

`src/config/navigation.ts` defines, per role:

- label and description,
- home URL,
- preview user,
- grouped navigation.

The sidebar and topbar consume this config. Adding a nav item is a one-line change; the URL scoping is automatic.

### Preview role switch

The profile menu exposes the four preview roles. Selecting one navigates to that role's home URL. No server state is written; the URL is the source of truth. This avoids a second source of truth and the derived-state bugs that come with it.

---

## 6. Application shell

`src/components/layout/app-shell.tsx` is a client component because it owns the mobile sheet and the role switch navigation.

Responsibilities:

- derive the active role from the pathname,
- render the desktop sidebar,
- render the topbar with page label and role switch,
- render the mobile sidebar inside a sheet,
- provide the skip link and the content landmark,
- render the footer.

`src/app/(app)/layout.tsx` is a server component. It passes the preview flag and marks the route as request-bound. When real authentication lands, this is where the session and school context will be resolved and passed into the shell.

The shell uses a fixed 272px sidebar on large screens and a sheet below the `lg` breakpoint. Content is capped at 1440px for readable line lengths on wide monitors.

---

## 7. UI system

The visual system lives in `src/app/globals.css` as CSS custom properties consumed by Tailwind v4.

- Neutral page and card surfaces.
- One restrained indigo accent for primary actions and active navigation.
- Semantic tones for success, warning, info, and destructive states.
- Compact, high-signal typography; tabular numerals for metrics.
- Light and dark token sets.

Shared components in `src/components/shared/`:

| Component | Purpose |
| --- | --- |
| `PageHeader` | Eyebrow, title, description, actions. |
| `StatCard` / `StatGrid` | Metric cards with trend and tone. |
| `SectionCard` | Titled content surface with optional action. |
| `DataTable` | Typed, responsive table wrapper. |
| `StatusBadge` | Semantic status pill. |
| `EmptyState` | Consistent no-data state. |
| `PageLoading` | Shell and page skeletons. |
| `PreviewNotice` | Explicit sample-data disclosure. |
| `MiniBarChart`, `ProgressBar`, `AttendanceBar` | Lightweight data visuals. |
| `ActivityFeed`, `ScheduleList`, `AssignmentList` | Dashboard list patterns. |
| `UserAvatar` | Initials-based avatar with deterministic tone. |

Primitives in `src/components/ui/` come from shadcn/ui and are treated as vendored code: extend through composition, not by editing generated internals unless the change is intentional and documented.

---

## 8. Authentication flow

```text
/sign-in
  │  React Hook Form + Zod
  ▼
signIn server action
  │  validate again on the server
  ▼
supabase.auth.signInWithPassword
  │  @supabase/ssr writes session cookies
  ▼
router.push(validated next path)
```

- `src/features/authentication/schemas/auth.ts` is the shared schema.
- `src/features/authentication/components/sign-in-form.tsx` owns client validation and pending state.
- `src/features/authentication/server/actions.ts` re-validates, fails closed if Supabase is not configured, and returns a generic error that does not leak account existence.
- `src/lib/safe-redirect.ts` only allows single-slash internal paths, preventing open redirects.
- `src/app/auth/callback/route.ts` exchanges a one-time code for a cookie-backed session.

When Supabase is not configured, the form is disabled and the screen explains exactly which environment variables are missing. In preview mode, a separate button opens the administrator dashboard.

### Session refresh and gating

`src/lib/supabase/proxy.ts` refreshes the session on each request. `src/proxy.ts`:

- allows `/sign-in` and `/auth/*`,
- allows everything in preview mode,
- otherwise redirects unauthenticated users to `/sign-in?next=...`.

`NEXT_PUBLIC_DEMO_MODE=false` is the switch that turns this into a real gate.

---

## 9. Data access and authorization

The intended request path is:

```text
Server Component / Server Action
  → feature query or action
    → request-scoped Supabase client (user JWT, RLS enforced)
      → PostgreSQL
```

Rules:

1. **Never trust a client-supplied `school_id`.** Resolve membership from `auth.uid()`.
2. **Use the request-scoped server client** for user-facing reads and writes so RLS applies.
3. **Use the service-role client only in privileged server jobs.** It bypasses RLS and must never reach client code.
4. **Validate every mutation with Zod on the server**, even when the client also validates.
5. **Return typed results.** `ActionResult` distinguishes success from user-safe failure.
6. **Keep database types generated.** `src/types/database.ts` is hand-maintained today and must be regenerated after the schema is applied.

RLS is the final authority. UI checks are ergonomics, not security.

---

## 10. Storage

`src/lib/storage/index.ts` defines a provider interface so Supabase Storage can be replaced without touching feature code.

Buckets:

| Bucket | Access |
| --- | --- |
| `avatars` | Private; owner folder only. |
| `school-assets` | Private; no object policies yet. |
| `student-documents` | Private; closed until access rules are designed. |
| `learning-resources` | Private; closed until access rules are designed. |

The service role can manage all buckets for administrative jobs. Do not open a bucket to `public` to work around a missing policy.

---

## 11. Error, loading, and empty states

- `src/app/error.tsx` catches unexpected client-side render errors and offers retry and dashboard navigation.
- `src/app/not-found.tsx` handles unknown routes.
- `src/app/(app)/loading.tsx` renders the shell loading state.
- Module and dashboard pages use `EmptyState` where a list can legitimately be empty.
- Errors logged on the server include a code or digest, never secrets or full user records.

---

## 12. Extension recipe

To ship the first real vertical slice (students):

1. Apply the schema and verify RLS with a real school administrator and teacher.
2. Add `src/features/students/server/queries.ts` using the request-scoped client.
3. Add `src/features/students/schemas/student.ts` with create/update validation.
4. Add server actions that resolve the school from membership, never from the form.
5. Replace `/dashboard/[role]/students` with a real list, filters, detail view, and create/edit flows appropriate to the role.
6. Add loading, empty, error, and permission-denied states.
7. Add tests for tenant isolation and role boundaries.
8. Regenerate database types.

The same sequence applies to attendance, assessment, wellbeing, and every other domain.
