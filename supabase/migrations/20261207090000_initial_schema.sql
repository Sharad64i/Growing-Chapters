-- Next Chapter — initial schema
-- Every school-owned table carries school_id. Composite foreign keys keep
-- related records inside the same tenant, and RLS policies live in the next
-- migration.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.academic_year_status as enum (
  'planned',
  'active',
  'completed',
  'archived'
);

create type public.student_status as enum (
  'active',
  'graduated',
  'transferred',
  'withdrawn',
  'suspended'
);

create type public.teacher_status as enum (
  'active',
  'on_leave',
  'inactive'
);

create type public.guardian_relationship as enum (
  'mother',
  'father',
  'guardian',
  'grandparent',
  'sibling',
  'other'
);

create type public.gender as enum (
  'male',
  'female',
  'non_binary',
  'other',
  'prefer_not_to_say'
);

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tenancy root
-- ---------------------------------------------------------------------------

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  short_name text,
  email text,
  phone text,
  website text,
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  postal_code text,
  country text not null default 'India',
  timezone text not null default 'Asia/Kolkata',
  locale text not null default 'en-IN',
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.schools is
  'Tenant root. Every school-owned record references this table.';

-- ---------------------------------------------------------------------------
-- Identity and roles
-- ---------------------------------------------------------------------------

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  phone text,
  is_active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index users_email_lower_idx on public.users (lower(email));

create table public.user_profiles (
  user_id uuid primary key references public.users (id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  display_name text,
  date_of_birth date,
  gender public.gender,
  avatar_url text,
  bio text,
  locale text,
  timezone text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_]*$'),
  name text not null,
  description text,
  is_system boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,
  school_id uuid references public.schools (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index user_roles_unique_school_idx
  on public.user_roles (user_id, role_id, school_id)
  where school_id is not null;

create unique index user_roles_unique_platform_idx
  on public.user_roles (user_id, role_id)
  where school_id is null;

create index user_roles_user_id_idx on public.user_roles (user_id);
create index user_roles_school_id_idx on public.user_roles (school_id);
create index user_roles_role_id_idx on public.user_roles (role_id);

insert into public.roles (key, name, description, is_system)
values
  ('platform_admin', 'Platform Administrator', 'Manages the Next Chapter platform across schools.', true),
  ('school_admin', 'School Administrator', 'Manages school operations, people and settings.', true),
  ('principal', 'Principal', 'Academic leadership and whole-school oversight.', true),
  ('teacher', 'Teacher', 'Teaching, assessment and student support.', true),
  ('student', 'Student', 'Learner access to their own journey.', true),
  ('parent', 'Parent or Guardian', 'Family access to their child''s progress.', true),
  ('counsellor', 'Counsellor', 'Pastoral care, wellbeing and guidance.', true),
  ('accountant', 'Accountant', 'Fees and financial operations.', true)
on conflict (key) do update
set name = excluded.name,
    description = excluded.description;

-- ---------------------------------------------------------------------------
-- School structure
-- ---------------------------------------------------------------------------

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  name text not null,
  start_date date not null,
  end_date date not null,
  status public.academic_year_status not null default 'planned',
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academic_years_date_order check (start_date < end_date),
  constraint academic_years_school_id_unique unique (school_id, id),
  constraint academic_years_school_name_unique unique (school_id, name)
);

create unique index academic_years_one_current_idx
  on public.academic_years (school_id)
  where is_current;

create index academic_years_school_id_idx on public.academic_years (school_id);

create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  name text not null,
  code text not null,
  address_line1 text,
  city text,
  state text,
  postal_code text,
  phone text,
  email text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint campuses_school_id_unique unique (school_id, id),
  constraint campuses_school_code_unique unique (school_id, code)
);

create index campuses_school_id_idx on public.campuses (school_id);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  campus_id uuid,
  name text not null,
  level smallint not null check (level between 1 and 12),
  code text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint classes_school_id_unique unique (school_id, id),
  constraint classes_school_level_name_unique unique (school_id, level, name),
  constraint classes_campus_school_fk foreign key (school_id, campus_id)
    references public.campuses (school_id, id) on delete restrict
);

create unique index classes_school_code_idx
  on public.classes (school_id, code)
  where code is not null;

