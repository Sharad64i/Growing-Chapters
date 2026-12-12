# Database

Next Chapter uses Supabase PostgreSQL. This document describes the schema/migrations present in this repository, the tenancy model, RLS intent, and verification notes.

> **Status.** Migrations are written in `supabase/migrations/`. They were applied to the local Supabase development environment during feature work, but production/staging verification still needs to be run and recorded for the target Supabase project.

---

## 1. Migration order

| Order | File | Purpose |
| --- | --- | --- |
| 1 | `20261207090000_initial_schema.sql` | Core enums/tables/constraints/indexes/triggers/auth sync. |
| 2 | `20261207090100_row_level_security.sql` | Security-definer helpers, RLS enablement, grants, base policies. |
| 3 | `20261207090200_storage_buckets.sql` | Private Storage buckets and avatar/object policies. |
| 4 | `20261208090000_student_profiles.sql` | Student profile fields, `student_enrollments`, `student_documents`, storage policies. |
| 5 | `20261208100000_teacher_management.sql` | Teacher profile fields, teacher-subject/class assignment tables, policies. |
| 6 | `20261208110000_parent_portal.sql` | Parent portal data tables (announcements/messages/attendance/results/feedback/assignments) and policies. |
| 7 | `20261208120000_teacher_assignment_scope.sql` | Extends `teacher_class_assignments` with `subject_id` and `is_class_teacher`. |
| 8 | `20261208130000_account_lifecycle.sql` | `account_invitations` table and `user_roles` disable fields/policies. |
| 9 | `20261208140000_rls_assignment_scope.sql` | Assignment-scoped teacher visibility and student access helper. |
| 10 | `20261208150000_rls_disabled_roles.sql` | RLS helpers ignore disabled role assignments and inactive teacher records. |
| 11 | `20261209090000_attendance_management.sql` | Attendance sessions, per-session records, audit history, attendance RLS. |
| 12 | `20261210090000_timetable.sql` | `timetable_entries` (one row per period), teacher access helper and RLS. |
| 13 | `20261211090000_study_materials.sql` | `study_materials` for class/section learning resources, teacher-assignment helpers, RLS. |
| 14 | `20261212090000_homeworks.sql` | `homeworks` and `homework_submissions` with attachments, review feedback and RLS. |
| 15 | `20261213090000_examinations.sql` | `exams` and `exam_schedules` for exam setup and the exam timetable, with RLS. |
| 16 | `20261213091000_exam_marks.sql` | `exam_marks` per student/per paper, validation trigger and exam-result RLS. |
| 17 | `20261214090000_exam_evaluation_foundation.sql` | Exam evaluation foundation: question/model-answer/answer-sheet/evaluation/audit/recheck tables, validation triggers and RLS. |
| 18 | `20261214100000_exam_evaluation_flags.sql` | Evaluation check dismissals (flag key/scope/reason) for publish-gate review workflow. |

Applied migrations are immutable. Corrections/additions must be new timestamped migrations.

Local seed: `supabase/seed.sql` (applied by `supabase db reset` after migrations).

---

## 2. Core tenancy model

```text
schools
  |- academic_years
  |- campuses
  |   '- classes
  |       '- sections
  |- sections
  |- subjects
  |- students
  |   |- student_enrollments
  |   |- student_documents
  |   |- student_attendance
  |   |- student_results
  |   |- student_feedback
  |   '- student_assignments
  |- teachers
  |   |- teacher_subject_assignments
  |   '- teacher_class_assignments
  |- guardians
  |- student_guardians
  |- school_announcements
  |- parent_messages
  |- account_invitations
  |- roles (global) / user_roles (school-scoped membership)
  '- users / user_profiles (global identity/profile)
```

Tenant rule: school-owned rows carry `school_id`. Client input must never be trusted for tenant scope; server resolves school from authenticated membership (`getSchoolClient()` / `requireSchoolMembership()`) and RLS enforces DB-side access.

---

## 3. Key tables / additions

### Identity & access
- `users`, `user_profiles`: auth-synced identity/profile.
- `roles`, `user_roles`: role assignments. `user_roles` includes `disabled_at`, `disabled_by` for account deactivation without deleting records.
- `account_invitations`: tracks portal invitations (profile type/id, email, role, status, invited/accepted/revoked timestamps, metadata).

