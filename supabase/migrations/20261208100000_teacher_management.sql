-- Teacher management: staff profile fields, subject assignments and
-- class/section teaching mappings for the teacher workspace.

-- ---------------------------------------------------------------------------
-- Teacher profile fields
-- ---------------------------------------------------------------------------

alter table public.teachers
  add column if not exists first_name text not null default '',
  add column if not exists last_name text not null default '',
  add column if not exists email text,
  add column if not exists phone text;

update public.teachers t
set first_name = nullif(trim(p.first_name), ''),
    last_name = nullif(trim(p.last_name), '')
from public.user_profiles p
where p.user_id = t.user_id
  and (t.first_name is null or t.first_name = '');

alter table public.teachers
  alter column first_name set not null,
  alter column last_name set not null;

-- ---------------------------------------------------------------------------
-- Ensure subjects has a composite unique key for tenant-safe foreign keys
-- (matches the pattern used by other tenant tables).
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'subjects_school_id_unique'
  ) then
    alter table public.subjects
      add constraint subjects_school_id_unique unique (school_id, id);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Teacher to subject assignments
-- ---------------------------------------------------------------------------

create table public.teacher_subject_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  teacher_id uuid not null,
  subject_id uuid not null,
  academic_year_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teacher_subject_assignments_school_teacher_fk
    foreign key (school_id, teacher_id)
    references public.teachers (school_id, id) on delete cascade,
  constraint teacher_subject_assignments_school_subject_fk
    foreign key (school_id, subject_id)
    references public.subjects (school_id, id) on delete cascade,
  constraint teacher_subject_assignments_school_year_fk
    foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete cascade,
  constraint teacher_subject_assignments_unique
    unique (teacher_id, subject_id, academic_year_id)
);

create index teacher_subject_assignments_school_teacher_idx
  on public.teacher_subject_assignments (school_id, teacher_id);
create index teacher_subject_assignments_school_subject_idx
  on public.teacher_subject_assignments (school_id, subject_id);
create index teacher_subject_assignments_school_year_idx
  on public.teacher_subject_assignments (school_id, academic_year_id);

-- ---------------------------------------------------------------------------
-- Teacher to class and section mappings
-- ---------------------------------------------------------------------------

create table public.teacher_class_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  teacher_id uuid not null,
  class_id uuid not null,
  section_id uuid,
  academic_year_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teacher_class_assignments_school_teacher_fk
    foreign key (school_id, teacher_id)
    references public.teachers (school_id, id) on delete cascade,
  constraint teacher_class_assignments_school_class_fk
    foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete cascade,
  constraint teacher_class_assignments_school_year_fk
    foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete cascade,
  constraint teacher_class_assignments_section_school_class_fk
    foreign key (school_id, class_id, section_id)
    references public.sections (school_id, class_id, id) on delete restrict,
  constraint teacher_class_assignments_section_requires_class check (
    section_id is null or class_id is not null
  ),
  constraint teacher_class_assignments_unique
    unique nulls not distinct (teacher_id, class_id, section_id, academic_year_id)
);

create index teacher_class_assignments_school_teacher_idx
  on public.teacher_class_assignments (school_id, teacher_id);
create index teacher_class_assignments_school_class_idx
  on public.teacher_class_assignments (school_id, class_id);
create index teacher_class_assignments_school_year_idx
  on public.teacher_class_assignments (school_id, academic_year_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger teacher_subject_assignments_set_updated_at
  before update on public.teacher_subject_assignments
  for each row execute function public.set_updated_at();

create trigger teacher_class_assignments_set_updated_at
  before update on public.teacher_class_assignments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.teacher_subject_assignments enable row level security;
alter table public.teacher_class_assignments enable row level security;

revoke all on public.teacher_subject_assignments from anon;
revoke all on public.teacher_class_assignments from anon;
grant select, insert, update, delete
  on public.teacher_subject_assignments to authenticated;
grant select, insert, update, delete
  on public.teacher_class_assignments to authenticated;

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
      join public.roles r
        on r.id = ur.role_id
       and r.key = 'teacher'
      where t.id = teacher_subject_assignments.teacher_id
        and ur.user_id = auth.uid()
    )
  );

create policy "teacher_subject_assignments_insert_managers"
  on public.teacher_subject_assignments for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "teacher_subject_assignments_update_managers"
  on public.teacher_subject_assignments for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "teacher_subject_assignments_delete_managers"
  on public.teacher_subject_assignments for delete to authenticated
  using (public.can_manage_school(school_id));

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
      join public.roles r
        on r.id = ur.role_id
       and r.key = 'teacher'
      where t.id = teacher_class_assignments.teacher_id
        and ur.user_id = auth.uid()
    )
  );

create policy "teacher_class_assignments_insert_managers"
  on public.teacher_class_assignments for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "teacher_class_assignments_update_managers"
  on public.teacher_class_assignments for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "teacher_class_assignments_delete_managers"
  on public.teacher_class_assignments for delete to authenticated
  using (public.can_manage_school(school_id));
