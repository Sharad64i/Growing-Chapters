-- Goal 7 (part 4): homework.
--
-- A homework is set by a teacher (or school manager) for one class and,
-- optionally, one section and subject, with a due date and an optional
-- attachment. Students submit text and/or a file. Teachers review a submission
-- and leave feedback. The legacy `student_assignments` table stays read-only;
-- this model is the source of truth for the homework workflow.
--
-- Attachments live in the private `learning-resources` bucket and are only
-- readable through short-lived signed URLs created after the row itself has
-- passed row level security.

create table public.homeworks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  academic_year_id uuid not null,
  class_id uuid not null,
  section_id uuid,
  subject_id uuid,
  teacher_id uuid,
  title text not null,
  description text not null,
  due_at timestamptz,
  attachment_path text,
  attachment_name text,
  attachment_size bigint,
  attachment_mime text,
  published_at timestamptz,
  created_by uuid references public.users (id) on delete set null,
  updated_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint homeworks_school_id_unique unique (school_id, id),
  constraint homeworks_year_school_fk
    foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete restrict,
  constraint homeworks_class_school_fk
    foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete restrict,
  constraint homeworks_section_school_class_fk
    foreign key (school_id, class_id, section_id)
    references public.sections (school_id, class_id, id) on delete restrict,
  constraint homeworks_subject_school_fk
    foreign key (school_id, subject_id)
    references public.subjects (school_id, id) on delete restrict,
  constraint homeworks_teacher_school_fk
    foreign key (school_id, teacher_id)
    references public.teachers (school_id, id) on delete restrict,
  constraint homeworks_title_check check (
    char_length(btrim(title)) between 1 and 160
  ),
  constraint homeworks_description_check check (
    char_length(btrim(description)) between 1 and 5000
  ),
  constraint homeworks_attachment_size_check check (
    attachment_size is null or (attachment_size > 0 and attachment_size <= 26214400)
  )
);

create index homeworks_school_year_class_idx
  on public.homeworks (school_id, academic_year_id, class_id, section_id);
create index homeworks_school_teacher_idx
  on public.homeworks (school_id, teacher_id);
create index homeworks_school_due_idx
  on public.homeworks (school_id, due_at);
create index homeworks_school_published_idx
  on public.homeworks (school_id, published_at desc);

create trigger homeworks_set_updated_at
  before update on public.homeworks
  for each row execute function public.set_updated_at();

create table public.homework_submissions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  homework_id uuid not null,
  student_id uuid not null,
  content text,
  attachment_path text,
  attachment_name text,
  attachment_size bigint,
  attachment_mime text,
  submitted_at timestamptz not null default now(),
  status text not null default 'submitted',
  reviewed_at timestamptz,
  reviewed_by uuid references public.users (id) on delete set null,
  feedback text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint homework_submissions_homework_student_unique
    unique (homework_id, student_id),
  constraint homework_submissions_school_homework_fk
    foreign key (school_id, homework_id)
    references public.homeworks (school_id, id) on delete cascade,
  constraint homework_submissions_school_student_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint homework_submissions_status_check check (
    status in ('submitted', 'reviewed')
  ),
  constraint homework_submissions_content_check check (
    (content is not null and btrim(content) <> '')
    or attachment_path is not null
  ),
  constraint homework_submissions_attachment_size_check check (
    attachment_size is null or (attachment_size > 0 and attachment_size <= 26214400)
  )
);

create index homework_submissions_school_homework_idx
  on public.homework_submissions (school_id, homework_id);
create index homework_submissions_school_student_idx
  on public.homework_submissions (school_id, student_id);
create index homework_submissions_school_status_idx
  on public.homework_submissions (school_id, status);

create trigger homework_submissions_set_updated_at
  before update on public.homework_submissions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.homeworks enable row level security;
alter table public.homework_submissions enable row level security;

revoke all on public.homeworks from anon;
revoke all on public.homework_submissions from anon;
grant select, insert, update, delete on public.homeworks to authenticated;
grant select, insert, update, delete on public.homework_submissions to authenticated;

-- Homework visibility mirrors study material: managers see everything, teachers
-- see homework for classes they teach plus their own drafts, students and
-- guardians only see published homework for the enrolled/linked class.
drop policy if exists "homeworks_select_visible" on public.homeworks;
create policy "homeworks_select_visible"
  on public.homeworks for select to authenticated
  using (
    public.can_manage_school(school_id)
    or (
      public.current_teacher_has_assignment(
        school_id,
        class_id,
        section_id,
        academic_year_id
      )
      and (published_at is not null or created_by = auth.uid())
    )
    or (
      published_at is not null
      and exists (
        select 1
        from public.student_enrollments se
        join public.students s
          on s.school_id = se.school_id
         and s.id = se.student_id
         and s.user_id = auth.uid()
        where se.school_id = homeworks.school_id
          and se.academic_year_id = homeworks.academic_year_id
          and se.class_id = homeworks.class_id
          and (
            homeworks.section_id is null
            or se.section_id = homeworks.section_id
          )
          and se.status in ('enrolled', 'promoted', 'repeated')
      )
    )
    or (
      published_at is not null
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
         and se.academic_year_id = homeworks.academic_year_id
         and se.class_id = homeworks.class_id
         and (
           homeworks.section_id is null
           or se.section_id = homeworks.section_id
         )
        where sg.school_id = homeworks.school_id
          and se.status in ('enrolled', 'promoted', 'repeated')
      )
    )
  );

