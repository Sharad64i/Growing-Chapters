# Development plan

This is a 30-day build plan for a pitch-ready student journey platform. It is sequenced so that every week produces something demonstrable, and so that security and data modelling are not deferred to the end.

The Day 1 foundation is complete. Everything below is the path from a labelled preview to a real, tenant-safe product.

> Status tracking: see [`docs/PROGRESS.md`](./PROGRESS.md) for the current implemented/partial/pending state and latest verification results.

---

## Day 1 — delivered

### Product and design

- [x] Product framing: Classes 1–12, one connected student journey.
- [x] Premium education SaaS visual language and design tokens.
- [x] Responsive application shell: sidebar, mobile sheet, topbar, profile menu, school/academic-year context.
- [x] Four role dashboards with clearly labelled sample data:
  - administrator,
  - teacher,
  - student,
  - parent.
- [x] Role-scoped URLs and navigation.
- [x] Shared component kit: page headers, stat cards, status badges, section cards, data tables, charts, lists, avatars, empty/loading states.
- [x] Module foundation pages for all 15 application domains.

### Platform

- [x] Next.js 16 App Router project with TypeScript, Tailwind v4, shadcn/ui.
- [x] Public and server-only environment validation with Zod.
- [x] Supabase browser, server, proxy, and admin clients.
- [x] Next.js 16 proxy for session refresh and authentication gating.
- [x] Sign-in screen with React Hook Form + Zod.
- [x] Real Supabase sign-in server action and auth callback route.
- [x] Safe internal redirect handling.
- [x] Storage provider interface.
- [x] Typed domain model and module registry.

### Database

- [x] Initial schema migration for 14 application tables.
- [x] Enums, constraints, composite tenant-safe foreign keys, and indexes.
- [x] `updated_at` triggers.
- [x] `auth.users` sync trigger.
- [x] RLS helpers and policies for every application table.
- [x] Private Storage buckets and owner-scoped avatar policies.
- [x] Idempotent local seed.

### Verification

- [x] `npx tsc --noEmit` passes.
- [x] `npm run lint` passes.
- [x] `npm run build` passes.
- [x] Development server renders `/`, all four dashboards, role-scoped module pages, and `/sign-in`.
- [x] Root and dashboard index redirect correctly.
- [x] Auth callback rejects a missing code and returns to sign-in.

### Status update (post-foundation)

