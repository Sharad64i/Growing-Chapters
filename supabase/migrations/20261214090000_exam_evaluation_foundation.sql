-- Goal 8 (part 3, phase 1): exam evaluation foundation.
--
-- This slice adds the data model for question-wise evaluation of scanned exam
-- answer sheets. It extends the existing exams/exam_schedules/exam_marks model
-- without changing current timetable/marks behaviour.
--
-- Core ideas:
-- - an exam_schedule is one paper; questions belong to that paper
-- - choice rules are modelled as a group key + required count ("best 3 of 4")
-- - teachers upload original/checked answer-sheet files and map pages to
--   questions
-- - each student/question gets one evaluation row (marks, status, feedback)
-- - every marks/status change is appended to an audit table
-- - model answers are drafts until approved; students only see approved answers
-- - recheck requests are tracked per question evaluation

alter table public.exam_schedules
  add column if not exists evaluation_published_at timestamptz,
  add column if not exists evaluation_published_by uuid references public.users (id) on delete set null;

create table public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_id uuid not null,
  exam_schedule_id uuid not null,
  section_label text,
  question_number integer not null,
  sub_question_label text,
  parent_question_id uuid,
  display_order integer not null,
  prompt_text text not null,
  max_marks numeric(6,2) not null,
  topic text,
  choice_group_key text,
  choice_group_required_count integer,
  created_by uuid references public.users (id) on delete set null,
  updated_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_questions_schedule_school_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_questions_exam_school_fk
    foreign key (school_id, exam_id)
    references public.exams (school_id, id) on delete cascade,
  constraint exam_questions_parent_fk
    foreign key (parent_question_id)
    references public.exam_questions (id) on delete cascade,
  constraint exam_questions_number_check check (question_number > 0),
  constraint exam_questions_display_order_check check (display_order > 0),
  constraint exam_questions_max_marks_check check (
    max_marks > 0 and max_marks <= 1000
  ),
  constraint exam_questions_section_check check (
    section_label is null or char_length(btrim(section_label)) between 1 and 40
  ),
  constraint exam_questions_sub_label_check check (
    sub_question_label is null
    or char_length(btrim(sub_question_label)) between 1 and 20
  ),
  constraint exam_questions_prompt_check check (
    char_length(btrim(prompt_text)) between 1 and 5000
  ),
  constraint exam_questions_topic_check check (
    topic is null or char_length(btrim(topic)) between 1 and 160
  ),
  constraint exam_questions_choice_group_key_check check (
    choice_group_key is null
    or char_length(btrim(choice_group_key)) between 1 and 80
  ),
  constraint exam_questions_choice_group_count_check check (
    choice_group_required_count is null or choice_group_required_count > 0
  ),
  constraint exam_questions_choice_group_pair_check check (
    (choice_group_key is null and choice_group_required_count is null)
    or (choice_group_key is not null and choice_group_required_count is not null)
  ),
  constraint exam_questions_unique_order unique (school_id, exam_schedule_id, display_order),
  constraint exam_questions_unique_label unique nulls not distinct (
    school_id,
    exam_schedule_id,
    question_number,
    sub_question_label
  )
);

create index exam_questions_school_schedule_idx
  on public.exam_questions (school_id, exam_schedule_id, display_order);
create index exam_questions_school_exam_idx
  on public.exam_questions (school_id, exam_id);
create index exam_questions_choice_group_idx
  on public.exam_questions (school_id, exam_schedule_id, choice_group_key)
  where choice_group_key is not null;

create trigger exam_questions_set_updated_at
  before update on public.exam_questions
  for each row execute function public.set_updated_at();

