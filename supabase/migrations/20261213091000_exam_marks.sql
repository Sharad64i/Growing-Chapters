-- Goal 8 (part 2): exam marks entry and published results.
--
-- One row per student per exam paper. Teachers and school managers enter
-- marks; students and guardians only see their own/linked-child marks once the
-- exam itself is published. Absent students keep a row with no marks so the
-- paper counts towards results and report cards.

alter table public.exam_schedules
  add constraint exam_schedules_school_id_unique unique (school_id, id);

create table public.exam_marks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_schedule_id uuid not null,
  student_id uuid not null,
  marks_obtained numeric(6,2),
  is_absent boolean not null default false,
  remarks text,
  recorded_by uuid references public.users (id) on delete set null,
  updated_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_marks_schedule_school_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_marks_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint exam_marks_marks_check check (
    marks_obtained is null
    or (marks_obtained >= 0 and marks_obtained <= 1000)
  ),
  constraint exam_marks_absent_check check (
    not is_absent or marks_obtained is null
  ),
  constraint exam_marks_entry_check check (
    is_absent or marks_obtained is not null
  ),
  constraint exam_marks_remarks_check check (
    remarks is null or char_length(btrim(remarks)) between 1 and 500
  ),
  constraint exam_marks_unique unique (
    school_id,
    exam_schedule_id,
    student_id
  )
);

create index exam_marks_school_schedule_idx
  on public.exam_marks (school_id, exam_schedule_id);
create index exam_marks_school_student_idx
  on public.exam_marks (school_id, student_id);

create trigger exam_marks_set_updated_at
  before update on public.exam_marks
  for each row execute function public.set_updated_at();

-- Cross-table validation: the mark must belong to the paper's exam, the
-- student must still sit in the paper's class/section, and the mark cannot
-- exceed the paper maximum. Application code repeats these checks for good
-- error messages; the trigger is the backstop for direct SQL.
create or replace function public.validate_exam_mark()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_schedule public.exam_schedules%rowtype;
  v_student public.students%rowtype;
begin
  select *
  into v_schedule
  from public.exam_schedules
  where id = new.exam_schedule_id
    and school_id = new.school_id;

  if not found then
    raise exception 'exam paper not found in this school'
      using errcode = '23503';
  end if;

  select *
  into v_student
  from public.students
  where id = new.student_id
    and school_id = new.school_id
    and deleted_at is null;

  if not found then
    raise exception 'student is not active in this school'
      using errcode = '23503';
  end if;

  if v_student.class_id is distinct from v_schedule.class_id
    or (
      v_schedule.section_id is not null
      and v_student.section_id is distinct from v_schedule.section_id
    )
  then
    raise exception 'student is not enrolled in the paper class/section'
      using errcode = '23514';
  end if;

  if new.marks_obtained is not null
    and new.marks_obtained > v_schedule.max_marks
  then
    raise exception 'marks cannot exceed the paper maximum'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger exam_marks_validate
  before insert or update on public.exam_marks
  for each row execute function public.validate_exam_mark();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.exam_marks enable row level security;

revoke all on public.exam_marks from anon;
grant select, insert, update, delete on public.exam_marks to authenticated;

-- Managers see every mark. Teachers see marks for papers in classes they are
-- assigned to. Students and guardians see their own/linked-child marks only
-- after the exam is published.
drop policy if exists "exam_marks_select_visible" on public.exam_marks;
create policy "exam_marks_select_visible"
  on public.exam_marks for select to authenticated
  using (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.exam_schedules es
      where es.id = exam_marks.exam_schedule_id
        and es.school_id = exam_marks.school_id
        and public.current_teacher_has_assignment(
          es.school_id,
          es.class_id,
          es.section_id,
          es.academic_year_id
        )
    )
    or (
      public.can_view_student(student_id)
      and exists (
        select 1
        from public.exam_schedules es
        join public.exams e
          on e.school_id = es.school_id
         and e.id = es.exam_id
        where es.id = exam_marks.exam_schedule_id
          and es.school_id = exam_marks.school_id
          and e.published_at is not null
      )
    )
  );

drop policy if exists "exam_marks_insert_visible" on public.exam_marks;
create policy "exam_marks_insert_visible"
  on public.exam_marks for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.exam_schedules es
      where es.id = exam_marks.exam_schedule_id
        and es.school_id = exam_marks.school_id
        and public.current_teacher_has_assignment(
          es.school_id,
          es.class_id,
          es.section_id,
          es.academic_year_id
        )
    )
  );

drop policy if exists "exam_marks_update_visible" on public.exam_marks;
create policy "exam_marks_update_visible"
  on public.exam_marks for update to authenticated
  using (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.exam_schedules es
      where es.id = exam_marks.exam_schedule_id
        and es.school_id = exam_marks.school_id
        and public.current_teacher_has_assignment(
          es.school_id,
          es.class_id,
          es.section_id,
          es.academic_year_id
        )
    )
  )
  with check (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.exam_schedules es
      where es.id = exam_marks.exam_schedule_id
        and es.school_id = exam_marks.school_id
        and public.current_teacher_has_assignment(
          es.school_id,
          es.class_id,
          es.section_id,
          es.academic_year_id
        )
    )
  );

drop policy if exists "exam_marks_delete_managers" on public.exam_marks;
create policy "exam_marks_delete_managers"
  on public.exam_marks for delete to authenticated
  using (public.can_manage_school(school_id));

revoke all on function public.validate_exam_mark() from public;
