# Database

Next Chapter uses Supabase PostgreSQL. This document describes the Day 1 schema, the tenancy model, the RLS design, and the steps required to apply and verify it.

> **Status.** The migrations in `supabase/migrations/` are written but have **not** been applied or RLS-tested against a live Supabase project in this environment. Treat the policy matrix below as the intended contract, then verify it with real users before production. See [Verification checklist](#verification-checklist).

---

## 1. Migration order

| Order | File | Purpose |
| --- | --- | --- |
| 1 | `20261207090000_initial_schema.sql` | Enums, tables, constraints, indexes, `updated_at` triggers, auth sync trigger. |
| 2 | `20261207090100_row_level_security.sql` | Security-definer helpers, RLS enablement, grants, policies. |
| 3 | `20261207090200_storage_buckets.sql` | Private Storage buckets and owner-scoped avatar policies. |

Applied migrations are immutable. Every correction is a new, timestamped migration.

The local seed is `supabase/seed.sql`. It is applied by `supabase db reset` after migrations.

---

## 2. Entity map

```text
schools
  ├─ academic_years
  ├─ campuses
  │    └─ classes
  │         └─ sections (class + academic year)
  ├─ subjects
  ├─ students ── student_guardians ── guardians
  ├─ teachers
  └─ user_roles ── roles
                     ▲
users ── user_profiles ┘
```

Identity is split deliberately:

- `auth.users` is owned by Supabase Auth.
- `public.users` mirrors the identity row for application joins.
- `public.user_profiles` holds display and personal profile data.
- `public.roles` is the role catalogue.
- `public.user_roles` links a user to a role, optionally scoped to a school.

A user can hold different roles in different schools. A platform administrator has a role row with `school_id is null`.

---

## 3. Tables

### Tenancy root

**`schools`** — one row per tenant.

Key columns: `id`, `name`, `slug` (unique, URL-safe), `short_name`, contact fields, `country`, `timezone`, `locale`, `logo_url`, timestamps.

Every school-owned table references this table.

### Identity and roles

**`users`** — application identity mirror.

- `id` references `auth.users(id)` with `on delete cascade`.
- `email` is required and indexed case-insensitively.
- `is_active`, `last_seen_at`, timestamps.

**`user_profiles`** — profile data, one row per user.

- `user_id` is the primary key and references `users(id)`.
- Name fields, date of birth, gender, avatar, bio, locale, timezone, JSONB metadata.

**`roles`** — role catalogue seeded with eight system roles:

`platform_admin`, `school_admin`, `principal`, `teacher`, `student`, `parent`, `counsellor`, `accountant`.

**`user_roles`** — membership and role assignment.

- `user_id` and `role_id` are required.
- `school_id` is nullable for platform-level roles.
- Unique per `(user_id, role_id, school_id)` for school roles.
- Unique per `(user_id, role_id)` for platform roles (`school_id is null`).
- Indexed by user, school, and role.

### School structure

**`academic_years`**

- `school_id`, `name`, `start_date`, `end_date`, status enum, `is_current`.
- One current year per school enforced by a partial unique index.
- Date order enforced by a check constraint.

**`campuses`**

- `school_id`, `name`, `code`, address, contact fields, `is_primary`.
- Unique `(school_id, code)`.

**`classes`**

- `school_id`, optional `campus_id`, `name`, `level` (1–12), optional `code`.
- Unique `(school_id, level, name)` and `(school_id, code)`.
- Composite FK keeps the campus in the same school.

**`sections`**

- `school_id`, `class_id`, `academic_year_id`, `name`, optional `capacity` and `room`.
- Unique `(class_id, academic_year_id, name)`.
- Composite FKs keep class and academic year in the same school.

**`subjects`**

- `school_id`, `code`, `name`, optional `description`, `is_elective`.
- Unique `(school_id, code)` and `(school_id, name)`.

### People

**`students`**

- `school_id`, optional `user_id`, `admission_number`, `admission_date`, `date_of_birth`, `gender`, optional `class_id` and `section_id`, status enum, medical/address/emergency fields, `deleted_at`.
- Unique `(school_id, admission_number)`.
- One student row per user per school.
- Section requires a class.
- Composite FKs keep class and section in the same school and class.
- Soft delete via `deleted_at`; the status index excludes deleted rows.

**`teachers`**

- `school_id`, optional `user_id`, `employee_number`, `joined_on`, qualification, specialization, status enum.
- Unique `(school_id, employee_number)`.

**`guardians`**

- `school_id`, optional `user_id`, name, email, phone, occupation, address.
- Case-insensitive email index.

**`student_guardians`**

- `school_id`, `student_id`, `guardian_id`, relationship enum, `is_primary`, `is_emergency_contact`.
- Unique `(student_id, guardian_id)`.
- At most one primary guardian per student, enforced by a partial unique index.
- Composite FKs keep student and guardian in the same school.

### Enums

| Enum | Values |
| --- | --- |
| `academic_year_status` | `planned`, `active`, `completed`, `archived` |
| `student_status` | `active`, `graduated`, `transferred`, `withdrawn`, `suspended` |
| `teacher_status` | `active`, `on_leave`, `inactive` |
| `guardian_relationship` | `mother`, `father`, `guardian`, `grandparent`, `sibling`, `other` |
| `gender` | `male`, `female`, `non_binary`, `other`, `prefer_not_to_say` |

---

## 4. Tenancy model

Three mechanisms work together:

1. **`school_id` on every school-owned row.**
2. **Composite foreign keys** such as `(school_id, class_id) → classes(school_id, id)`.
   This prevents a row in School A from referencing a class, section, campus, or guardian in School B, even if an application bug supplies the wrong UUID.
3. **RLS policies** that derive the caller's schools from `auth.uid()` and `public.user_roles`.

The client never supplies a trusted `school_id`. Server code resolves it from membership; RLS enforces it again.

---

## 5. Auth sync trigger

`public.handle_new_user()` runs after an insert on `auth.users`:

- inserts `public.users` with the new id and email,
- inserts `public.user_profiles` with name and avatar metadata from `raw_user_meta_data`,
- uses `on conflict do nothing` so the trigger is safe to re-run.

A missing email is stored as `<uuid>@placeholder.invalid` so the `not null` constraint holds without inventing a real address.

The trigger function is `security definer` with a pinned `search_path`, and execute is revoked from `public`.

---

## 6. RLS helper functions

All helpers are `security definer`, `stable`, and pin `search_path = public, pg_temp`. Execute is granted only to `authenticated`.

| Function | Returns true when |
| --- | --- |
| `current_user_is_platform_admin()` | The caller has `platform_admin` with `school_id is null`. |
| `current_user_school_ids()` | The set of schools where the caller has any role. |
| `is_school_member(school_id)` | The caller has any role in that school. |
| `has_school_role(school_id, keys[])` | The caller has one of the named roles in that school. |
| `can_manage_school(school_id)` | Platform admin, or `school_admin` / `principal` in that school. |
| `is_guardian_of_student(student_id)` | The caller's user id is linked to the student's guardian record. |
| `can_view_student(student_id)` | Self, platform admin, school admin/principal/teacher/counsellor, or guardian. |
| `can_view_user(user_id)` | Self, platform admin, or shares a school with the target user. |
| `can_manage_user(user_id)` | Platform admin, or can manage a school where the target holds a role. |

Because these functions are security definer and owned by the migration role, they can read `user_roles`, `students`, and `student_guardians` without recursive RLS evaluation.

---

## 7. Policy matrix

`anon` has no table access. `authenticated` receives table grants, then RLS filters every row.

### Schools and identity

| Table | Select | Insert | Update | Delete |
| --- | --- | --- | --- | --- |
| `schools` | Member or platform admin | Platform admin | `can_manage_school` | Platform admin |
| `users` | `can_view_user` | Platform admin | Self or `can_manage_user` | Platform admin |
| `user_profiles` | `can_view_user` | Self or platform admin | Self or `can_manage_user` | Platform admin |
| `roles` | Any authenticated user | Platform admin | Platform admin | Platform admin |
| `user_roles` | Self, platform admin, or school manager | Platform admin or `school_admin` | Platform admin or `school_admin` | Platform admin or `school_admin` |

### School structure

| Table | Select | Insert / Update / Delete |
| --- | --- | --- |
| `academic_years` | School member or platform admin | `can_manage_school` |
| `campuses` | School member or platform admin | `can_manage_school` |
| `classes` | School member or platform admin | `can_manage_school` |
| `sections` | School member or platform admin | `can_manage_school` |
| `subjects` | School member or platform admin | `can_manage_school` |

### People

| Table | Select | Insert / Update / Delete |
| --- | --- | --- |
| `students` | `can_view_student` | `can_manage_school` |
| `teachers` | School member or platform admin | `can_manage_school` |
| `guardians` | Self or `can_manage_school` | `can_manage_school` |
| `student_guardians` | `can_view_student(student_id)` | `can_manage_school` |

### Deliberate boundaries

- Teachers can read student records they are permitted to view, but cannot create, edit, or delete them.
- Guardians can read their own child's student record and guardian links, but not other families.
- Only `school_admin` (not `principal`) can assign or remove school roles in the current policy set. This is intentionally conservative and can be widened in a later migration with an explicit decision.
- `guardians` is not readable by teachers yet. Contact-directory access should be a deliberate, audited policy rather than an implicit side effect of being a school member.
- Student documents and learning resources have **no object policies** yet. They are closed by default.

---

## 8. Storage

Buckets created by `20261207090200_storage_buckets.sql`:

| Bucket | Public | Size limit | Policies |
| --- | --- | --- | --- |
| `avatars` | No | 5 MB | Owner folder select/insert/update/delete |
| `school-assets` | No | 10 MB | None yet |
| `student-documents` | No | 25 MB | None yet |
| `learning-resources` | No | 25 MB | None yet |

Avatar paths must start with the user's id:

```text
avatars/<auth-user-id>/<filename>
```

Policies use `(storage.foldername(name))[1] = auth.uid()::text`.

Do not make a bucket public to bypass a missing policy. Add a reviewed policy instead.

---

## 9. Local setup

### Hosted project

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Apply the seed separately if desired:

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
```

### Local stack

```bash
npx supabase init
npx supabase start
npx supabase db reset
```

`db reset` applies migrations in timestamp order, then runs `supabase/seed.sql`.

### Bootstrap the first administrator

The seed does not create auth users. After creating a user in Supabase Auth:

```sql
-- 1. Confirm the trigger created the identity rows.
select id, email from public.users where id = '<auth-user-uuid>';
select user_id, first_name, last_name from public.user_profiles where user_id = '<auth-user-uuid>';

-- 2. Grant school membership.
insert into public.user_roles (user_id, role_id, school_id)
select '<auth-user-uuid>', r.id, s.id
from public.roles r
cross join public.schools s
where r.key = 'school_admin'
  and s.slug = 'northfield';
```

For a platform administrator, use `school_id = null`:

```sql
insert into public.user_roles (user_id, role_id, school_id)
select '<auth-user-uuid>', r.id, null
from public.roles r
where r.key = 'platform_admin';
```

---

## 10. Verification checklist

Run these checks against a real Supabase database before calling RLS done. They are **not yet executed** in this repository.

### Structure

- [ ] `supabase db reset` completes without errors.
- [ ] Every table has RLS enabled: `select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r';`
- [ ] `anon` cannot select from any public table.
- [ ] Composite FKs reject cross-school references.
- [ ] One current academic year per school is enforced.
- [ ] One primary guardian per student is enforced.

### Tenant isolation

Create two schools, A and B, with one administrator and one teacher each.

- [ ] Administrator A sees only School A rows.
- [ ] Administrator A cannot update or delete School B rows.
- [ ] Teacher A sees students in School A but cannot insert, update, or delete them.
- [ ] Teacher A cannot see School B students.
- [ ] A guardian sees only their own child and linked guardian rows.
- [ ] A student sees only their own record.
- [ ] A platform administrator can read across schools.
- [ ] A user cannot grant themselves a role.

### Auth trigger

- [ ] Creating an auth user creates `public.users` and `public.user_profiles`.
- [ ] A user with no `user_roles` row sees no school data.
- [ ] Deleting an auth user cascades the application identity rows.

### Storage

- [ ] A user can upload to `avatars/<their-id>/...`.
- [ ] A user cannot read or write another user's avatar folder.
- [ ] `student-documents` and `learning-resources` deny access until policies are added.

---

## 11. Type generation

The committed `src/types/database.ts` is hand-maintained so the app type-checks before a project exists. Once the schema is applied:

```bash
npx supabase gen types typescript --linked > src/types/database.ts
```

Regenerate after every migration that changes a table, column, enum, or function used by the app. Review the diff; generated types are the source of truth.

---

## 12. Seed data

`supabase/seed.sql` creates:

- Northfield International School (`northfield`),
- academic year `2026–27`,
- Riverside Campus,
- Classes 1–12 with sections A, B, C,
- eight subjects,
- one teacher,
- three students,
- three guardians and their student links.

All inserts use fixed UUIDs and `on conflict do nothing`, so the seed is safe to re-run. It intentionally does not touch `auth.users`.

---

## 13. Planned migrations

The Day 1 schema is the foundation, not the whole product. Expected next migrations:

1. Attendance sessions and records.
2. Timetable periods, rooms, and teacher assignments.
3. Assessments, marks, grade scales, and report cards.
4. Assignments, submissions, and feedback.
5. Learning plans, goals, and resources.
6. Career profiles, interests, and guidance notes.
7. Wellbeing check-ins with strict access controls.
8. Safeguarding concerns and audit trails.
9. Notifications, preferences, and delivery log.
10. Fees, invoices, and payments.
11. Audit log and soft-delete conventions across domains.

Each migration must include indexes, RLS policies, and a verification note.