create table public.exam_question_model_answers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_schedule_id uuid not null,
  question_id uuid not null,
  draft_answer text,
  marking_points text,
  status text not null default 'draft',
  ai_provider text,
  ai_model text,
  ai_confidence numeric(5,4),
  ai_drafted_at timestamptz,
  drafted_by uuid references public.users (id) on delete set null,
  approved_by uuid references public.users (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_question_model_answers_question_fk
    foreign key (question_id)
    references public.exam_questions (id) on delete cascade,
  constraint exam_question_model_answers_schedule_school_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_question_model_answers_status_check check (
    status in ('draft', 'edited', 'approved')
  ),
  constraint exam_question_model_answers_confidence_check check (
    ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)
  ),
  constraint exam_question_model_answers_approved_check check (
    status <> 'approved' or (draft_answer is not null and approved_at is not null)
  ),
  constraint exam_question_model_answers_unique_question unique (question_id)
);

create index exam_question_model_answers_schedule_idx
  on public.exam_question_model_answers (school_id, exam_schedule_id);

create trigger exam_question_model_answers_set_updated_at
  before update on public.exam_question_model_answers
  for each row execute function public.set_updated_at();

create table public.exam_answer_sheets (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_id uuid not null,
  exam_schedule_id uuid not null,
  student_id uuid not null,
  kind text not null,
  storage_bucket text not null default 'learning-resources',
  storage_path text not null,
  file_name text not null,
  mime_type text,
  file_size_bytes bigint,
  page_count integer,
  uploaded_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_answer_sheets_schedule_school_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_answer_sheets_exam_school_fk
    foreign key (school_id, exam_id)
    references public.exams (school_id, id) on delete cascade,
  constraint exam_answer_sheets_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint exam_answer_sheets_kind_check check (kind in ('original', 'checked')),
  constraint exam_answer_sheets_file_name_check check (
    char_length(btrim(file_name)) between 1 and 255
  ),
  constraint exam_answer_sheets_storage_path_check check (
    char_length(btrim(storage_path)) between 1 and 1024
  ),
  constraint exam_answer_sheets_page_count_check check (
    page_count is null or page_count > 0
  ),
  constraint exam_answer_sheets_unique_student_kind unique (
    school_id,
    exam_schedule_id,
    student_id,
    kind
  )
);

create index exam_answer_sheets_schedule_idx
  on public.exam_answer_sheets (school_id, exam_schedule_id, student_id);
create index exam_answer_sheets_student_idx
  on public.exam_answer_sheets (school_id, student_id);

create trigger exam_answer_sheets_set_updated_at
  before update on public.exam_answer_sheets
  for each row execute function public.set_updated_at();

create table public.exam_answer_sheet_pages (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  answer_sheet_id uuid not null references public.exam_answer_sheets (id) on delete cascade,
  page_number integer not null,
  storage_path text,
  rotation_degrees integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_answer_sheet_pages_number_check check (page_number > 0),
  constraint exam_answer_sheet_pages_rotation_check check (
    rotation_degrees in (0, 90, 180, 270)
  ),
  constraint exam_answer_sheet_pages_unique unique (answer_sheet_id, page_number)
);

create index exam_answer_sheet_pages_sheet_idx
  on public.exam_answer_sheet_pages (school_id, answer_sheet_id, page_number);

create trigger exam_answer_sheet_pages_set_updated_at
  before update on public.exam_answer_sheet_pages
  for each row execute function public.set_updated_at();

