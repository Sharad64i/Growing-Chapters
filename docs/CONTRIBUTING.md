# Contributing

Thank you for working on Next Chapter. This guide keeps changes consistent and safe.

---

## 1. Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Use a real Supabase project/local Supabase for auth/data work. Preview demo mode is only for UI review.

Recommended:
- Keep TypeScript strict.
- Use ESLint + project formatting conventions.
- Do not disable rules without a clear reason.

---

## 2. Before you start

1. Read [`ARCHITECTURE.md`](ARCHITECTURE.md) for boundaries and access patterns.
2. Read [`DATABASE.md`](DATABASE.md) before schema/policy/storage changes.
3. Read [`PROGRESS.md`](PROGRESS.md) and [`DEVELOPMENT_PLAN.md`](DEVELOPMENT_PLAN.md) for current status/priorities.
4. For account/auth changes, read [`ACCOUNT_LIFECYCLE.md`](ACCOUNT_LIFECYCLE.md).

---

## 3. Coding conventions

### TypeScript / app code
- Strict mode stays on.
- Prefer explicit types; avoid `any`.
- Validate external input with Zod (forms/actions/env).
- Keep server-side authorization/tenant checks in server code.

### Next.js / Supabase patterns (this repo)
- Next.js 16 patterns: async `params`/`searchParams`/`cookies()` where required.
- Use `createClient()` (server/browser) appropriately; use `createAdminClient()` only server-side after permission checks.
- Resolve tenant scope via membership (`getSchoolClient()` / guards), never trust client-provided `school_id`.
- Keep `src/proxy.ts` coarse; real authorization belongs in guards/server actions/RLS.

### UI
- Reuse existing UI primitives/patterns.
- Prefer server components; use client components only for interaction.
- Keep states clear: loading, empty, error, success.

---

## 4. Database & security rules

- Every schema change requires a new timestamped migration in `supabase/migrations/`.
- Never edit applied migrations.
- Update `src/types/database.ts` when schema/contracts change.
- RLS is mandatory for school-owned tables.
- Never expose `SUPABASE_SECRET_KEY` / service-role credentials to the browser.
- Preserve tenant isolation and role-based access.

---

## 5. Testing / checks

Run before committing/merging:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Useful extras:
```bash
npm run check      # lint + typecheck + test
npm run test:e2e   # Playwright (requires stable local app + Supabase test data)
```

Add/update tests when changing permissions, data scoping, account lifecycle, or server actions.

---

## 6. Git workflow

- Use feature branches (do not commit directly for feature work unless explicitly requested).
- Keep commits focused and meaningful (Conventional Commits preferred).
- Do not combine unrelated goals into one commit.
- Never commit secrets (`.env.local`, service keys).
- Merge/push to `main` only after required checks pass.

---

## 7. Definition of done (for feature work)

- Works in the UI (not mock-only) where applicable.
- Server-side auth/permission/tenant checks enforced.
- Schema changes migrated and typed.
- Tests/checks pass.
- Relevant docs updated (`PROGRESS.md` / domain docs as needed).
