-- Student profile completion: identity, academic history and documents.
--
-- Student names live on the student record rather than on an auth user: a
-- learner can be enrolled before they are ever given a login, and a guardian
-- may manage that record on their behalf.

-- ---------------------------------------------------------------------------
-- Identity and contact details
-- ---------------------------------------------------------------------------

alter table public.students
  add column first_name text,
  add column last_name text,
  add column email text,
  add column phone text;

-- Backfill existing rows from the linked login profile when one exists.
update public.students s
set first_name = nullif(trim(p.first_name), ''),
    last_name = nullif(trim(p.last_name), '')
from public.user_profiles p
where p.user_id = s.user_id
  and s.first_name is null;

update public.students
set first_name = coalesce(first_name, 'Student'),
    last_name = coalesce(last_name, 'Record')
where first_name is null or last_name is null;

alter table public.students
  alter column first_name set not null,
  alter column last_name set not null;

alter table public.students
  add constraint students_name_not_blank check (
    length(trim(first_name)) > 0 and length(trim(last_name)) > 0
  );

create index students_name_search_idx
  on public.students (school_id, lower(first_name), lower(last_name))
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Academic history
-- ---------------------------------------------------------------------------

create type public.enrollment_status as enum (
  'enrolled',
  'promoted',
  'repeated',
  'completed',
  'transferred',
  'withdrawn'
);

create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null,
  academic_year_id uuid not null,
  class_id uuid not null,
  section_id uuid,
  status public.enrollment_status not null default 'enrolled',
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_enrollments_school_id_unique unique (school_id, id),
  constraint student_enrollments_student_year_unique unique (
    student_id,
    academic_year_id
  ),
  constraint student_enrollments_date_order check (
    end_date is null or start_date is null or start_date <= end_date
  ),
  constraint student_enrollments_student_school_fk foreign key (
    school_id,
    student_id
  ) references public.students (school_id, id) on delete cascade,
  constraint student_enrollments_year_school_fk foreign key (
    school_id,
    academic_year_id
  ) references public.academic_years (school_id, id) on delete restrict,
  constraint student_enrollments_class_school_fk foreign key (
    school_id,
    class_id
  ) references public.classes (school_id, id) on delete restrict,
  constraint student_enrollments_section_school_class_fk foreign key (
    school_id,
    class_id,
    section_id
  ) references public.sections (school_id, class_id, id) on delete restrict
);

create index student_enrollments_school_id_idx
  on public.student_enrollments (school_id);
create index student_enrollments_student_id_idx
  on public.student_enrollments (student_id);
create index student_enrollments_year_id_idx
  on public.student_enrollments (academic_year_id);

-- ---------------------------------------------------------------------------
-- Documents
-- ---------------------------------------------------------------------------

create type public.student_document_type as enum (
  'birth_certificate',
  'transfer_certificate',
  'identity',
  'medical',
  'report_card',
  'other'
);

create table public.student_documents (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null,
  title text not null check (length(trim(title)) > 0),
  document_type public.student_document_type not null default 'other',
  storage_path text not null check (length(trim(storage_path)) > 0),
  file_name text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  uploaded_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_documents_school_id_unique unique (school_id, id),
  constraint student_documents_school_path_unique unique (school_id, storage_path),
  constraint student_documents_student_school_fk foreign key (
    school_id,
    student_id
  ) references public.students (school_id, id) on delete cascade
);

create index student_documents_school_id_idx
  on public.student_documents (school_id);
create index student_documents_student_id_idx
  on public.student_documents (student_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger student_enrollments_set_updated_at
  before update on public.student_enrollments
  for each row execute function public.set_updated_at();

create trigger student_documents_set_updated_at
  before update on public.student_documents
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.student_enrollments enable row level security;
alter table public.student_documents enable row level security;

revoke all on public.student_enrollments from anon;
revoke all on public.student_documents from anon;
grant select, insert, update, delete on public.student_enrollments to authenticated;
grant select, insert, update, delete on public.student_documents to authenticated;

create policy "student_enrollments_select_visible"
  on public.student_enrollments for select to authenticated
  using (public.can_view_student(student_id));

create policy "student_enrollments_insert_managers"
  on public.student_enrollments for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "student_enrollments_update_managers"
  on public.student_enrollments for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "student_enrollments_delete_managers"
  on public.student_enrollments for delete to authenticated
  using (public.can_manage_school(school_id));

create policy "student_documents_select_visible"
  on public.student_documents for select to authenticated
  using (public.can_view_student(student_id));

create policy "student_documents_insert_managers"
  on public.student_documents for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "student_documents_update_managers"
  on public.student_documents for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "student_documents_delete_managers"
  on public.student_documents for delete to authenticated
  using (public.can_manage_school(school_id));

-- ---------------------------------------------------------------------------
-- Storage policies for the private student-documents bucket
--
-- Objects are stored at <school_id>/<student_id>/<file>. The folder names are
-- validated before they are cast to uuid so a malformed path cannot raise.
-- ---------------------------------------------------------------------------

create policy "student_documents_objects_select_visible"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and public.can_view_student(((storage.foldername(name))[2])::uuid)
  );

create policy "student_documents_objects_insert_managers"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and exists (
      select 1
      from public.students s
      where s.id = ((storage.foldername(name))[2])::uuid
        and s.school_id = ((storage.foldername(name))[1])::uuid
        and public.can_manage_school(s.school_id)
    )
  );

create policy "student_documents_objects_update_managers"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.can_manage_school(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.can_manage_school(((storage.foldername(name))[1])::uuid)
  );

create policy "student_documents_objects_delete_managers"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.can_manage_school(((storage.foldername(name))[1])::uuid)
  );