create table public.exam_question_evaluations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_id uuid not null,
  exam_schedule_id uuid not null,
  student_id uuid not null,
  question_id uuid not null,
  awarded_marks numeric(6,2),
  status text not null default 'pending',
  teacher_comment text,
  what_was_correct text,
  what_was_wrong text,
  how_to_improve text,
  ai_suggested_marks numeric(6,2),
  ai_feedback text,
  ai_confidence numeric(5,4),
  ai_status text,
  evaluated_by uuid references public.users (id) on delete set null,
  evaluated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_question_evaluations_schedule_school_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_question_evaluations_exam_school_fk
    foreign key (school_id, exam_id)
    references public.exams (school_id, id) on delete cascade,
  constraint exam_question_evaluations_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint exam_question_evaluations_question_fk
    foreign key (question_id)
    references public.exam_questions (id) on delete cascade,
  constraint exam_question_evaluations_status_check check (
    status in ('not_started', 'pending', 'marked', 'needs_manual_review')
  ),
  constraint exam_question_evaluations_ai_status_check check (
    ai_status is null or ai_status in ('draft', 'accepted', 'edited', 'rejected')
  ),
  constraint exam_question_evaluations_marks_check check (
    awarded_marks is null or (awarded_marks >= 0 and awarded_marks <= 1000)
  ),
  constraint exam_question_evaluations_ai_marks_check check (
    ai_suggested_marks is null or (ai_suggested_marks >= 0 and ai_suggested_marks <= 1000)
  ),
  constraint exam_question_evaluations_ai_confidence_check check (
    ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)
  ),
  constraint exam_question_evaluations_comment_check check (
    teacher_comment is null or char_length(btrim(teacher_comment)) between 1 and 2000
  ),
  constraint exam_question_evaluations_correct_check check (
    what_was_correct is null or char_length(btrim(what_was_correct)) between 1 and 2000
  ),
  constraint exam_question_evaluations_wrong_check check (
    what_was_wrong is null or char_length(btrim(what_was_wrong)) between 1 and 2000
  ),
  constraint exam_question_evaluations_improve_check check (
    how_to_improve is null or char_length(btrim(how_to_improve)) between 1 and 2000
  ),
  constraint exam_question_evaluations_unique unique (school_id, question_id, student_id)
);

create index exam_question_evaluations_schedule_student_idx
  on public.exam_question_evaluations (school_id, exam_schedule_id, student_id);
create index exam_question_evaluations_question_idx
  on public.exam_question_evaluations (school_id, question_id);

create trigger exam_question_evaluations_set_updated_at
  before update on public.exam_question_evaluations
  for each row execute function public.set_updated_at();

create table public.exam_question_page_mappings (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_schedule_id uuid not null,
  student_id uuid not null,
  question_id uuid not null,
  answer_sheet_page_id uuid not null references public.exam_answer_sheet_pages (id) on delete cascade,
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint exam_question_page_mappings_schedule_school_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_question_page_mappings_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint exam_question_page_mappings_question_fk
    foreign key (question_id)
    references public.exam_questions (id) on delete cascade,
  constraint exam_question_page_mappings_unique unique (
    question_id,
    student_id,
    answer_sheet_page_id
  )
);

create index exam_question_page_mappings_lookup_idx
  on public.exam_question_page_mappings (school_id, exam_schedule_id, student_id, question_id);

create table public.exam_marks_audit (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_schedule_id uuid not null,
  student_id uuid not null,
  question_id uuid,
  evaluation_id uuid,
  actor_user_id uuid references public.users (id) on delete set null,
  action text not null,
  old_marks numeric(6,2),
  new_marks numeric(6,2),
  old_status text,
  new_status text,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint exam_marks_audit_schedule_school_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_marks_audit_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint exam_marks_audit_question_fk
    foreign key (question_id)
    references public.exam_questions (id) on delete set null,
  constraint exam_marks_audit_evaluation_fk
    foreign key (evaluation_id)
    references public.exam_question_evaluations (id) on delete set null,
  constraint exam_marks_audit_action_check check (
    action in ('mark_created', 'mark_updated', 'mark_cleared', 'recheck_resolved')
  ),
  constraint exam_marks_audit_reason_check check (
    reason is null or char_length(btrim(reason)) between 1 and 1000
  )
);

create index exam_marks_audit_schedule_idx
  on public.exam_marks_audit (school_id, exam_schedule_id, created_at desc);
create index exam_marks_audit_student_idx
  on public.exam_marks_audit (school_id, student_id, created_at desc);