### School / academics
- `schools`, `academic_years`, `campuses`, `classes`, `sections`, `subjects`.
- `subjects` includes `code` (added by teacher management migration).

### Students
- `students`: profile/enrollment/contact/status fields (includes split name/email/phone fields from student profile migration; soft-delete fields).
- `student_enrollments`: enrollment records by academic year/class/section.
- `student_documents`: metadata for private storage documents.

### Teachers
- `teachers`: profile fields, status, optional `user_id` link.
- `teacher_subject_assignments`: teacher ↔ subject (school-scoped, unique pair).
- `teacher_class_assignments`: teacher ↔ class/section assignment with `subject_id` (nullable) and `is_class_teacher` (bool) for class-teacher/subject-teacher responsibilities.

### Timetable
- `timetable_entries`: one row per timetable period (school, academic year, class, section, subject, teacher, day of week 1–7, period number, start/end time, optional room, created/updated audit fields). Uniqueness is enforced per class/section/day/period; end time must follow start time; half-open intervals allow consecutive periods. Teacher access resolves through `teacher_class_assignments` via `public.teacher_has_timetable_assignment`.


### Study material
- `study_materials`: published learning content for one school/year/class (optionally section/subject/teacher). `material_type` is `document | video | link | note`. Uploaded files store `storage_path`/metadata in the private `learning-resources` bucket; links store `external_url`; notes require `description`. `published_at` is null for drafts.
- RLS: school managers full access; teachers can read assigned-class material and manage their own rows for assigned classes; students/verified guardians read only published rows for the enrolled/linked class+section.
- Helpers: `current_teacher_id(target_school_id)`, `current_teacher_has_assignment(target_school_id, target_class_id, target_section_id, target_academic_year_id)`.

### Homework
- `homeworks`: a teacher or school manager sets homework for one school/year/class (optionally section/subject/teacher) with required instructions, optional due date and one optional private attachment. `published_at` is null for drafts.
- `homework_submissions`: one row per homework and student. Students submit text and/or one attachment; teachers record review feedback and mark the row `reviewed`. A submission must contain text or an attachment. Unique on `(homework_id, student_id)`.
- RLS: managers full access; teachers read homework for assigned classes, manage their own homework and review submissions for assigned classes; students read published homework for their enrolled class/section and manage their own submission until reviewed; guardians read published homework and submissions for verified linked children.
- Attachments and submissions live in the private `learning-resources` bucket and are served only through server-minted signed URLs after a caller-scoped RLS lookup (`/files/homework/[id]`, `/files/homework-submission/[id]`).

### Evaluations
- Reuses `student_feedback` (no new table): staff record structured feedback with a category (`academic | general | attendance | report`), title, body and a shared/staff-only flag. The legacy `behaviour` category remains in the table constraint but is not offered in the UI; confidential behaviour/wellbeing notes are deferred to Goal 16.
- RLS: managers full access; teachers manage feedback for students they are assigned to; students and verified guardians read shared (`visible_to_parent = true`) entries only. Students and guardians cannot insert or update feedback.
- UI: `/dashboard/{administrator,teacher}/evaluations` capture and manage feedback; `/dashboard/{student,parent}/evaluations` read shared feedback.

### Examinations
- `exams`: a named assessment window for one school and academic year. `exam_type` is `unit | monthly | half_yearly | pre_board | practical | annual | other`; `starts_on`/`ends_on` bound the window; `published_at` is null for drafts.
- `exam_schedules`: one paper per exam/class/section/subject with paper date, start/end time, optional room, `max_marks` and optional `passing_marks`. Unique on `(school_id, exam_id, class_id, section_id, subject_id)` with `nulls not distinct` so a whole-class paper also blocks a duplicate section paper. Checks require `ends_on >= starts_on`, end time after start time, and passing marks at or below the maximum.
- Server-side conflict checks on save: paper date inside the exam window, section belongs to the chosen class/year, one paper per subject per class/section, no overlapping class/section papers on the same date, and no room double-booking on the same date.
- RLS: school managers (`academics.manage`) create, edit, publish and delete exams and papers; teachers read their school's exams and papers for assigned classes (drafts included); students and verified guardians read only published exams and papers for the enrolled/linked class+section. Teachers, students and guardians cannot insert or update exam rows.
- UI: `/dashboard/administrator/examinations` list/create/detail/edit with inline paper form and publish toggle; `/dashboard/{teacher,student,parent}/examinations` read-only timetables (parent and student pages also keep the legacy published results).
- `exam_marks`: one row per student per paper. Stores `marks_obtained`, `is_absent` and optional remarks. Absent rows carry no marks; present rows must have marks. Unique on `(school_id, exam_schedule_id, student_id)`.

