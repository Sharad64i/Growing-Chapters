-- Next Chapter — Row Level Security
--
-- Tenant resolution always starts from auth.uid() and public.user_roles.
-- The client never supplies a trusted school_id. School-scoped writes are
-- limited to school administrators and principals; platform administrators
-- can operate across schools.
--
-- These policies must be exercised against a real Supabase database before
-- production. See docs/DATABASE.md for the verification checklist.

-- ---------------------------------------------------------------------------
-- Security-definer helpers
-- ---------------------------------------------------------------------------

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
    and ur.school_id is not null;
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
      and r.key = any(role_keys)
  );
$$;

create or replace function public.can_manage_school(target_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.current_user_is_platform_admin()
    or public.has_school_role(
      target_school_id,
      array['school_admin', 'principal']::text[]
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
    join public.guardians g on g.id = sg.guardian_id
    where sg.student_id = target_student_id
      and g.user_id = auth.uid()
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
        s.user_id = auth.uid()
        or public.current_user_is_platform_admin()
        or public.has_school_role(
          s.school_id,
          array['school_admin', 'principal', 'teacher', 'counsellor']::text[]
        )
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
    );
$$;

create or replace function public.can_manage_user(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.current_user_is_platform_admin()
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = target_user_id
        and ur.school_id is not null
        and public.can_manage_school(ur.school_id)
    );
$$;

revoke all on function public.current_user_is_platform_admin() from public;
revoke all on function public.current_user_school_ids() from public;
revoke all on function public.is_school_member(uuid) from public;
revoke all on function public.has_school_role(uuid, text[]) from public;
revoke all on function public.can_manage_school(uuid) from public;
revoke all on function public.is_guardian_of_student(uuid) from public;
revoke all on function public.can_view_student(uuid) from public;
revoke all on function public.can_view_user(uuid) from public;
revoke all on function public.can_manage_user(uuid) from public;

grant execute on function public.current_user_is_platform_admin() to authenticated;
grant execute on function public.current_user_school_ids() to authenticated;
grant execute on function public.is_school_member(uuid) to authenticated;
grant execute on function public.has_school_role(uuid, text[]) to authenticated;
grant execute on function public.can_manage_school(uuid) to authenticated;
grant execute on function public.is_guardian_of_student(uuid) to authenticated;
grant execute on function public.can_view_student(uuid) to authenticated;
grant execute on function public.can_view_user(uuid) to authenticated;
grant execute on function public.can_manage_user(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS
-- ---------------------------------------------------------------------------

alter table public.schools enable row level security;
alter table public.users enable row level security;
alter table public.user_profiles enable row level security;
alter table public.roles enable row level security;
alter table public.user_roles enable row level security;
alter table public.academic_years enable row level security;
alter table public.campuses enable row level security;
alter table public.classes enable row level security;
alter table public.sections enable row level security;
alter table public.subjects enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.guardians enable row level security;
alter table public.student_guardians enable row level security;

revoke all on all tables in schema public from anon;
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- Schools
-- ---------------------------------------------------------------------------

create policy "schools_select_members"
  on public.schools for select to authenticated
  using (public.is_school_member(id) or public.current_user_is_platform_admin());

create policy "schools_insert_platform_admin"
  on public.schools for insert to authenticated
  with check (public.current_user_is_platform_admin());

create policy "schools_update_managers"
  on public.schools for update to authenticated
  using (public.can_manage_school(id))
  with check (public.can_manage_school(id));

create policy "schools_delete_platform_admin"
  on public.schools for delete to authenticated
  using (public.current_user_is_platform_admin());

-- ---------------------------------------------------------------------------
-- Identity
-- ---------------------------------------------------------------------------

create policy "users_select_visible"
  on public.users for select to authenticated
  using (public.can_view_user(id));

create policy "users_insert_platform_admin"
  on public.users for insert to authenticated
  with check (public.current_user_is_platform_admin());

create policy "users_update_self_or_manager"
  on public.users for update to authenticated
  using (id = auth.uid() or public.can_manage_user(id))
  with check (id = auth.uid() or public.can_manage_user(id));

create policy "users_delete_platform_admin"
  on public.users for delete to authenticated
  using (public.current_user_is_platform_admin());

create policy "user_profiles_select_visible"
  on public.user_profiles for select to authenticated
  using (public.can_view_user(user_id));

create policy "user_profiles_insert_self"
  on public.user_profiles for insert to authenticated
  with check (user_id = auth.uid() or public.current_user_is_platform_admin());

create policy "user_profiles_update_self_or_manager"
  on public.user_profiles for update to authenticated
  using (user_id = auth.uid() or public.can_manage_user(user_id))
  with check (user_id = auth.uid() or public.can_manage_user(user_id));

create policy "user_profiles_delete_platform_admin"
  on public.user_profiles for delete to authenticated
  using (public.current_user_is_platform_admin());

-- ---------------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------------

create policy "roles_select_authenticated"
  on public.roles for select to authenticated
  using (true);

create policy "roles_insert_platform_admin"
  on public.roles for insert to authenticated
  with check (public.current_user_is_platform_admin());

create policy "roles_update_platform_admin"
  on public.roles for update to authenticated
  using (public.current_user_is_platform_admin())
  with check (public.current_user_is_platform_admin());

create policy "roles_delete_platform_admin"
  on public.roles for delete to authenticated
  using (public.current_user_is_platform_admin());

create policy "user_roles_select_self_or_manager"
  on public.user_roles for select to authenticated
  using (
    user_id = auth.uid()
    or public.current_user_is_platform_admin()
    or (school_id is not null and public.can_manage_school(school_id))
  );

create policy "user_roles_insert_school_admin"
  on public.user_roles for insert to authenticated
  with check (
    public.current_user_is_platform_admin()
    or (
      school_id is not null
      and public.has_school_role(school_id, array['school_admin']::text[])
    )
  );

create policy "user_roles_update_school_admin"
  on public.user_roles for update to authenticated
  using (
    public.current_user_is_platform_admin()
    or (
      school_id is not null
      and public.has_school_role(school_id, array['school_admin']::text[])
    )
  )
  with check (
    public.current_user_is_platform_admin()
    or (
      school_id is not null
      and public.has_school_role(school_id, array['school_admin']::text[])
    )
  );

create policy "user_roles_delete_school_admin"
  on public.user_roles for delete to authenticated
  using (
    public.current_user_is_platform_admin()
    or (
      school_id is not null
      and public.has_school_role(school_id, array['school_admin']::text[])
    )
  );

-- ---------------------------------------------------------------------------
-- School structure
-- ---------------------------------------------------------------------------

create policy "academic_years_select_members"
  on public.academic_years for select to authenticated
  using (public.is_school_member(school_id) or public.current_user_is_platform_admin());

create policy "academic_years_insert_managers"
  on public.academic_years for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "academic_years_update_managers"
  on public.academic_years for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "academic_years_delete_managers"
  on public.academic_years for delete to authenticated
  using (public.can_manage_school(school_id));

create policy "campuses_select_members"
  on public.campuses for select to authenticated
  using (public.is_school_member(school_id) or public.current_user_is_platform_admin());

create policy "campuses_insert_managers"
  on public.campuses for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "campuses_update_managers"
  on public.campuses for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "campuses_delete_managers"
  on public.campuses for delete to authenticated
  using (public.can_manage_school(school_id));

create policy "classes_select_members"
  on public.classes for select to authenticated
  using (public.is_school_member(school_id) or public.current_user_is_platform_admin());

create policy "classes_insert_managers"
  on public.classes for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "classes_update_managers"
  on public.classes for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "classes_delete_managers"
  on public.classes for delete to authenticated
  using (public.can_manage_school(school_id));

create policy "sections_select_members"
  on public.sections for select to authenticated
  using (public.is_school_member(school_id) or public.current_user_is_platform_admin());

create policy "sections_insert_managers"
  on public.sections for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "sections_update_managers"
  on public.sections for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "sections_delete_managers"
  on public.sections for delete to authenticated
  using (public.can_manage_school(school_id));

create policy "subjects_select_members"
  on public.subjects for select to authenticated
  using (public.is_school_member(school_id) or public.current_user_is_platform_admin());

create policy "subjects_insert_managers"
  on public.subjects for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "subjects_update_managers"
  on public.subjects for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "subjects_delete_managers"
  on public.subjects for delete to authenticated
  using (public.can_manage_school(school_id));

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create policy "students_select_visible"
  on public.students for select to authenticated
  using (public.can_view_student(id));

create policy "students_insert_managers"
  on public.students for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "students_update_managers"
  on public.students for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "students_delete_managers"
  on public.students for delete to authenticated
  using (public.can_manage_school(school_id));

create policy "teachers_select_members"
  on public.teachers for select to authenticated
  using (public.is_school_member(school_id) or public.current_user_is_platform_admin());

create policy "teachers_insert_managers"
  on public.teachers for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "teachers_update_managers"
  on public.teachers for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "teachers_delete_managers"
  on public.teachers for delete to authenticated
  using (public.can_manage_school(school_id));

create policy "guardians_select_self_or_manager"
  on public.guardians for select to authenticated
  using (
    user_id = auth.uid()
    or public.can_manage_school(school_id)
  );

create policy "guardians_insert_managers"
  on public.guardians for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "guardians_update_managers"
  on public.guardians for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "guardians_delete_managers"
  on public.guardians for delete to authenticated
  using (public.can_manage_school(school_id));

create policy "student_guardians_select_visible"
  on public.student_guardians for select to authenticated
  using (public.can_view_student(student_id));

create policy "student_guardians_insert_managers"
  on public.student_guardians for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "student_guardians_update_managers"
  on public.student_guardians for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "student_guardians_delete_managers"
  on public.student_guardians for delete to authenticated
  using (public.can_manage_school(school_id));
