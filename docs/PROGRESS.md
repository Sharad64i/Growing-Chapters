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
- Goal 7 Part 3 Study material: complete and verified (migration 20261211090000_study_materials.sql, RLS, signed download route, admin/teacher/student/parent pages, Playwright coverage). Role-scoped RLS proof: admin sees drafts, teacher/student/parent see published only, teacher create limited to assigned class, unassigned/student inserts rejected, parent update 0. Signed download returns the private file through the server route.
- Goal 7 Part 4 Homework: complete and verified (migration 20261212090000_homeworks.sql, RLS, private attachments, admin/teacher/student/parent pages, Playwright coverage). Role-scoped RLS proof: admin sees drafts, teacher/student/parent see published only, teacher create limited to assigned class, student submits only for published enrolled homework, student edits own submission until review, teacher reviews assigned-class submissions, guardians read linked-child submissions. Submissions stop being editable after teacher review.
- Goal 7 Part 5 Evaluation: complete and verified (reuses `student_feedback`, no new migration; admin/teacher capture UI, student/guardian read views, shared vs staff-only visibility, Playwright coverage). Role-scoped RLS proof: admin sees all feedback, teacher sees assigned students' feedback, students/guardians see shared entries only, teacher insert limited to assigned student, student/parent inserts and updates rejected, invalid category rejected. Confidential behaviour/wellbeing notes remain deferred to Goal 16.
- Goal 7 complete locally and verified. Final gate on a clean local stack: `supabase db reset`, demo users re-provisioned, role-scoped RLS matrix re-run for timetable, study material, homework and evaluations, and the full Playwright suite (59 tests) passed against the production build. Exam scheduling, meeting schedules, notification center still placeholders.
- Goal 8 Part 1 Examination setup: complete and verified (migration `20261213090000_examinations.sql`, `exams` + `exam_schedules`, admin create/edit/delete/publish, paper timetable with server-side duplicate subject, class time-overlap and room double-booking checks, teacher/student/parent read views, Playwright coverage). Role-scoped RLS proof: managers read/write all school exams and papers; teachers read their school's exams and papers for assigned classes (drafts included); students and guardians read only published exams and papers for the enrolled/linked class+section; student/teacher writes rejected. Marks entry, results and report cards remain for Goal 8 Parts 2–4.
- Goal 8 Part 2 Exam marks: complete and verified (migration `20261213091000_exam_marks.sql`, `exam_marks` + validation trigger, admin/teacher bulk marks entry with absent flags and remarks, percentage/grade/pass-fail views, Playwright coverage). Role-scoped RLS proof: admin sees all marks, assigned teacher reads/writes only assigned papers, unassigned teacher writes denied, students/guardians see own/linked-child marks only for published exams, student writes denied, over-max and absent-with-marks constraints enforced. Rank and report-card generation remain for Goal 8 Part 3.
- Goal 8 Exam Results and Evaluation Review (Phases 1-5): implemented and verified locally (migrations `20261214090000_exam_evaluation_foundation.sql`, `20261214100000_exam_evaluation_flags.sql`, sample seed `supabase/seed_exam_evaluation_sample.sql`). Phase 1: evaluation tables with RLS/validation. Phase 2: teacher workspace (question setup, approved model answers, original/checked sheet upload, page mapping, per-question marking with audit, publish gate). Phase 3: student published result list/detail (own results only, date filter, summary counts, answer-script viewer, counted/ignored choice-rule labels, per-question feedback/model answer, recheck request). Phase 4: AI-assisted model-answer/feedback drafts behind one server service (`AI_PROVIDER`/`AI_API_KEY`/`AI_MODEL`/`AI_BASE_URL`); AI never sets final marks and low-confidence/unreadable cases require manual review. Phase 5: server-computed evaluation checks panel (unapproved model answers, missing marks, marks above max, invalid choice rules, unmapped pages, needs manual review, AI/teacher gap, similar-feedback-different-marks heuristic), dismiss-with-reason flags, publish blocked on unresolved serious issues, and teacher recheck inbox reply/resolve workflow.
- Bulk student import.

## Not implemented yet
- Full Goals 7+ module functionality (academics operations depth, wellbeing, safety, career, AI, etc.) beyond foundations/placeholders.
- Full cross-tenant/cross-role E2E matrix in CI-quality stable runs.
- Production Supabase migration/verification record in docs.

## Verification (latest implementation passes)
- `npx tsc --noEmit` ✅
- `npm run lint` ✅
- `npm test` ✅ (16 files, 120 tests)
- `npm run build` ✅
- `npx playwright test` ✅ (72 tests across auth, accounts, role portals, students, parents, timetable, study material, homework, evaluations and examinations against the production build)
- `npx playwright test tests/e2e/study-materials.spec.ts` ✅ (9 tests: admin publish/draft, document upload + signed download, student/parent/teacher visibility, route guards, 404)
- `npx playwright test tests/e2e/examinations.spec.ts` ✅ (13 tests: draft/publish, papers, duplicate/overlap/room/date-window conflicts, paper edit, admin/teacher marks entry, absent/over-max validation, teacher/student/parent visibility, route guards, cleanup)

## Verification note (2026-12-12)
- Timetable fix commit 66c2269 pushed to origin/main.
- Study-material RLS re-verified as `authenticated` (not superuser) on the local Supabase DB; Playwright passes against the dev server on port 3010.
- Goal 7 final gate passed on the production build: all 59 Playwright tests green, and the e2e cleanup helpers now wait for PPR-streamed lists before counting rows so test data is always removed.

## Notes
- Do not expose service-role credentials to the browser.
- Keep server-side permission checks for all protected reads/mutations.
- Use migrations for schema changes and keep `src/types/database.ts` in sync.
