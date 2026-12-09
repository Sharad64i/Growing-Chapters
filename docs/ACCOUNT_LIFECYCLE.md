# Account Lifecycle

This document describes the current account provisioning, linking, and access model.

## Authentication
- Single authentication system: Supabase Auth.
- No public Super Admin registration.
- Portal access is granted only through server-side/admin-managed flows.

## Roles and profiles
- Auth identity: Supabase user (`auth.users` / app `users`).
- School membership/role: `user_roles` (school-scoped; can be disabled with `disabled_at`).
- Profiles:
  - Teacher: `teachers` (`user_id` link)
  - Student: `students` (`user_id` link)
  - Parent/guardian: `guardians` (`user_id` link)
  - School admin: role assignment in `user_roles` (platform/school admin roles)

## Provisioning flows
- **Platform/Super Admin**: provisioned server-side (e.g. `scripts/create-demo-users.mjs` for local/dev; production should use a secure server-side admin process).
- **School Admin**: invited by a platform admin via `inviteSchoolAdminAction` (server-side). The platform admin selects the target school explicitly; the action assigns `school_admin` for that school and records the invitation.
- **Teacher**: admin creates teacher profile, then invites teacher. Invite creates Supabase auth invite, assigns `teacher` role, links `teachers.user_id`, records invitation.
- **Student**: admin creates student profile (no login required). Admin may invite student; invite creates Supabase auth invite, assigns `student` role, links `students.user_id`, records invitation.
- **Parent/Guardian**: admin creates guardian profile, links guardian to student(s), then invites guardian. Invite assigns `parent` role, links `guardians.user_id`, records invitation.

## Invitation tracking
- `account_invitations` stores invitation records (profile type/id, email, role, status, invited_by, last_sent_at, accepted/revoked timestamps).
- Admin can resend or revoke pending invitations from Administration > User management.
- Supabase handles invite/reset token delivery and token security; app records lifecycle status.
- Basic reconciliation: when the invited auth user has confirmed or signed in, the admin invitation view marks the record accepted (`accepted_at`). A production-grade webhook/reconciliation job is still a follow-up.

## Account linking rules
- Linking is performed by authorized server actions only.
- Teacher/student/guardian invites refuse records that already have a linked `user_id`.
- Admin selects the specific profile record to invite (no automatic linking by email match alone).
- Roles are school-scoped; disabled roles are ignored by session resolution and by RLS helpers (migration `20261208150000_rls_disabled_roles.sql`).

## Deactivation / reactivation
- Admin can disable/reactivate school role access (`user_roles.disabled_at`).
- Inactive/suspended student or inactive teacher records are blocked by server guards and assignment/status-aware RLS helpers.
- Disabled role assignments no longer satisfy RLS membership/role checks, so a still-valid session cannot read that school's data through the API.
- The app applies a global Supabase Auth ban only when the user has no active school roles left; users with other active school roles keep their account but lose the disabled school's access.
- Deactivation revokes access without deleting academic records.

## Relationship management
- Students can have multiple guardians; guardians can be linked to multiple students (`student_guardians`).
- Teachers can have multiple class/section/subject assignments.
- Student class placement is stored on student/enrollment records; historical records are preserved.

## Security
- Server-side permission checks and school-context scoping on mutations/reads.
- RLS enabled on account lifecycle tables.
- No service-role keys exposed to browser.
- No public Super Admin registration.

## 7) Password reset
- Sign-in includes a forgot-password flow.
- Reset requests use Supabase `resetPasswordForEmail` and redirect through `/auth/callback` to `/reset-password`.
- Authenticated recovery sessions can set a new password from `/reset-password`.