- Goals 1-3 foundation delivered (auth/RBAC, school/academic structure, student management CRUD).
- Goals 4-6 and account lifecycle baseline also implemented (teachers, parents/guardians, role portals, invitations/linking/deactivation).
- Goal 7 academic operations implemented locally (attendance, timetable, study material, homework, evaluations).
- Goal 8.1 examination setup/timetable and Goal 8.2 marks entry/results implemented and verified. Exam Results and Evaluation Review Phases 1�4 implemented and verified (question setup, model answers, answer-sheet upload/mapping, per-question marking/audit, student result view, AI draft assist behind server service). Phase 5 evaluation checks/recheck inbox polish, ranks, comparisons and report cards remain.
- Migrations were applied in local Supabase during development; production/staging verification still needs to be recorded.
- Automated checks exist (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`; Playwright specs present).
- Still pending: public sign-up/recovery/MFA, multi-school switcher UX, bulk import, full audit log, formal SQL-level RLS verification record, and account-lifecycle hardening (auth-user ban/revoke, invitation acceptance reconciliation, last-login, password reset UI).

---

## Day 2 — make the foundation real

The goal is a trustworthy authenticated vertical slice, not more screens.

### 1. Apply and verify the database

- [ ] Create or link a Supabase project.
- [ ] Apply all three migrations.
- [ ] Apply the seed.
- [ ] Regenerate `src/types/database.ts`.
- [ ] Run the RLS verification checklist in `docs/DATABASE.md`.
- [ ] Fix any policy gaps with new migrations.
- [ ] Add a short `docs/DATABASE.md` note recording what was verified and when.

**Done when:** two schools and four roles are proven isolated by SQL-level tests, not by reading policies.

### 2. Complete the authenticated shell

- [ ] Resolve the current user, profile, school, and active academic year on the server.
- [ ] Replace the preview user and school with real context.
- [ ] Add a school switcher for users with multiple memberships.
- [ ] Add sign-out.
- [ ] Redirect authenticated users away from `/sign-in`.
- [ ] Handle users with no school membership with a clear "awaiting access" state.
- [ ] Make the role switch reflect real roles, not the preview list.

**Done when:** a real administrator signs in, sees their own school and name, and cannot see another school's data.

### 3. First student-management vertical slice

- [ ] Student list with search, class/section filters, status filter, and pagination.
- [ ] Student detail page with guardian links.
- [ ] Create and edit student forms validated with Zod.
- [ ] Server actions that resolve `school_id` from membership.
- [ ] Loading, empty, error, and permission-denied states.
- [ ] Audit fields on mutations.
- [ ] Optimistic or pending UI for form submission.

**Done when:** an administrator can create a student in their school, a teacher can read the permitted subset, and a guardian cannot see other students.

### 4. Test harness

- [ ] Add Vitest for schema and pure logic tests.
- [ ] Add Playwright for sign-in, shell, and student CRUD.
- [ ] Add SQL-level RLS tests for tenant isolation.
- [ ] Wire the checks into a single command.

**Done when:** `npm run check` runs type-check, lint, unit tests, and build.

---

## Week 1 — identity, school, and people

### Days 1–2

- Day 1 foundation (complete).
- Apply database, verify RLS, authenticated shell, student vertical slice.

### Days 3–4 — school and academic structure

- School profile and campus management.
- Academic years and the current-year selector.
- Classes and sections for Classes 1–12.
- Subject catalogue.
- Role assignment for school administrators.
- Invitations: create an auth user through the Admin API, then attach a role.

### Days 5–7 — people directory

- Teachers directory and detail.
- Guardians directory and student links.
- Bulk import for students and guardians (CSV, validated, dry-run first).
- Search, filters, and pagination across all directories.
- Audit log for membership and role changes.

**Week 1 demo:** a school administrator sets up a campus, academic year, classes, subjects, staff, students, and guardians, then invites a teacher.

---

## Week 2 — academic operations

### Days 8-9 - timetable and attendance

- [x] Timetable periods, rooms, and teacher assignments. (local: `timetable_entries`, manager-only writes, teacher/student/parent read views)
- [x] Daily attendance register for a section.
- [x] Attendance corrections with reason and audit.
- [x] Attendance summaries for student, section, and school.
- [x] Study material publishing (teacher/admin upload/link/note, student/parent read, signed downloads) - migration, role-scoped RLS proof and Playwright coverage complete.
- [x] Homework/assignment publish, submission, and teacher review workflow. (local: `homeworks`/`homework_submissions`, private attachments, teacher review, signed downloads, RLS proof and Playwright coverage complete)
- [x] Evaluation/feedback capture beyond existing read-only parent/student views. (local: reuses `student_feedback`, admin/teacher capture, shared vs staff-only, student/guardian read, RLS proof and Playwright coverage)
### Days 10–11 — assessments and gradebook

- [x] Examination setup and exam timetable. (Goal 8.1: `exams`/`exam_schedules`, manager-only writes, publish gate, duplicate/overlap/room conflict checks, teacher/student/parent read views, RLS proof and Playwright coverage)
- [x] Mark entry with absent flags and remarks. (Goal 8.2: `exam_marks`, admin/teacher paper entry, validation trigger, published-exam results with percentage/grade/pass-fail, RLS proof and Playwright coverage)
- [x] Exam results and evaluation review Phases 1�4. (questions/model answers/answer sheets/mappings/evaluations/audit/recheck tables; teacher workspace; student published result detail with script viewer and choice-rule counts; AI draft assist behind server service; server-side permissions; RLS proof; tests/tsc/lint/build/Playwright)
- [ ] Exam evaluation Phase 5: evaluation checks panel, recheck inbox/history workflow polish, and publish-block flag resolution UX.
- Assessment definitions, grade scales, and weightings.
- Student and parent views of results.
- Report-card draft generation.

### Days 12–13 — assignments

- Assignment creation with attachments.
- Student submissions through private Storage.
- Teacher feedback and return.
- Due-date and submission status views for each role.

### Day 14 — analytics foundation

- Attendance, assessment, and engagement aggregates.
- Class and student trend views.
- Exportable reports with permission checks.

**Week 2 demo:** a teacher takes attendance, creates an assessment, enters marks, sets an assignment, and a student and parent see the results.

---

## Week 3 — whole-child and future readiness

### Days 15–16 — wellbeing

- Private student check-ins.
- Pastoral notes with strict access controls.
- Counsellor workflow and escalation.
- Clear consent and visibility rules.

### Days 17–18 — safety and safeguarding

- Concern reporting with confidentiality.
- Assignment to a safeguarding lead.
- Immutable audit trail.
- Access restricted to explicitly authorised roles.

### Days 19–20 — learning and career

- Personalised learning plans and goals.
- Resource recommendations linked to subjects.
- Career interests, pathways, and guidance notes.
- Student-owned portfolio entries.

### Day 21 — notifications and workspace

- In-app notifications with read state.
- Email delivery adapter behind an interface.
- Preferences per user and per category.
- Workspace documents with Storage policies.

**Week 3 demo:** a student completes a wellbeing check-in, records a career interest, and receives a learning recommendation; a counsellor sees only what policy permits.

---

## Week 4 — hardening and pitch

### Days 22–23 — analytics and reporting

- School-wide dashboard with real aggregates.
- Role-appropriate exports.
- Performance pass on aggregate queries and indexes.
- Empty, partial, and error states for every report.

### Days 24–25 — administration

- School settings, branding, and academic-year rollover.
- Fee foundation if in scope for the pitch (invoices, status, receipts).
- User lifecycle: deactivate, transfer, revoke access.
- Audit log viewer for administrators.

### Days 26–27 — security and reliability

- Full RLS regression suite.
- Rate limiting and abuse controls on auth and public endpoints.
- Security headers and content security policy.
- Error monitoring and structured server logs.
- Backup and restore rehearsal.
- Dependency and secret scanning.

### Days 28–29 — quality and accessibility

- Keyboard and screen-reader pass on every primary flow.
- Mobile pass at 360px, 390px, 768px, 1024px, and 1440px.
- Loading and skeleton polish.
- Copy and empty-state review.
- Performance budget review.

### Day 30 — pitch readiness

- Seed a compelling demo school with realistic data.
- Record the end-to-end story for each role.
- Final verification: type-check, lint, tests, build, production smoke test.
- Freeze scope and write the handover notes.

**Final demo:** administrator sets up the school; teacher runs a class; student learns and checks in; parent sees progress; counsellor supports safely; leadership sees the whole picture.

---

## Module sequencing

| Priority | Module | Why |
| --- | --- | --- |
| 1 | Authentication | Every other module depends on identity. |
| 2 | School | Tenancy, academic years, campuses, classes, sections. |
| 3 | Students | The core record the product is built around. |
| 4 | Teachers | Needed for classes, assessment, and feedback. |
| 5 | Parents | Needed for the family experience. |
| 6 | Academics | Timetable, attendance, study material, homework and evaluations done locally (Goal 7). |
| 7 | Examinations | Setup/timetable, marks, and evaluation review Phases 1�4 done and verified; Phase 5 checks/recheck inbox polish, ranks, comparisons, report cards pending. |
| 8 | Assignments | Daily teaching workflow. |
| 9 | Analytics | Cross-domain insight. |
| 10 | Wellbeing | Whole-child differentiation. |
| 11 | Safety | Trust and safeguarding. |
| 12 | Learning | Personalisation. |
| 13 | Career | Future readiness. |
| 14 | Notifications | Cross-cutting engagement. |
| 15 | Workspace | Documents and collaboration. |
| 16 | Administration | Settings, audit, and operations. |

---

## Definition of done for a module

A module is done only when all of the following are true:

- [ ] Tables, indexes, and RLS policies are applied and verified.
- [ ] Server queries resolve the school from membership, never from the client.
- [ ] Mutations are validated with Zod on the server.
- [ ] Role-appropriate read and write permissions are tested.
- [ ] Loading, empty, error, and permission-denied states exist.
- [ ] The primary flow works at mobile and desktop widths.
- [ ] Keyboard and screen-reader access is checked.
- [ ] Audit-sensitive changes are recorded.
- [ ] Database types are regenerated.
- [ ] Tests cover the happy path and at least one cross-tenant denial.
- [ ] Documentation is updated.

---

## Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| RLS gaps discovered late | Data leakage | Verify on Day 2; add SQL-level isolation tests; keep policies conservative. |
| Scope creep across 16 domains | Nothing is deep enough to demo | Ship vertical slices in priority order; placeholders are honest. |
| Preview mode reaching deployment | Open access to sample data | Set `NEXT_PUBLIC_DEMO_MODE=false`; add a deployment check. |
| Hand-written database types drift | Runtime/type mismatch | Regenerate after every migration. |
| Wellbeing and safeguarding data over-exposed | Serious trust and legal risk | Design access before UI; restrict by explicit role; audit access. |
| Performance of aggregate dashboards | Slow school-wide views | Add indexes with each migration; measure before optimising. |
| Single-developer bus factor | Delivery risk | Document decisions, keep migrations reversible, keep the module contract small. |

---

## Success measures for the pitch

- A new administrator can set up a school and invite a teacher in under 10 minutes.
- A teacher can take attendance and record an assessment in under 5 minutes.
- A student can see what to do next without asking.
- A parent can understand their child's week in under 2 minutes.
- No cross-school data is reachable through the UI or the API.
- The production build is clean and every primary route has a loading and error state.
