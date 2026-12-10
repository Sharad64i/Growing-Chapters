# Implementation Progress

Last updated: 2026-12-09 (local workspace)

This file tracks what is actually implemented in the codebase. It complements `docs/DEVELOPMENT_PLAN.md`.

## Merged / implemented

### Goal 1 — Authentication & RBAC foundation
- Supabase email/password sign-in, auth callback, sign-out.
- Server-side session/context resolution (user/profile/roles/school).
- Role-based dashboard redirect and protected routes.
- Route guard helpers (`requireAuth`, `requireRoleAccess`, school membership checks).
- Demo-mode preview context preserved for UI review when no real session (guarded).

### Goal 2 — School & academic structure
- School profile management.
- Academic years/terms, classes, sections, subjects management.
- School-scoped server actions/queries and RLS-backed schema.

### Goal 3 — Student management
- Student records CRUD (admin-managed).
- Student directory with search/filters/pagination.
- Enrollment/class-section linkage, guardian links, documents.
- Student profile view and form flows.

### Goal 4 — Teacher management
- Teacher profiles CRUD (admin-managed).
- Teacher directory/search/filter/pagination.
- Teacher account invitation (Supabase invite + role assignment + teacher profile link).
- Teacher-subject and teacher-class/section assignments.
- Teacher assignment model extended for Goal 6: `is_class_teacher` and subject-to-class/section mapping.

### Goal 5 — Parent portal
- Guardian records + admin management.
- Guardian-student linking (many-to-many) with verified access checks.
- Parent portal dashboard for linked children only.
- Child progress views (attendance/assignments/results/feedback/announcements/messages where data exists).
- Guardian invitation flow (Supabase invite + role assignment + guardian link).
- Server-side/RLS scoping prevents unlinked-student access.

### Goal 6 — Role-based portals & dashboard management
- Admin dashboard: real school-scoped counts, current academic year, pending tasks, recent announcements, management links.
- Teacher dashboard: real linked teacher profile, assignment counts, assigned classes/subjects, announcements, scoped empty states.
- Teacher student access scoped to assigned class/sections (server-side checks in list/detail).
- Student dashboard: linked student profile, class/section/year, attendance/assignment/result/announcement summaries with empty states.
- Inactive/suspended teacher/student records blocked by server guard.

### Account lifecycle (implemented baseline)
- `account_invitations` tracking table + role disable fields (`user_roles.disabled_at`).
- Session ignores disabled role assignments.
- Student portal invitation/linking flow (admin-managed).
- Platform-admin school-admin invitation action with explicit school selection.
- Admin user-management page (accounts/invitations, school, last login, manage links, resend/revoke, disable/reactivate).
- Password reset request/set-new-password UI flow (Supabase recovery).
- Disable action applies a global Supabase auth ban only when no active school roles remain; disabled role assignments are also blocked by RLS helpers.
- Basic invitation reconciliation: pending invitations are marked accepted when the invited auth user has confirmed or signed in.
- Account profile settings pages for administrator, teacher, and student (parent profile remains guardian contact management).
- Account lifecycle docs: `docs/ACCOUNT_LIFECYCLE.md`.

## Partially implemented / needs follow-up
- RLS hardening added in migrations `20261208140000_rls_assignment_scope.sql` and `20261208150000_rls_disabled_roles.sql` (teacher assignment visibility, disabled-role enforcement; still needs production/staging SQL verification).
- Invitation acceptance reconciliation is basic (auth confirmation/last sign-in check on admin view); no webhook/reconciliation job.
- Deactivation uses role disable + RLS enforcement and a global auth ban only when no active roles remain. Role disable remains source of truth.
- Last-login is derived from Supabase Auth activity, not stored in app tables.
- Student activation is admin invite/link only (no self-serve activation reconciliation).
- Goal 7 Part 2 Timetable: implemented locally and pushed (66c2269); migration + RLS + admin CRUD + teacher/student/parent read views + Playwright coverage.
- Goal 7 Part 3 Study material: implemented locally (migration 20261211090000_study_materials.sql, RLS, signed download route, admin/teacher/student/parent pages). Local migration applied; role-scoped SQL/browser verification pending; not committed yet.
- Goal 7 remaining: Part 4 Homework (replace legacy `student_assignments` read surface), Part 5 Evaluation (teacher feedback/marks; behaviour/confidential notes deferred to Goal 16). Exam scheduling, meeting schedules, notification center still placeholders.
- Study-material RLS/storage download path needs a role-scoped SQL + browser verification pass before treating as complete.
- Bulk student import.

## Not implemented yet
- Full Goals 7+ module functionality (academics operations depth, wellbeing, safety, career, AI, etc.) beyond foundations/placeholders.
- Full cross-tenant/cross-role E2E matrix in CI-quality stable runs.
- Production Supabase migration/verification record in docs.

## Verification (latest implementation passes)
- `npx tsc --noEmit` ✅
- `npm run lint` ✅
- `npm test` ✅ (10 files, 67 tests)
- `npm run build` ✅

## Verification note (2026-12-11)
- Timetable fix commit 66c2269 pushed to origin/main.
- Study material code is present locally (uncommitted) and migration 20261211090000_study_materials.sql was applied to the local Supabase DB; role-scoped RLS verification must be rerun with `set local role authenticated` before calling it verified.

## Notes
- Do not expose service-role credentials to the browser.
- Keep server-side permission checks for all protected reads/mutations.
- Use migrations for schema changes and keep `src/types/database.ts` in sync.
