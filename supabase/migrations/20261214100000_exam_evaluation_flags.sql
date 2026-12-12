-- Goal 8 Exam Evaluation Phase 5: flag dismissals for evaluation checks.

create table public.exam_evaluation_flag_dismissals (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  exam_id uuid not null,
  exam_schedule_id uuid not null,
  flag_key text not null,
  student_id uuid,
  question_id uuid,
  reason text not null,
  dismissed_by uuid not null default auth.uid(),
  dismissed_at timestamptz not null default now(),
  constraint exam_eval_flag_dismissals_schedule_fk
    foreign key (school_id, exam_schedule_id)
    references public.exam_schedules (school_id, id) on delete cascade,
  constraint exam_eval_flag_dismissals_exam_fk
    foreign key (school_id, exam_id)
    references public.exams (school_id, id) on delete cascade,
  constraint exam_eval_flag_dismissals_reason_check check (char_length(trim(reason)) between 3 and 1000),
  constraint exam_eval_flag_dismissals_key_check check (char_length(trim(flag_key)) between 3 and 200),
  constraint exam_eval_flag_dismissals_unique unique nulls not distinct (school_id, exam_schedule_id, flag_key, student_id, question_id)
);

create index exam_eval_flag_dismissals_schedule_idx
  on public.exam_evaluation_flag_dismissals (school_id, exam_schedule_id);

alter table public.exam_evaluation_flag_dismissals enable row level security;
revoke all on public.exam_evaluation_flag_dismissals from anon;
revoke all on public.exam_evaluation_flag_dismissals from authenticated;
grant select, insert, delete on public.exam_evaluation_flag_dismissals to authenticated;

create policy "exam_eval_flag_dismissals_select_staff"
  on public.exam_evaluation_flag_dismissals for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );

create policy "exam_eval_flag_dismissals_insert_staff"
  on public.exam_evaluation_flag_dismissals for insert to authenticated
  with check (
    (public.can_manage_school(school_id)
      or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id))
    and dismissed_by = auth.uid()
    and exists (
      select 1 from public.exam_schedules es
      where es.school_id = exam_evaluation_flag_dismissals.school_id
        and es.id = exam_evaluation_flag_dismissals.exam_schedule_id
        and es.exam_id = exam_evaluation_flag_dismissals.exam_id
    )
  );

create policy "exam_eval_flag_dismissals_delete_staff"
  on public.exam_evaluation_flag_dismissals for delete to authenticated
  using (
    public.can_manage_school(school_id)
    or public.current_teacher_can_evaluate_schedule(school_id, exam_schedule_id)
  );
