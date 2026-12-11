-- Goal 7 (part 3): study material.
--
-- A study material is a piece of learning content that a teacher or school
-- manager publishes to one class (optionally one section) for one academic
-- year. Content is either an uploaded file, an external link, or a written
-- note. Files live in the private `learning-resources` bucket and are only
-- readable through short-lived signed URLs created on the server after the
-- row itself has passed row level security.

create table public.study_materials (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  academic_year_id uuid not null,
  class_id uuid not null,
  section_id uuid,
  subject_id uuid,
  teacher_id uuid,
  title text not null,
  description text,
  material_type text not null default 'document',
  storage_path text,
  file_name text,
  file_size bigint,
  mime_type text,
  external_url text,
  published_at timestamptz,
  created_by uuid references public.users (id) on delete set null,
  updated_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint study_materials_year_school_fk
    foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete restrict,
  constraint study_materials_class_school_fk
    foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete restrict,
  constraint study_materials_section_school_class_fk
    foreign key (school_id, class_id, section_id)
    references public.sections (school_id, class_id, id) on delete restrict,
  constraint study_materials_subject_school_fk
    foreign key (school_id, subject_id)
    references public.subjects (school_id, id) on delete restrict,
  constraint study_materials_teacher_school_fk
    foreign key (school_id, teacher_id)
    references public.teachers (school_id, id) on delete restrict,
  constraint study_materials_type_check check (
    material_type in ('document', 'video', 'link', 'note')
  ),
  constraint study_materials_title_check check (
    char_length(btrim(title)) between 1 and 160
  ),
  constraint study_materials_file_size_check check (
    file_size is null or (file_size > 0 and file_size <= 26214400)
  ),
  constraint study_materials_source_check check (
    (
      material_type = 'link'
      and external_url is not null
      and storage_path is null
    )
    or (
      material_type = 'note'
      and external_url is null
      and storage_path is null
      and description is not null
      and btrim(description) <> ''
    )
    or (
      material_type in ('document', 'video')
      and storage_path is not null
      and external_url is null
    )
  )
);

create index study_materials_school_year_class_idx
  on public.study_materials (school_id, academic_year_id, class_id, section_id);
create index study_materials_school_subject_idx
  on public.study_materials (school_id, subject_id);
create index study_materials_school_teacher_idx
  on public.study_materials (school_id, teacher_id);
create index study_materials_school_published_idx
  on public.study_materials (school_id, published_at desc);

create trigger study_materials_set_updated_at
  before update on public.study_materials
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Permission helpers
-- ---------------------------------------------------------------------------

-- The signed-in user's active teacher record for a school, if any. A teacher
-- whose profile was deactivated loses authoring access immediately.
create or replace function public.current_teacher_id(target_school_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select t.id
  from public.teachers t
  join public.user_roles ur
    on ur.user_id = t.user_id
   and ur.school_id = t.school_id
   and ur.disabled_at is null
  join public.roles r
    on r.id = ur.role_id
   and r.key = 'teacher'
  where t.school_id = target_school_id
    and t.user_id = auth.uid()
    and t.status <> 'inactive'
  limit 1;
$$;

-- Any active teaching assignment for a class covers the whole class when the
-- assignment has no section, and one section when it does. Subject is not part
-- of this check: a subject teacher assigned to a class may read and add study
-- material for that class.
create or replace function public.current_teacher_has_assignment(
  target_school_id uuid,
  target_class_id uuid,
  target_section_id uuid,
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
    where tca.school_id = target_school_id
      and tca.teacher_id = public.current_teacher_id(target_school_id)
      and tca.class_id = target_class_id
      and tca.academic_year_id = target_academic_year_id
      and (
        tca.section_id is null
        or target_section_id is null
        or tca.section_id = target_section_id
      )
  );
$$;

revoke all on function public.current_teacher_id(uuid) from public;
revoke all on function public.current_teacher_has_assignment(uuid, uuid, uuid, uuid) from public;
grant execute on function public.current_teacher_id(uuid) to authenticated;
grant execute on function public.current_teacher_has_assignment(uuid, uuid, uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.study_materials enable row level security;

revoke all on public.study_materials from anon;
grant select, insert, update, delete on public.study_materials to authenticated;

-- Managers see everything, including drafts. Teachers see material for classes
-- they are assigned to plus their own drafts. Students and guardians only see
-- published material for the class/section the student is enrolled in.
drop policy if exists "study_materials_select_visible" on public.study_materials;
create policy "study_materials_select_visible"
  on public.study_materials for select to authenticated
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
        where se.school_id = study_materials.school_id
          and se.academic_year_id = study_materials.academic_year_id
          and se.class_id = study_materials.class_id
          and (
            study_materials.section_id is null
            or se.section_id = study_materials.section_id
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
         and se.academic_year_id = study_materials.academic_year_id
         and se.class_id = study_materials.class_id
         and (
           study_materials.section_id is null
           or se.section_id = study_materials.section_id
         )
        where sg.school_id = study_materials.school_id
          and se.status in ('enrolled', 'promoted', 'repeated')
      )
    )
  );

drop policy if exists "study_materials_insert_authorised" on public.study_materials;
create policy "study_materials_insert_authorised"
  on public.study_materials for insert to authenticated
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

drop policy if exists "study_materials_update_authorised" on public.study_materials;
create policy "study_materials_update_authorised"
  on public.study_materials for update to authenticated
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

drop policy if exists "study_materials_delete_authorised" on public.study_materials;
create policy "study_materials_delete_authorised"
  on public.study_materials for delete to authenticated
  using (
    public.can_manage_school(school_id)
    or teacher_id = public.current_teacher_id(school_id)
  );
