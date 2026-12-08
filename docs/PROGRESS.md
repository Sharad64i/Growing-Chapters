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
- Platform-admin school-admin invitation action.
- Admin user-management page (accounts/invitations, resend/revoke, disable/reactivate).
- Password reset request/set-new-password UI flow (Supabase recovery).
- Disable action also attempts Supabase auth session revocation and global ban when no active roles remain (best-effort; role disable is source of truth).
- Account lifecycle docs: `docs/ACCOUNT_LIFECYCLE.md`.

## Partially implemented / needs follow-up
- Assignment-scoped RLS tightening added in migration `20261208140000_rls_assignment_scope.sql` (teacher assignment visibility + teacher-student access helper; still needs production/staging SQL verification).
- Full invitation acceptance reconciliation (Supabase handles token delivery; app tracks invitation records; no webhook/reconciliation job).
- Auth-user ban/disable on deactivation is best-effort (global sign-out + ban only when no active roles remain). Role disable remains source of truth.
- Last-login tracking not implemented.
- School-admin provisioning workflow is minimal (invite action exists).
- Student activation is admin invite/link only (no self-serve activation reconciliation).
- Timetable, homework evaluation/submission workflows, exam scheduling, meeting schedules, notification center (placeholders/empty states where not built).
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

## Notes
- Do not expose service-role credentials to the browser.
- Keep server-side permission checks for all protected reads/mutations.
- Use migrations for schema changes and keep `src/types/database.ts` in sync.
