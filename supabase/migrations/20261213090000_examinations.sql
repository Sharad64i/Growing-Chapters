-- Goal 8 (part 1): examinations and exam timetables.
--
-- An exam is a named assessment window (unit test, monthly test, half-yearly,
-- pre-board, practical or annual) for one academic year. An exam schedule row
-- is one paper: class/section + subject + date/time + room + marks. The exam is
-- a draft until it is published; students and guardians only see published
-- exams, while teachers see the papers for classes they teach so they can
-- prepare invigilation and marks entry.
--
-- Conflict prevention (duplicate subject, class overlap, room overlap) is
-- validated transactionally in the server actions; the database keeps the
-- one-paper-per-subject uniqueness as a backstop.

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  academic_year_id uuid not null,
  name text not null,
  exam_type text not null,
  description text,
  starts_on date not null,
  ends_on date not null,
  published_at timestamptz,
  created_by uuid references public.users (id) on delete set null,
  updated_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exams_school_id_unique unique (school_id, id),
  constraint exams_year_school_fk
    foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete restrict,
  constraint exams_name_check check (
    char_length(btrim(name)) between 3 and 160
  ),
  constraint exams_description_check check (
    description is null or char_length(btrim(description)) between 1 and 2000
  ),
  constraint exams_type_check check (
    exam_type in (
      'unit',
      'monthly',
      'half_yearly',
      'pre_board',
      'practical',
      'annual',
      'other'
    )
  ),
  constraint exams_date_range_check check (ends_on >= starts_on),
  constraint exams_name_unique unique (school_id, academic_year_id, name)
);

create index exams_school_year_idx
  on public.exams (school_id, academic_year_id, starts_on desc);
create index exams_school_published_idx
  on public.exams (school_id, published_at desc);

create trigger exams_set_updated_at
  before update on public.exams
  for each row execute function public.set_updated_at();

create table public.exam_schedules (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_id uuid not null,
  academic_year_id uuid not null,
  class_id uuid not null,
  section_id uuid,
  subject_id uuid not null,
  exam_date date not null,
  start_time time not null,
  end_time time not null,
  room text,
  max_marks numeric(6,2) not null default 100,
  passing_marks numeric(6,2),
  created_by uuid references public.users (id) on delete set null,
  updated_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_schedules_exam_school_fk
    foreign key (school_id, exam_id)
    references public.exams (school_id, id) on delete cascade,
  constraint exam_schedules_year_school_fk
    foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete restrict,
  constraint exam_schedules_class_school_fk
    foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete restrict,
  constraint exam_schedules_section_school_class_fk
    foreign key (school_id, class_id, section_id)
    references public.sections (school_id, class_id, id) on delete restrict,
  constraint exam_schedules_subject_school_fk
    foreign key (school_id, subject_id)
    references public.subjects (school_id, id) on delete restrict,
  constraint exam_schedules_end_after_start_check check (end_time > start_time),
  constraint exam_schedules_room_check check (
    room is null or char_length(btrim(room)) between 1 and 40
  ),
  constraint exam_schedules_max_marks_check check (
    max_marks > 0 and max_marks <= 1000
  ),
  constraint exam_schedules_passing_marks_check check (
    passing_marks is null
    or (passing_marks >= 0 and passing_marks <= max_marks)
  ),
  constraint exam_schedules_unique
    unique nulls not distinct (
      school_id,
      exam_id,
      class_id,
      section_id,
      subject_id
    )
);

create index exam_schedules_school_exam_date_idx
  on public.exam_schedules (school_id, exam_id, exam_date, start_time);
create index exam_schedules_school_date_idx
  on public.exam_schedules (school_id, exam_date);
create index exam_schedules_school_class_date_idx
  on public.exam_schedules (
    school_id,
    academic_year_id,
    class_id,
    section_id,
    exam_date
  );

create trigger exam_schedules_set_updated_at
  before update on public.exam_schedules
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.exams enable row level security;
alter table public.exam_schedules enable row level security;

revoke all on public.exams from anon;
revoke all on public.exam_schedules from anon;
grant select, insert, update, delete on public.exams to authenticated;
grant select, insert, update, delete on public.exam_schedules to authenticated;

-- Managers see every exam, teachers see every exam definition for their school
-- (they need to plan invigilation and marks entry), and students/guardians see
-- published exams only. Draft exams stay private to managers and their author.
drop policy if exists "exams_select_visible" on public.exams;
create policy "exams_select_visible"
  on public.exams for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_id(school_id) is not null
    or (
      public.is_school_member(school_id)
      and (published_at is not null or created_by = auth.uid())
    )
  );

drop policy if exists "exams_insert_managers" on public.exams;
create policy "exams_insert_managers"
  on public.exams for insert to authenticated
  with check (public.can_manage_school(school_id));

drop policy if exists "exams_update_managers" on public.exams;
create policy "exams_update_managers"
  on public.exams for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

drop policy if exists "exams_delete_managers" on public.exams;
create policy "exams_delete_managers"
  on public.exams for delete to authenticated
  using (public.can_manage_school(school_id));

-- Papers follow the exam. Teachers see papers for classes they teach even
-- before publication; students and guardians only see papers of published
-- exams for their enrolled/linked class.
drop policy if exists "exam_schedules_select_visible" on public.exam_schedules;
create policy "exam_schedules_select_visible"
  on public.exam_schedules for select to authenticated
  using (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.exams e
      where e.school_id = exam_schedules.school_id
        and e.id = exam_schedules.exam_id
        and (
          public.current_teacher_has_assignment(
            exam_schedules.school_id,
            exam_schedules.class_id,
            exam_schedules.section_id,
            exam_schedules.academic_year_id
          )
          or (
            e.published_at is not null
            and exists (
              select 1
              from public.student_enrollments se
              join public.students s
                on s.school_id = se.school_id
               and s.id = se.student_id
               and s.user_id = auth.uid()
              where se.school_id = exam_schedules.school_id
                and se.academic_year_id = exam_schedules.academic_year_id
                and se.class_id = exam_schedules.class_id
                and (
                  exam_schedules.section_id is null
                  or se.section_id = exam_schedules.section_id
                )
                and se.status in ('enrolled', 'promoted', 'repeated')
            )
          )
          or (
            e.published_at is not null
            and exists (
              select 1
              from public.student_guardians sg
              join public.guardians g
                on g.school_id = sg.school_id
               and g.id = sg.guardian_id
               and g.user_id = auth.uid()
              join public.student_enrollments se
                on se.school_id = sg.school_id
               and se.student_id = sg.student_id
               and se.academic_year_id = exam_schedules.academic_year_id
               and se.class_id = exam_schedules.class_id
               and (
                 exam_schedules.section_id is null
                 or se.section_id = exam_schedules.section_id
               )
              where sg.school_id = exam_schedules.school_id
                and se.status in ('enrolled', 'promoted', 'repeated')
            )
          )
        )
    )
  );

-- Exam setup and the timetable are administrative operations. Teachers,
-- students and guardians get read-only visibility through the policies above.
drop policy if exists "exam_schedules_insert_managers" on public.exam_schedules;
create policy "exam_schedules_insert_managers"
  on public.exam_schedules for insert to authenticated
  with check (public.can_manage_school(school_id));

drop policy if exists "exam_schedules_update_managers" on public.exam_schedules;
create policy "exam_schedules_update_managers"
  on public.exam_schedules for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

drop policy if exists "exam_schedules_delete_managers" on public.exam_schedules;
create policy "exam_schedules_delete_managers"
  on public.exam_schedules for delete to authenticated
  using (public.can_manage_school(school_id));