drop policy if exists "homeworks_insert_authorised" on public.homeworks;
create policy "homeworks_insert_authorised"
  on public.homeworks for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or (
      teacher_id is not null
      and teacher_id = public.current_teacher_id(school_id)
      and public.current_teacher_has_assignment(
        school_id,
        class_id,
        section_id,
        academic_year_id
      )
    )
  );

drop policy if exists "homeworks_update_authorised" on public.homeworks;
create policy "homeworks_update_authorised"
  on public.homeworks for update to authenticated
  using (
    public.can_manage_school(school_id)
    or teacher_id = public.current_teacher_id(school_id)
  )
  with check (
    public.can_manage_school(school_id)
    or (
      teacher_id = public.current_teacher_id(school_id)
      and public.current_teacher_has_assignment(
        school_id,
        class_id,
        section_id,
        academic_year_id
      )
    )
  );

drop policy if exists "homeworks_delete_authorised" on public.homeworks;
create policy "homeworks_delete_authorised"
  on public.homeworks for delete to authenticated
  using (
    public.can_manage_school(school_id)
    or teacher_id = public.current_teacher_id(school_id)
  );

-- Submissions: a student sees and manages their own; guardians see their
-- linked child's; teachers review submissions for the classes they teach;
-- managers see everything.
drop policy if exists "homework_submissions_select_visible" on public.homework_submissions;
create policy "homework_submissions_select_visible"
  on public.homework_submissions for select to authenticated
  using (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.students s
      where s.school_id = homework_submissions.school_id
        and s.id = homework_submissions.student_id
        and s.user_id = auth.uid()
    )
    or public.is_guardian_of_student(student_id)
    or exists (
      select 1
      from public.homeworks h
      where h.school_id = homework_submissions.school_id
        and h.id = homework_submissions.homework_id
        and (
          h.teacher_id = public.current_teacher_id(h.school_id)
          or public.current_teacher_has_assignment(
            h.school_id,
            h.class_id,
            h.section_id,
            h.academic_year_id
          )
        )
    )
  );

drop policy if exists "homework_submissions_insert_own" on public.homework_submissions;
create policy "homework_submissions_insert_own"
  on public.homework_submissions for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or (
      exists (
        select 1
        from public.students s
        where s.school_id = homework_submissions.school_id
          and s.id = homework_submissions.student_id
          and s.user_id = auth.uid()
      )
      and exists (
        select 1
        from public.homeworks h
        join public.student_enrollments se
          on se.school_id = h.school_id
         and se.student_id = homework_submissions.student_id
         and se.academic_year_id = h.academic_year_id
         and se.class_id = h.class_id
         and (h.section_id is null or se.section_id = h.section_id)
         and se.status in ('enrolled', 'promoted', 'repeated')
        where h.school_id = homework_submissions.school_id
          and h.id = homework_submissions.homework_id
          and h.published_at is not null
      )
    )
  );

drop policy if exists "homework_submissions_update_authorised" on public.homework_submissions;
create policy "homework_submissions_update_authorised"
  on public.homework_submissions for update to authenticated
  using (
    public.can_manage_school(school_id)
    or (
      status = 'submitted'
      and exists (
        select 1
        from public.students s
        where s.school_id = homework_submissions.school_id
          and s.id = homework_submissions.student_id
          and s.user_id = auth.uid()
      )
    )
    or exists (
      select 1
      from public.homeworks h
      where h.school_id = homework_submissions.school_id
        and h.id = homework_submissions.homework_id
        and (
          h.teacher_id = public.current_teacher_id(h.school_id)
          or public.current_teacher_has_assignment(
            h.school_id,
            h.class_id,
            h.section_id,
            h.academic_year_id
          )
        )
    )
  )
  with check (
    public.can_manage_school(school_id)
    or (
      status = 'submitted'
      and exists (
        select 1
        from public.students s
        where s.school_id = homework_submissions.school_id
          and s.id = homework_submissions.student_id
          and s.user_id = auth.uid()
      )
    )
    or exists (
      select 1
      from public.homeworks h
      where h.school_id = homework_submissions.school_id
        and h.id = homework_submissions.homework_id
        and (
          h.teacher_id = public.current_teacher_id(h.school_id)
          or public.current_teacher_has_assignment(
            h.school_id,
            h.class_id,
            h.section_id,
            h.academic_year_id
          )
        )
    )
  );

drop policy if exists "homework_submissions_delete_managers" on public.homework_submissions;
create policy "homework_submissions_delete_managers"
  on public.homework_submissions for delete to authenticated
  using (public.can_manage_school(school_id));
