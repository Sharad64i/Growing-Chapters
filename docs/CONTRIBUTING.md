# Contributing

Thank you for working on Next Chapter. This guide covers the conventions that keep the foundation coherent as the product grows.

---

## 1. Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Preview mode is on by default. Fill in Supabase values only when you need real authentication or data.

Recommended editor setup:

- TypeScript strict mode is enabled; do not weaken it.
- Install the Tailwind CSS IntelliSense extension.
- Use the repository ESLint config; do not disable rules inline without a comment explaining why.

---

## 2. Before you start

1. Read [`ARCHITECTURE.md`](ARCHITECTURE.md) for the layering rules.
2. Read [`DATABASE.md`](DATABASE.md) before touching schema or policies.
3. Check [`DEVELOPMENT_PLAN.md`](DEVELOPMENT_PLAN.md) for the current priority.
4. Confirm whether your change is a **foundation** change or a **domain** change. Keep them in separate commits where practical.

---

## 3. Coding conventions

### TypeScript

- Strict mode stays on.
- Prefer explicit domain types over `any`.
- Use `type` for object shapes and unions; use `interface` for extensible provider contracts.
- Do not use non-null assertions to silence a real null case. Handle the null.
- Keep server-only modules marked with `import "server-only"`.

### Server and client boundaries

- Default to Server Components.
- Add `"use client"` only when you need state, effects, browser APIs, or event handlers.
- Never import a server-only module into a client component.
- Never pass the service-role key, raw session, or sensitive records to a client component.
- Client components receive narrow, serialisable props.

### Data access

- Use the request-scoped Supabase client for user-facing reads and writes so RLS applies.
- Resolve `school_id` from the authenticated user's membership. Never trust a `school_id` from a form, query string, or client action.
- Use the service-role client only in privileged server jobs, and document why.
- Validate every mutation with Zod on the server, even if the client already validates.
- Return `ActionResult` for user-facing mutations. Do not leak stack traces or account existence.

### Naming

- Files: kebab-case (`student-list.tsx`).
- Components: PascalCase.
- Functions and variables: camelCase.
- Database: snake_case.
- Route segments: kebab-case.
- Module keys: lowercase, no separators (`students`, `wellbeing`).

### Formatting

- Follow the existing style: two-space indentation, double quotes, trailing commas, semicolons.
- Keep imports grouped: external, then internal (`@/...`), then relative.
- Prefer early returns over deep nesting.

---

## 4. Module boundaries

Each domain owns:

```text
src/features/<module>/
  module.ts          Manifest and capabilities
  components/        Domain-specific UI
  schemas/           Zod validation
  server/            Queries and server actions
```

Rules:

- Shared, domain-agnostic UI belongs in `src/components/shared/`.
- Generated shadcn primitives belong in `src/components/ui/`.
- A feature must not import another feature's internal files. Promote shared code to `src/lib/` or `src/components/shared/` first.
- The module registry is metadata. Do not mark a module `foundation` or `in_progress` unless the stated capability actually exists.

---

## 5. Routing conventions

- Role-scoped module URLs: `/dashboard/<role>/<module>`.
- Use `getNavHref(role, href)` when generating navigation links.
- Invalid roles or module keys must call `notFound()`.
- Keep dashboard pages role-specific; do not create one page with a hidden role switch.
- Add `metadata` or `generateMetadata` to every page.
- Provide loading and error states for routes that fetch data.

---

## 6. UI conventions

- Use the design tokens in `src/app/globals.css`. Do not hard-code brand colours.
- Use semantic tokens (`bg-background`, `text-muted-foreground`, `border-border`) rather than raw palette values.
- Use the shared components before creating a new pattern.
- Every interactive control needs a visible focus state and an accessible name.
- Icon-only buttons require `aria-label`.
- Do not rely on colour alone to convey status; pair it with text or an icon.
- Tables need a caption or an adjacent heading; keep horizontal scroll for dense data.
- Test at 360px, 390px, 768px, 1024px, and 1440px.
- Respect `prefers-reduced-motion`.

### Sample data

- Preview data lives in `src/features/dashboard/data/preview.ts`.
- Every preview screen must display the `PreviewNotice` or an equivalent explicit label.
- Never present sample data as a live school record.
- When a screen becomes real, remove its sample data and preview notice together.

---

## 7. Database and migrations

### Rules

1. **Never edit an applied migration.** Add a new timestamped file.
2. **One logical change per migration.** Schema, RLS, and data backfills can be separate files.
3. **Every school-owned table gets `school_id` and RLS.**
4. **Prefer composite foreign keys** to enforce tenant consistency at the database level.
5. **Add indexes for real access paths**, especially foreign keys and common filters.
6. **Use `on delete` deliberately.** `cascade` for owned rows, `restrict` for referenced structure, `set null` for optional links.
7. **Pin `search_path`** on security-definer functions.
8. **Revoke execute from `public`** and grant only to `authenticated` for helpers.
9. **Test policies with real users**, not by inspection alone.
10. **Regenerate types** after schema changes.

### Migration naming

```text
supabase/migrations/YYYYMMDDHHMMSS_short_description.sql
```

### Policy review questions

- Who can select, insert, update, and delete this row?
- Can a user in School A reach a row in School B?
- Can a user grant themselves a role or change their own membership?
- Does the policy recurse through another RLS-protected table? If so, use a security-definer helper.
- Is the policy tested with a user who has no roles?

### Seed data

- Keep `supabase/seed.sql` idempotent.
- Do not insert into `auth.users`.
- Use fixed UUIDs for stable local references.
- Do not include real personal data.

---

## 8. Authentication and security

- Set `NEXT_PUBLIC_DEMO_MODE=false` in every deployed environment.
- Never commit `.env.local` or real keys. `.env.example` is the only committed env file.
- The service-role key is server-only. Never prefix it with `NEXT_PUBLIC_`.
- Re-authorise in every Server Action and Route Handler; do not trust the UI.
- Use `safeRedirectPath` for any user-supplied redirect target.
- Log error codes or digests, not secrets, tokens, or full records.
- Keep Storage buckets private unless a reviewed policy explicitly makes an object public.

---

## 9. Checks before a pull request

Run:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

If you changed the database:

```bash
npx supabase db reset
npx supabase gen types typescript --linked > src/types/database.ts
```

If you changed a primary flow, smoke-test it in the browser at mobile and desktop widths.

---

## 10. Pull request checklist

- [ ] The change has a clear, narrow purpose.
- [ ] TypeScript, ESLint, and the production build pass.
- [ ] New server code validates input and resolves tenancy from membership.
- [ ] New tables have RLS policies, indexes, and a verification note.
- [ ] New UI uses the shared components and design tokens.
- [ ] Loading, empty, error, and permission-denied states are handled where relevant.
- [ ] Sample data is labelled or removed.
- [ ] Accessibility was checked with a keyboard and a screen reader where practical.
- [ ] Documentation is updated.
- [ ] No secrets, real personal data, or service-role keys are committed.

---

## 11. Commit style

Use short, imperative subjects:

```text
add student list filters
fix guardian policy recursion
document rls verification steps
```

Keep refactors separate from behaviour changes. Do not mix formatting-only churn with logic.

---

## 12. When in doubt

- Prefer the smaller, honest implementation.
- Prefer a placeholder over a fake integration.
- Prefer a database constraint over an application convention.
- Prefer an explicit denial over an accidental grant.
- Ask before changing a public route, a table, or a policy that other work depends on.