create table public.exam_recheck_requests (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  exam_id uuid not null,
  exam_schedule_id uuid not null,
  student_id uuid not null,
  question_id uuid not null,
  evaluation_id uuid,
  reason text not null,
  status text not null default 'open',
  teacher_reply text,
  resolved_by uuid references public.users (id) on delete set null,
  resolved_at timestamptz,
  old_marks numeric(6,2),
  new_marks numeric(6,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_recheck_requests_schedule_school_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_recheck_requests_exam_school_fk
    foreign key (school_id, exam_id)
    references public.exams (school_id, id) on delete cascade,
  constraint exam_recheck_requests_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint exam_recheck_requests_question_fk
    foreign key (question_id)
    references public.exam_questions (id) on delete cascade,
  constraint exam_recheck_requests_evaluation_fk
    foreign key (evaluation_id)
    references public.exam_question_evaluations (id) on delete set null,
  constraint exam_recheck_requests_status_check check (
    status in ('open', 'under_review', 'resolved', 'rejected')
  ),
  constraint exam_recheck_requests_reason_check check (
    char_length(btrim(reason)) between 5 and 2000
  ),
  constraint exam_recheck_requests_reply_check check (
    teacher_reply is null or char_length(btrim(teacher_reply)) between 1 and 2000
  ),
  constraint exam_recheck_requests_resolved_check check (
    status in ('open', 'under_review')
    or (resolved_at is not null and resolved_by is not null)
  )
);

create index exam_recheck_requests_schedule_idx
  on public.exam_recheck_requests (school_id, exam_schedule_id, status, created_at desc);
create index exam_recheck_requests_student_idx
  on public.exam_recheck_requests (school_id, student_id, created_at desc);

create trigger exam_recheck_requests_set_updated_at
  before update on public.exam_recheck_requests
  for each row execute function public.set_updated_at();
-- ---------------------------------------------------------------------------
-- Validation helpers
-- ---------------------------------------------------------------------------

create or replace function public.current_teacher_can_evaluate_schedule(
  target_school_id uuid,
  target_exam_schedule_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.exam_schedules es
    join public.teacher_class_assignments tca
      on tca.school_id = es.school_id
     and tca.class_id = es.class_id
     and tca.academic_year_id = es.academic_year_id
     and (tca.section_id is null or tca.section_id = es.section_id)
     and (tca.subject_id is null or tca.subject_id = es.subject_id)
    join public.teachers t
      on t.id = tca.teacher_id
     and t.school_id = tca.school_id
     and t.user_id = auth.uid()
     and t.status = 'active'
    join public.user_roles ur
      on ur.user_id = t.user_id
     and ur.school_id = t.school_id
     and ur.disabled_at is null
    join public.roles r
      on r.id = ur.role_id
     and r.key = 'teacher'
    where es.school_id = target_school_id
      and es.id = target_exam_schedule_id
  );
$$;

revoke all on function public.current_teacher_can_evaluate_schedule(uuid, uuid) from public;
grant execute on function public.current_teacher_can_evaluate_schedule(uuid, uuid) to authenticated;

-- Ensure question/evaluation rows belong to the same paper/exam/student context.
create or replace function public.validate_exam_question_context()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_schedule public.exam_schedules%rowtype;
  v_question public.exam_questions%rowtype;
begin
  select * into v_schedule
  from public.exam_schedules
  where id = new.exam_schedule_id and school_id = new.school_id;

  if not found then
    raise exception 'exam paper not found in this school' using errcode = '23503';
  end if;

  if tg_table_name = 'exam_questions' then
    if new.exam_id <> v_schedule.exam_id then
      raise exception 'question exam does not match the paper' using errcode = '23514';
    end if;

    if new.parent_question_id is not null then
      select * into v_question
      from public.exam_questions
      where id = new.parent_question_id and school_id = new.school_id;
      if not found or v_question.exam_schedule_id <> new.exam_schedule_id then
        raise exception 'parent question must belong to the same paper' using errcode = '23514';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger exam_questions_validate_context
  before insert or update on public.exam_questions
  for each row execute function public.validate_exam_question_context();

create or replace function public.validate_exam_evaluation_context()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_schedule public.exam_schedules%rowtype;
  v_question public.exam_questions%rowtype;
  v_student public.students%rowtype;
begin
  select * into v_schedule
  from public.exam_schedules
  where id = new.exam_schedule_id and school_id = new.school_id;
  if not found then
    raise exception 'exam paper not found in this school' using errcode = '23503';
  end if;

  if new.exam_id <> v_schedule.exam_id then
    raise exception 'evaluation exam does not match the paper' using errcode = '23514';
  end if;

  select * into v_student
  from public.students
  where id = new.student_id and school_id = new.school_id and deleted_at is null;
  if not found then
    raise exception 'student is not active in this school' using errcode = '23503';
  end if;

  if v_student.class_id is distinct from v_schedule.class_id
    or (
      v_schedule.section_id is not null
      and v_student.section_id is distinct from v_schedule.section_id
    )
  then
    raise exception 'student is not enrolled in the paper class/section' using errcode = '23514';
  end if;

  if tg_table_name in ('exam_question_evaluations', 'exam_recheck_requests') then
    select * into v_question
    from public.exam_questions
    where id = new.question_id and school_id = new.school_id;
    if not found or v_question.exam_schedule_id <> new.exam_schedule_id then
      raise exception 'question does not belong to the paper' using errcode = '23514';
    end if;
  end if;

  if tg_table_name = 'exam_question_evaluations' then
    if new.awarded_marks is not null and new.awarded_marks > v_question.max_marks then
      raise exception 'awarded marks cannot exceed the question maximum' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.validate_exam_page_mapping_context()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_schedule public.exam_schedules%rowtype;
  v_question public.exam_questions%rowtype;
  v_student public.students%rowtype;
  v_page public.exam_answer_sheet_pages%rowtype;
  v_sheet public.exam_answer_sheets%rowtype;
begin
  select * into v_schedule
  from public.exam_schedules
  where id = new.exam_schedule_id and school_id = new.school_id;
  if not found then
    raise exception 'exam paper not found in this school' using errcode = '23503';
  end if;

  select * into v_question
  from public.exam_questions
  where id = new.question_id and school_id = new.school_id;
  if not found or v_question.exam_schedule_id <> new.exam_schedule_id then
    raise exception 'question does not belong to the paper' using errcode = '23514';
  end if;

  select * into v_student
  from public.students
  where id = new.student_id and school_id = new.school_id and deleted_at is null;
  if not found then
    raise exception 'student is not active in this school' using errcode = '23503';
  end if;

  select * into v_page
  from public.exam_answer_sheet_pages
  where id = new.answer_sheet_page_id;
  if not found then
    raise exception 'answer sheet page not found' using errcode = '23503';
  end if;

  select * into v_sheet
  from public.exam_answer_sheets
  where id = v_page.answer_sheet_id and school_id = new.school_id;
  if not found or v_sheet.exam_schedule_id <> new.exam_schedule_id or v_sheet.student_id <> new.student_id then
    raise exception 'answer sheet page does not belong to this student/paper' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger exam_question_evaluations_validate_context
  before insert or update on public.exam_question_evaluations
  for each row execute function public.validate_exam_evaluation_context();

create trigger exam_recheck_requests_validate_context
  before insert or update on public.exam_recheck_requests
  for each row execute function public.validate_exam_evaluation_context();

create trigger exam_answer_sheets_validate_context
  before insert or update on public.exam_answer_sheets
  for each row execute function public.validate_exam_evaluation_context();

create trigger exam_question_page_mappings_validate_context
  before insert or update on public.exam_question_page_mappings
  for each row execute function public.validate_exam_page_mapping_context();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.exam_questions enable row level security;
alter table public.exam_question_model_answers enable row level security;
alter table public.exam_answer_sheets enable row level security;
alter table public.exam_answer_sheet_pages enable row level security;
alter table public.exam_question_evaluations enable row level security;
alter table public.exam_question_page_mappings enable row level security;
alter table public.exam_marks_audit enable row level security;
alter table public.exam_recheck_requests enable row level security;

revoke all on public.exam_questions from anon;
revoke all on public.exam_question_model_answers from anon;
revoke all on public.exam_answer_sheets from anon;
revoke all on public.exam_answer_sheet_pages from anon;
revoke all on public.exam_question_evaluations from anon;
revoke all on public.exam_question_page_mappings from anon;
revoke all on public.exam_marks_audit from anon;
revoke all on public.exam_recheck_requests from anon;

grant select, insert, update, delete on public.exam_questions to authenticated;
grant select, insert, update, delete on public.exam_question_model_answers to authenticated;
grant select, insert, update, delete on public.exam_answer_sheets to authenticated;
grant select, insert, update, delete on public.exam_answer_sheet_pages to authenticated;
grant select, insert, update, delete on public.exam_question_evaluations to authenticated;
grant select, insert, update, delete on public.exam_question_page_mappings to authenticated;
grant select, insert on public.exam_marks_audit to authenticated;
grant select, insert, update on public.exam_recheck_requests to authenticated;

-- Questions: managers and assigned teachers can manage; students/guardians can
-- read questions only for published evaluations.
create policy "exam_questions_select_visible"
  on public.exam_questions for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
    or (
      exists (
        select 1 from public.exam_schedules es
        where es.school_id = exam_questions.school_id
          and es.id = exam_questions.exam_schedule_id
          and es.evaluation_published_at is not null
      )
      and exists (
        select 1
        from public.student_enrollments se
        join public.students s on s.school_id = se.school_id and s.id = se.student_id
        where se.school_id = exam_questions.school_id
          and se.academic_year_id = (select es.academic_year_id from public.exam_schedules es where es.id = exam_questions.exam_schedule_id)
          and se.class_id = (select es.class_id from public.exam_schedules es where es.id = exam_questions.exam_schedule_id)
          and (
            (select es.section_id from public.exam_schedules es where es.id = exam_questions.exam_schedule_id) is null
            or se.section_id = (select es.section_id from public.exam_schedules es where es.id = exam_questions.exam_schedule_id)
          )
          and se.status in ('enrolled', 'promoted', 'repeated')
          and (s.user_id = auth.uid() or public.is_guardian_of_student(s.id))
      )
    )
  );