## Exam Evaluation (Goal 8 Phases 1�4)

- `exam_questions`: per-schedule question/sub-question rows (prompt, max marks, section/topic, display order, choice-group key + required best count).
- `exam_question_model_answers`: one per question. Draft/edited/approved model answer + marking points; optional AI draft metadata. Only approved answers are visible to students/guardians via RLS.
- `exam_answer_sheets`: uploaded original/checked answer sheet file metadata in private `learning-resources` storage.
- `exam_answer_sheet_pages`: per-page rows for a sheet (page number, rotation) used for mapping/viewer navigation.
- `exam_question_page_mappings`: maps a student's answer-sheet page to a question.
- `exam_question_evaluations`: per student per question marks/feedback/status, AI suggestion fields (draft/accepted/edited/rejected) and teacher comment. Final awarded marks are teacher-controlled.
- `exam_marks_audit`: append-only log of marks/status changes (actor, old/new marks/status, reason, action). No updates/deletes by RLS.
- `exam_recheck_requests`: student recheck request per question (reason/status/teacher reply/resolution metadata).
- `exam_evaluation_flag_dismissals`: teacher/admin dismissal for a computed evaluation flag (flag key + optional student/question scope + reason) so serious issues can be explicitly dismissed before publish.
- `exam_schedules` evaluation publish fields: `evaluation_published_at`, `evaluation_published_by` gate student/guardian visibility of detailed evaluation results.
- A validation trigger keeps marks tied to the paper's exam, rejects students outside the paper class/section, and rejects marks above `exam_schedules.max_marks`. Server actions repeat the checks for readable errors and validate the submitting user's class assignment.
- RLS: managers read/write all marks; teachers read/write marks for papers in classes they are assigned to; students and verified guardians read only their own/linked-child marks, and only when the exam is published. Teachers/students/guardians cannot delete marks.
- Results UI: admin and teacher paper pages at `/dashboard/{administrator,teacher}/examinations/[examId]/schedules/[scheduleId]/marks`; students and guardians see published exam results (subject marks, percentage, grade, pass/fail/absent) on their examinations pages alongside the legacy published marks.
- Grades are derived in `src/features/examinations/grades.ts` (A+ ≥ 90 … E < 33) so a later configurable grade scale can replace the bands without rewriting saved marks. Ranks and report cards remain deferred to Goal 8 Part 3.

### Guardians / parent portal
- `guardians`, `student_guardians`: guardian records and verified guardian-student links (many-to-many).
- `school_announcements`: school-scoped announcements (audience metadata).
- `parent_messages`: parent/staff communication records (portal foundation).
- `student_attendance`, `student_results`, `student_feedback`, `student_assignments`: linked-student academic visibility data for portals.

---

## 4. RLS / access model (intended)

RLS is enabled on school-owned tables. Policies are conservative and school-scoped.

### Helpers (from base RLS migration)
- `public.is_platform_admin()`
- `public.is_school_member(school_id)`
- `public.has_school_role(school_id, roles[])`

### General rules
- **Platform admin**: cross-school admin access where intended by policies.
- **School managers** (`school_admin`/`principal` as configured): manage school-owned records in their school.
- **Teachers**: can read school/assignment-relevant records; assignment-scoped access is enforced in app/server queries and should continue to be tightened in RLS where practical.
- **Students**: only own records/profile data (and linked data exposed by policy).
- **Guardians/parents**: only verified linked-student data (`student_guardians` relationship + active account). No access to unlinked students.
- **Sensitive wellbeing/counselling/safety records**: not exposed through ordinary parent portal APIs/queries.

