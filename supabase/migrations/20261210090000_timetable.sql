-- Goal 7 (part 2): timetable management.
--
-- One row per timetable period. A row represents a single lesson slot for one
-- class/section/subject/teacher on one day of the week. Periods are half-open
-- intervals [start_time, end_time) so consecutive periods never conflict.
-- Conflict prevention is validated transactionally in the server actions; the
-- database keeps period-level uniqueness as a backstop.

create table public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  academic_year_id uuid not null,
  class_id uuid not null,
  section_id uuid not null,
  subject_id uuid not null,
  teacher_id uuid not null,
  day_of_week smallint not null,
  period_number integer not null,
  start_time time not null,
  end_time time not null,
  room text,
  created_by uuid references public.users (id) on delete set null,
  updated_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint timetable_entries_year_school_fk
    foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete restrict,
  constraint timetable_entries_class_school_fk
    foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete restrict,
  constraint timetable_entries_section_school_class_fk
    foreign key (school_id, class_id, section_id)
    references public.sections (school_id, class_id, id) on delete restrict,
  constraint timetable_entries_subject_school_fk
    foreign key (school_id, subject_id)
    references public.subjects (school_id, id) on delete restrict,
  constraint timetable_entries_teacher_school_fk
    foreign key (school_id, teacher_id)
    references public.teachers (school_id, id) on delete restrict,
  constraint timetable_entries_day_of_week_check check (
    day_of_week between 1 and 7
  ),
  constraint timetable_entries_period_positive_check check (
    period_number > 0
  ),
  constraint timetable_entries_end_after_start_check check (
    end_time > start_time
  ),
  constraint timetable_entries_unique
    unique (school_id, academic_year_id, class_id, section_id, day_of_week, period_number)
);

create index timetable_entries_school_year_class_idx
  on public.timetable_entries (school_id, academic_year_id, class_id, section_id);
create index timetable_entries_school_teacher_day_idx
  on public.timetable_entries (school_id, teacher_id, day_of_week, period_number);
create index timetable_entries_school_year_day_idx
  on public.timetable_entries (school_id, academic_year_id, day_of_week);

create trigger timetable_entries_set_updated_at
  before update on public.timetable_entries
  for each row execute function public.set_updated_at();

-- Teacher timetable access resolves through the teacher-class assignment
-- (teacher, class/section, subject, academic year). Class teachers and subject
-- teachers both resolve through this single relationship.
create or replace function public.teacher_has_timetable_assignment(
  target_school_id uuid,
  target_teacher_id uuid,
  target_class_id uuid,
  target_section_id uuid,
  target_subject_id uuid,
  target_academic_year_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.teacher_class_assignments tca
    join public.teachers t
      on t.school_id = tca.school_id
     and t.id = tca.teacher_id
     and t.school_id = target_school_id
    join public.user_roles ur
      on ur.user_id = t.user_id
     and ur.school_id = t.school_id
     and ur.disabled_at is null
    join public.roles r
      on r.id = ur.role_id
     and r.key = 'teacher'
    where tca.school_id = target_school_id
      and tca.teacher_id = target_teacher_id
      and tca.class_id = target_class_id
      and (tca.section_id is null or tca.section_id = target_section_id)
      and tca.academic_year_id = target_academic_year_id
      and (tca.is_class_teacher
           or (tca.subject_id is not null and tca.subject_id = target_subject_id))
      and t.user_id = auth.uid()
      and t.status <> 'inactive'
  );
$$;

revoke all on function public.teacher_has_timetable_assignment(uuid, uuid, uuid, uuid, uuid, uuid) from public;
grant execute on function public.teacher_has_timetable_assignment(uuid, uuid, uuid, uuid, uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.timetable_entries enable row level security;

revoke all on public.timetable_entries from anon;

grant select, insert, update, delete on public.timetable_entries to authenticated;

create policy "timetable_entries_select_visible"
  on public.timetable_entries for select to authenticated
  using (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.teacher_class_assignments tca
      where tca.school_id = timetable_entries.school_id
        and public.teacher_has_timetable_assignment(
          timetable_entries.school_id,
          tca.teacher_id,
          timetable_entries.class_id,
          timetable_entries.section_id,
          timetable_entries.subject_id,
          timetable_entries.academic_year_id
        )
    )
    or exists (
      select 1
      from public.student_enrollments se
      join public.students s
        on s.school_id = se.school_id
       and s.id = se.student_id
       and s.user_id = auth.uid()
      where se.school_id = timetable_entries.school_id
        and se.academic_year_id = timetable_entries.academic_year_id
        and se.class_id = timetable_entries.class_id
        and (se.section_id is null or se.section_id = timetable_entries.section_id)
        and se.status in ('enrolled', 'promoted', 'repeated')
    )
    or exists (
      select 1
      from public.student_guardians sg
      join public.guardians g
        on g.school_id = sg.school_id
       and g.id = sg.guardian_id
      join public.user_roles ur
        on ur.user_id = g.user_id
       and ur.school_id = g.school_id
       and ur.disabled_at is null
      join public.roles r
        on r.id = ur.role_id
       and r.key = 'parent'
      join public.students s
        on s.school_id = sg.school_id
       and s.id = sg.student_id
      join public.student_enrollments se
        on se.school_id = sg.school_id
       and se.student_id = sg.student_id
       and se.academic_year_id = timetable_entries.academic_year_id
       and se.class_id = timetable_entries.class_id
       and (se.section_id is null or se.section_id = timetable_entries.section_id)
      where sg.school_id = timetable_entries.school_id
        and g.user_id = auth.uid()
        and se.status in ('enrolled', 'promoted', 'repeated')
    )
  );

create policy "timetable_entries_insert_authorized"
  on public.timetable_entries for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.teacher_class_assignments tca
      where tca.school_id = new.school_id
        and public.teacher_has_timetable_assignment(
          new.school_id,
          tca.teacher_id,
          new.class_id,
          new.section_id,
          new.subject_id,
          new.academic_year_id
        )
    )
  );

create policy "timetable_entries_update_authorized"
  on public.timetable_entries for update to authenticated
  using (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.teacher_class_assignments tca
      where tca.school_id = timetable_entries.school_id
        and public.teacher_has_timetable_assignment(
          timetable_entries.school_id,
          tca.teacher_id,
          timetable_entries.class_id,
          timetable_entries.section_id,
          timetable_entries.subject_id,
          timetable_entries.academic_year_id
        )
    )
  )
  with check (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.teacher_class_assignments tca
      where tca.school_id = new.school_id
        and public.teacher_has_timetable_assignment(
          new.school_id,
          tca.teacher_id,
          new.class_id,
          new.section_id,
          new.subject_id,
          new.academic_year_id
        )
    )
  );

create policy "timetable_entries_delete_managers"
  on public.timetable_entries for delete to authenticated
  using (public.can_manage_school(school_id));