create policy "exam_questions_write_managers_teachers"
  on public.exam_questions for all to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

-- Model answers: staff only until approved; students/guardians see only
-- approved answers for published evaluations.
create policy "exam_question_model_answers_select_visible"
  on public.exam_question_model_answers for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
    or (
      status = 'approved'
      and exists (
        select 1 from public.exam_schedules es
        where es.school_id = exam_question_model_answers.school_id
          and es.id = exam_question_model_answers.exam_schedule_id
          and es.evaluation_published_at is not null
      )
      and exists (
        select 1
        from public.exam_schedules es
        join public.student_enrollments se
          on se.school_id = es.school_id
         and se.academic_year_id = es.academic_year_id
         and se.class_id = es.class_id
         and (es.section_id is null or se.section_id = es.section_id)
        join public.students s on s.school_id = se.school_id and s.id = se.student_id
        where es.school_id = exam_question_model_answers.school_id
          and es.id = exam_question_model_answers.exam_schedule_id
          and se.status in ('enrolled', 'promoted', 'repeated')
          and (s.user_id = auth.uid() or public.is_guardian_of_student(s.id))
      )
    )
  );

create policy "exam_question_model_answers_write_managers_teachers"
  on public.exam_question_model_answers for all to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

-- Answer sheets and pages: staff for assigned paper; student/guardian only own
-- published evaluation sheets.
create policy "exam_answer_sheets_select_visible"
  on public.exam_answer_sheets for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
    or (
      public.can_view_student(student_id)
      and exists (
        select 1 from public.exam_schedules es
        where es.school_id = exam_answer_sheets.school_id
          and es.id = exam_answer_sheets.exam_schedule_id
          and es.evaluation_published_at is not null
      )
    )
  );