create index classes_school_id_idx on public.classes (school_id);
create index classes_campus_id_idx on public.classes (campus_id);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  class_id uuid not null,
  academic_year_id uuid not null,
  name text not null,
  capacity smallint check (capacity is null or capacity > 0),
  room text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sections_school_id_unique unique (school_id, id),
  constraint sections_school_class_id_unique unique (school_id, class_id, id),
  constraint sections_class_year_name_unique unique (class_id, academic_year_id, name),
  constraint sections_class_school_fk foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete cascade,
  constraint sections_year_school_fk foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete cascade
);

create index sections_school_id_idx on public.sections (school_id);
create index sections_class_id_idx on public.sections (class_id);
create index sections_academic_year_id_idx on public.sections (academic_year_id);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  is_elective boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subjects_school_code_unique unique (school_id, code),
  constraint subjects_school_name_unique unique (school_id, name)
);

create index subjects_school_id_idx on public.subjects (school_id);

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  user_id uuid references public.users (id) on delete set null,
  admission_number text not null,
  admission_date date not null,
  date_of_birth date not null,
  gender public.gender not null,
  class_id uuid,
  section_id uuid,
  status public.student_status not null default 'active',
  blood_group text,
  address text,
  emergency_contact_name text,
  emergency_contact_phone text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint students_school_id_unique unique (school_id, id),
  constraint students_school_admission_unique unique (school_id, admission_number),
  constraint students_section_requires_class check (
    section_id is null or class_id is not null
  ),
  constraint students_class_school_fk foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete restrict,
  constraint students_section_school_class_fk foreign key (school_id, class_id, section_id)
    references public.sections (school_id, class_id, id) on delete restrict
);

create unique index students_school_user_idx
  on public.students (school_id, user_id)
  where user_id is not null;

create index students_school_id_idx on public.students (school_id);
create index students_class_id_idx on public.students (class_id);
create index students_section_id_idx on public.students (section_id);
create index students_user_id_idx on public.students (user_id);
create index students_status_idx on public.students (school_id, status)
  where deleted_at is null;

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  user_id uuid references public.users (id) on delete set null,
  employee_number text not null,
  joined_on date not null,
  qualification text,
  specialization text,
  status public.teacher_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teachers_school_id_unique unique (school_id, id),
  constraint teachers_school_employee_unique unique (school_id, employee_number)
);

create unique index teachers_school_user_idx
  on public.teachers (school_id, user_id)
  where user_id is not null;

create index teachers_school_id_idx on public.teachers (school_id);
create index teachers_user_id_idx on public.teachers (user_id);

create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  user_id uuid references public.users (id) on delete set null,
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  occupation text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint guardians_school_id_unique unique (school_id, id)
);

create index guardians_school_id_idx on public.guardians (school_id);
create index guardians_user_id_idx on public.guardians (user_id);
create index guardians_email_idx on public.guardians (lower(email))
  where email is not null;

create table public.student_guardians (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null,
  guardian_id uuid not null,
  relationship public.guardian_relationship not null,
  is_primary boolean not null default false,
  is_emergency_contact boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_guardians_student_guardian_unique unique (student_id, guardian_id),
  constraint student_guardians_student_school_fk foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint student_guardians_guardian_school_fk foreign key (school_id, guardian_id)
    references public.guardians (school_id, id) on delete cascade
);

create unique index student_guardians_one_primary_idx
  on public.student_guardians (student_id)
  where is_primary;

create index student_guardians_school_id_idx on public.student_guardians (school_id);
create index student_guardians_student_id_idx on public.student_guardians (student_id);
create index student_guardians_guardian_id_idx on public.student_guardians (guardian_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'schools',
    'users',
    'user_profiles',
    'roles',
    'user_roles',
    'academic_years',
    'campuses',
    'classes',
    'sections',
    'subjects',
    'students',
    'teachers',
    'guardians',
    'student_guardians'
  ]
  loop
    execute format(
      'create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name,
      table_name
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Auth sync
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.users (id, email)
  values (
    new.id,
    coalesce(new.email, new.id::text || '@placeholder.invalid')
  )
  on conflict (id) do nothing;

  insert into public.user_profiles (
    user_id,
    first_name,
    last_name,
    display_name,
    avatar_url
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.handle_new_user() from public;
revoke all on function public.set_updated_at() from public;
