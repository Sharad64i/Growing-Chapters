-- Goal 6: extend teacher_class_assignments to support class-teacher designation
-- and subject-to-class/section teaching assignments.

alter table public.teacher_class_assignments
  add column if not exists subject_id uuid,
  add column if not exists is_class_teacher boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'teacher_class_assignments_school_subject_fk'
  ) then
    alter table public.teacher_class_assignments
      add constraint teacher_class_assignments_school_subject_fk
      foreign key (school_id, subject_id)
      references public.subjects (school_id, id) on delete cascade;
  end if;
end $$;

-- Replace uniqueness to include subject_id and class-teacher flag.
alter table public.teacher_class_assignments
  drop constraint if exists teacher_class_assignments_unique;

alter table public.teacher_class_assignments
  add constraint teacher_class_assignments_unique
  unique nulls not distinct (teacher_id, class_id, section_id, subject_id, academic_year_id, is_class_teacher);

create index if not exists teacher_class_assignments_school_subject_idx
  on public.teacher_class_assignments (school_id, subject_id);