create policy "exam_answer_sheets_write_managers_teachers"
  on public.exam_answer_sheets for all to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

create policy "exam_answer_sheet_pages_select_visible"
  on public.exam_answer_sheet_pages for select to authenticated
  using (
    exists (
      select 1 from public.exam_answer_sheets s
      where s.id = exam_answer_sheet_pages.answer_sheet_id
        and s.school_id = exam_answer_sheet_pages.school_id
        and (
          public.can_manage_school(s.school_id)
          or public.current_teacher_can_evaluate_schedule(s.school_id, s.exam_schedule_id)
          or (
            public.can_view_student(s.student_id)
            and exists (
              select 1 from public.exam_schedules es
              where es.school_id = s.school_id
                and es.id = s.exam_schedule_id
                and es.evaluation_published_at is not null
            )
          )
        )
    )
  );

create policy "exam_answer_sheet_pages_write_managers_teachers"
  on public.exam_answer_sheet_pages for all to authenticated
  using (
    exists (
      select 1 from public.exam_answer_sheets s
      where s.id = exam_answer_sheet_pages.answer_sheet_id
        and s.school_id = exam_answer_sheet_pages.school_id
        and (
          public.can_manage_school(s.school_id)
          or public.current_teacher_can_evaluate_schedule(s.school_id, s.exam_schedule_id)
        )
    )
  )
  with check (
    exists (
      select 1 from public.exam_answer_sheets s
      where s.id = exam_answer_sheet_pages.answer_sheet_id
        and s.school_id = exam_answer_sheet_pages.school_id
        and (
          public.can_manage_school(s.school_id)
          or public.current_teacher_can_evaluate_schedule(s.school_id, s.exam_schedule_id)
        )
    )
  );