### Account lifecycle enforcement
- Disabled `user_roles` (`disabled_at` set) are ignored by session resolution, guards, and RLS helpers (`is_school_member`, `has_school_role`, `current_user_school_ids`, guardian/teacher/student access checks).
- Deactivation revokes app access by disabling the role assignment and by applying a global Supabase Auth ban only when the user has no active school roles left. Historical records are never deleted.
- `students` rows that are soft-deleted/inactive and `teachers` rows marked inactive do not satisfy access helpers.

---

## 5. Storage

Private buckets (from storage migration and later student-document policy additions):
- `avatars`
- `student-documents` (private; school-manager/staff access via policies; used by student document metadata flow)
- `learning-resources` (private; study-material uploads use admin storage client; downloads use short-lived signed URLs minted only after a caller-scoped RLS check)

Do not make sensitive buckets public. Storage access must follow authenticated, school-scoped policies.

---

## 6. Server access pattern

- Browser/client: anon key only (`createClient()` / browser client). Never expose service-role key.
- Server mutations/privileged admin flows (invites, role assignment, linking): `createAdminClient()` only after server-side permission + tenant checks.
- Tenant context: `getSchoolClient()` / `requireSchoolMembership()` resolves school from membership.
- Route guards: `requireAuth()`, `requireRoleAccess()`, `requireSchoolMembership()`.

---

## 7. Types

`src/types/database.ts` is hand-maintained to match schema/contracts (including newer tables/columns). Regenerate/sync types when schema changes and keep `Relationships` compatible with the project’s Supabase typing approach.

---

## 8. Verification checklist

Run/record before production:

```bash
# Local (if using Supabase CLI)
supabase db reset
supabase db push   # for linked project

# App checks
npm run typecheck
npm run lint
npm test
npm run build
```

Manual/RLS verification minimum:
- School A user cannot read/write School B rows.
- Parent/guardian can only access verified linked students.
- Teacher sees only assignment-scoped students/classes where enforced.
- Disabled role assignment cannot access protected dashboards.
- Student/guardian/teacher invite creates auth user, role assignment, profile link, and invitation record.
- Deactivation preserves records but blocks access.

Local verification performed (2026-12-09):
- `supabase db reset` applied every migration (including `20261208140000_rls_assignment_scope.sql` and `20261208150000_rls_disabled_roles.sql`) plus `supabase/seed.sql`.
- `20261211090000_study_materials.sql` was originally applied directly to the running local DB during development; a clean `supabase db reset` is still required as a final Goal 7 gate. Study-material RLS verification was rerun as `authenticated` (not superuser) and passed: admin sees drafts, teacher/student/parent see published only, teacher create limited to assigned class, unassigned/student inserts rejected, parent update 0.
- Study-material Playwright coverage (`tests/e2e/study-materials.spec.ts`) passed: admin publish + draft, document upload and signed download, role visibility, route guards, unknown-material 404.
- Homework RLS and Playwright coverage passed (2026-12-12): admin drafts, role visibility, assigned-class create, student submission rules, teacher review lock, guardian read, signed downloads and route guards.
- Evaluation RLS and Playwright coverage passed (2026-12-12): admin sees all feedback, teacher scoped to assigned students, shared-only student/guardian reads, student/parent write attempts rejected, admin edit and cleanup.
- Examination RLS and Playwright coverage passed (2026-12-13): admin sees both draft and published exams/papers, teacher sees papers for the assigned class, student and guardian see only the published exam/paper for the enrolled/linked class, teacher/student insert and exam update attempts denied, duplicate paper and invalid time/passing-marks constraints rejected.
- Exam-mark RLS and Playwright coverage passed (2026-12-13): admin sees all marks, assigned teacher reads/writes marks for assigned papers only, unassigned teacher insert/update denied, student and guardian see only their own/linked-child marks for published exams, student insert denied, marks above the paper maximum and absent-with-marks rejected, mismatched student/paper rejected.
- SQL/RLS checks executed as `authenticated` for teacher assignment scope, parent verified links, student self-access, school-admin access, and platform-admin cross-school access. Each check was repeated after setting `user_roles.disabled_at`; all access dropped as expected.
- Playwright suite: 23 tests passed against the local stack (auth, role portals, parent portal, student directory, account management and profile pages).

See also: `docs/PROGRESS.md` and `docs/ACCOUNT_LIFECYCLE.md`.
