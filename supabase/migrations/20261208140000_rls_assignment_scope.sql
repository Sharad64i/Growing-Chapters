-- Goal 6 gap fix: tighten teacher/student visibility RLS.
-- App-layer scoping already exists; this makes direct DB/API access match intent.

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
    join public.teacher_class_assignments tca
      on tca.school_id = s.school_id
     and tca.teacher_id = t.id
     and tca.class_id = s.class_id
     and (tca.section_id is null or tca.section_id = s.section_id)
    where s.id = target_student_id
      and s.deleted_at is null
  );
$$;

revoke all on function public.is_teacher_assigned_to_student(uuid) from public;
grant execute on function public.is_teacher_assigned_to_student(uuid) to authenticated;

-- Narrow student visibility: teachers/counsellors no longer get blanket school-wide access.
-- Teachers must be assigned to the student's class/section. Counsellors remain school-role scoped.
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
          array['school_admin', 'principal', 'counsellor']::text[]
        )
        or public.is_teacher_assigned_to_student(s.id)
        or public.is_guardian_of_student(s.id)
      )
  );
$$;

-- Teacher assignment rows should not be readable by every school member.
drop policy if exists "teacher_subject_assignments_select_visible" on public.teacher_subject_assignments;
create policy "teacher_subject_assignments_select_visible"
  on public.teacher_subject_assignments for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_user_is_platform_admin()
    or exists (
      select 1
      from public.teachers t
      where t.id = teacher_subject_assignments.teacher_id
        and t.school_id = teacher_subject_assignments.school_id
        and t.user_id = auth.uid()
    )
  );

drop policy if exists "teacher_class_assignments_select_visible" on public.teacher_class_assignments;
create policy "teacher_class_assignments_select_visible"
  on public.teacher_class_assignments for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_user_is_platform_admin()
    or exists (
      select 1
      from public.teachers t
      where t.id = teacher_class_assignments.teacher_id
        and t.school_id = teacher_class_assignments.school_id
        and t.user_id = auth.uid()
    )
  );

-- Tighten student-linked operational tables: teachers must be assigned to the student.
-- Managers/counsellors keep prior school-role access where appropriate.
drop policy if exists "student_attendance_manage_staff" on public.student_attendance;
create policy "student_attendance_manage_staff"
  on public.student_attendance for all to authenticated
  using (
    public.can_manage_school(school_id)
    or public.is_teacher_assigned_to_student(student_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.is_teacher_assigned_to_student(student_id)
  );

drop policy if exists "student_results_manage_staff" on public.student_results;
create policy "student_results_manage_staff"
  on public.student_results for all to authenticated
  using (
    public.can_manage_school(school_id)
    or public.is_teacher_assigned_to_student(student_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.is_teacher_assigned_to_student(student_id)
  );

drop policy if exists "student_feedback_manage_staff" on public.student_feedback;
create policy "student_feedback_manage_staff"
  on public.student_feedback for all to authenticated
  using (
    public.can_manage_school(school_id)
    or public.has_school_role(school_id, array['counsellor']::text[])
    or public.is_teacher_assigned_to_student(student_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.has_school_role(school_id, array['counsellor']::text[])
    or public.is_teacher_assigned_to_student(student_id)
  );

-- student_assignments: keep visibility via can_view_student for linked students/class rows,
-- but restrict management to managers or teachers assigned to the target class/student.
drop policy if exists "student_assignments_manage_staff" on public.student_assignments;
create policy "student_assignments_manage_staff"
  on public.student_assignments for all to authenticated
  using (
    public.can_manage_school(school_id)
    or (student_id is not null and public.is_teacher_assigned_to_student(student_id))
    or (
      student_id is null and class_id is not null and exists (
        select 1
        from public.teachers t
        join public.teacher_class_assignments tca
          on tca.teacher_id = t.id
         and tca.school_id = t.school_id
         and tca.class_id = student_assignments.class_id
        where t.user_id = auth.uid()
          and t.school_id = student_assignments.school_id
      )
    )
  )
  with check (
    public.can_manage_school(school_id)
    or (student_id is not null and public.is_teacher_assigned_to_student(student_id))
    or (
      student_id is null and class_id is not null and exists (
        select 1
        from public.teachers t
        join public.teacher_class_assignments tca
          on tca.teacher_id = t.id
         and tca.school_id = t.school_id
         and tca.class_id = student_assignments.class_id
        where t.user_id = auth.uid()
          and t.school_id = student_assignments.school_id
      )
    )
  );

-- Also tighten teacher-wide read policies on student-linked tables.
drop policy if exists "student_assignments_select_visible" on public.student_assignments;
create policy "student_assignments_select_visible"
  on public.student_assignments for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.has_school_role(school_id, array['counsellor','school_admin','principal']::text[])
    or (student_id is not null and public.can_view_student(student_id))
    or (
      student_id is null and class_id is not null and exists (
        select 1
        from public.teachers t
        join public.teacher_class_assignments tca
          on tca.teacher_id = t.id
         and tca.school_id = t.school_id
         and tca.class_id = student_assignments.class_id
        where t.user_id = auth.uid()
          and t.school_id = student_assignments.school_id
      )
    )
  );

drop policy if exists "student_feedback_select_visible" on public.student_feedback;
create policy "student_feedback_select_visible"
  on public.student_feedback for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.has_school_role(school_id, array['counsellor','school_admin','principal']::text[])
    or (public.is_teacher_assigned_to_student(student_id))
    or (
      visible_to_parent = true
      and (
        public.is_guardian_of_student(student_id)
        or exists (
          select 1 from public.students s
          where s.id = student_feedback.student_id
            and s.user_id = auth.uid()
        )
      )
    )
  );