-- Evaluations: staff can manage assigned papers; students/guardians can read own
-- published evaluations.
create policy "exam_question_evaluations_select_visible"
  on public.exam_question_evaluations for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
    or (
      public.can_view_student(student_id)
      and exists (
        select 1 from public.exam_schedules es
        where es.school_id = exam_question_evaluations.school_id
          and es.id = exam_question_evaluations.exam_schedule_id
          and es.evaluation_published_at is not null
      )
    )
  );

create policy "exam_question_evaluations_insert_staff"
  on public.exam_question_evaluations for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

create policy "exam_question_evaluations_update_staff"
  on public.exam_question_evaluations for update to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

create policy "exam_question_evaluations_delete_managers"
  on public.exam_question_evaluations for delete to authenticated
  using (public.can_manage_school(school_id));

-- Page mappings follow the same visibility as answer sheets.
create policy "exam_question_page_mappings_select_visible"
  on public.exam_question_page_mappings for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
    or (
      public.can_view_student(student_id)
      and exists (
        select 1 from public.exam_schedules es
        where es.school_id = exam_question_page_mappings.school_id
          and es.id = exam_question_page_mappings.exam_schedule_id
          and es.evaluation_published_at is not null
      )
    )
  );

create policy "exam_question_page_mappings_write_staff"
  on public.exam_question_page_mappings for all to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

-- Audit is append-only. Staff can read assigned-paper audit; no updates/deletes.
create policy "exam_marks_audit_select_staff"
  on public.exam_marks_audit for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

create policy "exam_marks_audit_insert_staff"
  on public.exam_marks_audit for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

-- Recheck requests: students/guardians create/read their own for published
-- evaluations; staff read/update assigned papers.
create policy "exam_recheck_requests_select_visible"
  on public.exam_recheck_requests for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
    or (
      public.can_view_student(student_id)
      and exists (
        select 1 from public.exam_schedules es
        where es.school_id = exam_recheck_requests.school_id
          and es.id = exam_recheck_requests.exam_schedule_id
          and es.evaluation_published_at is not null
      )
    )
  );

create policy "exam_recheck_requests_insert_student"
  on public.exam_recheck_requests for insert to authenticated
  with check (
    public.can_view_student(student_id)
    and exists (
      select 1 from public.exam_schedules es
      where es.school_id = exam_recheck_requests.school_id
        and es.id = exam_recheck_requests.exam_schedule_id
        and es.evaluation_published_at is not null
    )
  );

create policy "exam_recheck_requests_update_staff"
  on public.exam_recheck_requests for update to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  )
  with check (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

revoke all on function public.validate_exam_question_context() from public;
revoke all on function public.validate_exam_evaluation_context() from public;
