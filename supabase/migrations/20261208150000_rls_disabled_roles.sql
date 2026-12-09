-- Goal 6 / account lifecycle: disabled role assignments must not grant database access.
-- App guards already ignore disabled roles; these helpers now enforce the same rule in RLS.

create or replace function public.current_user_is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.key = 'platform_admin'
      and ur.school_id is null
      and ur.disabled_at is null
  );
$$;

create or replace function public.current_user_school_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select distinct ur.school_id
  from public.user_roles ur
  where ur.user_id = auth.uid()
    and ur.school_id is not null
    and ur.disabled_at is null;
$$;

create or replace function public.is_school_member(target_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.school_id = target_school_id
      and ur.disabled_at is null
  );
$$;

create or replace function public.has_school_role(
  target_school_id uuid,
  role_keys text[]
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and ur.school_id = target_school_id
      and ur.disabled_at is null
      and r.key = any(role_keys)
  );
$$;

create or replace function public.is_guardian_of_student(target_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.student_guardians sg
    join public.guardians g
      on g.id = sg.guardian_id
     and g.school_id = sg.school_id
    join public.user_roles ur
      on ur.user_id = g.user_id
     and ur.school_id = g.school_id
     and ur.disabled_at is null
    join public.roles r
      on r.id = ur.role_id
     and r.key = 'parent'
    where sg.student_id = target_student_id
      and g.user_id = auth.uid()
  );
$$;

create or replace function public.is_teacher_assigned_to_student(target_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.students s
    join public.teachers t
      on t.school_id = s.school_id
     and t.user_id = auth.uid()
     and t.status <> 'inactive'
    join public.user_roles ur
      on ur.user_id = t.user_id
     and ur.school_id = t.school_id
     and ur.disabled_at is null
    join public.roles r
      on r.id = ur.role_id
     and r.key = 'teacher'
    join public.teacher_class_assignments tca
      on tca.school_id = s.school_id
     and tca.teacher_id = t.id
     and tca.class_id = s.class_id
     and (tca.section_id is null or tca.section_id = s.section_id)
    where s.id = target_student_id
      and s.deleted_at is null
  );
$$;

create or replace function public.can_view_student(target_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.students s
    where s.id = target_student_id
      and (
        (
          s.user_id = auth.uid()
          and exists (
            select 1
            from public.user_roles ur
            join public.roles r on r.id = ur.role_id
            where ur.user_id = auth.uid()
              and ur.school_id = s.school_id
              and ur.disabled_at is null
              and r.key = 'student'
          )
        )
        or public.current_user_is_platform_admin()
        or public.has_school_role(
          s.school_id,
          array['school_admin', 'principal', 'counsellor']::text[]
        )
        or public.is_teacher_assigned_to_student(s.id)
        or public.is_guardian_of_student(s.id)
      )
  );
$$;

create or replace function public.can_view_user(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select target_user_id = auth.uid()
    or public.current_user_is_platform_admin()
    or exists (
      select 1
      from public.user_roles mine
      join public.user_roles theirs
        on theirs.school_id = mine.school_id
      where mine.user_id = auth.uid()
        and theirs.user_id = target_user_id
        and mine.school_id is not null
        and mine.disabled_at is null
    );
$$;

-- Teacher assignment policies embed a direct user_roles lookup, so recreate them
-- with the same disabled-role requirement instead of relying on the helpers.
drop policy if exists "teacher_subject_assignments_select_visible" on public.teacher_subject_assignments;
create policy "teacher_subject_assignments_select_visible"
  on public.teacher_subject_assignments for select to authenticated
  using (
    public.is_school_member(school_id)
    or exists (
      select 1
      from public.teachers t
      join public.user_roles ur
        on ur.user_id = t.user_id
       and ur.school_id = teacher_subject_assignments.school_id
       and ur.disabled_at is null
      join public.roles r
        on r.id = ur.role_id
       and r.key = 'teacher'
      where t.id = teacher_subject_assignments.teacher_id
        and ur.user_id = auth.uid()
    )
  );

drop policy if exists "teacher_class_assignments_select_visible" on public.teacher_class_assignments;
create policy "teacher_class_assignments_select_visible"
  on public.teacher_class_assignments for select to authenticated
  using (
    public.is_school_member(school_id)
    or exists (
      select 1
      from public.teachers t
      join public.user_roles ur
        on ur.user_id = t.user_id
       and ur.school_id = teacher_class_assignments.school_id
       and ur.disabled_at is null
      join public.roles r
        on r.id = ur.role_id
       and r.key = 'teacher'
      where t.id = teacher_class_assignments.teacher_id
        and ur.user_id = auth.uid()
    )
  );

revoke all on function public.current_user_is_platform_admin() from public;
revoke all on function public.current_user_school_ids() from public;
revoke all on function public.is_school_member(uuid) from public;
revoke all on function public.has_school_role(uuid, text[]) from public;
revoke all on function public.is_guardian_of_student(uuid) from public;
revoke all on function public.is_teacher_assigned_to_student(uuid) from public;
revoke all on function public.can_view_student(uuid) from public;
revoke all on function public.can_view_user(uuid) from public;

grant execute on function public.current_user_is_platform_admin() to authenticated;
grant execute on function public.current_user_school_ids() to authenticated;
grant execute on function public.is_school_member(uuid) to authenticated;
grant execute on function public.has_school_role(uuid, text[]) to authenticated;
grant execute on function public.is_guardian_of_student(uuid) to authenticated;
grant execute on function public.is_teacher_assigned_to_student(uuid) to authenticated;
grant execute on function public.can_view_student(uuid) to authenticated;
grant execute on function public.can_view_user(uuid) to authenticated;
