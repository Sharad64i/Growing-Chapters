-- Local development seed.
--
-- This file is safe to run repeatedly with `supabase db reset`. It creates one
-- demo school and a small academic structure. It deliberately does NOT insert
-- into auth.users: create real accounts through Supabase Auth (dashboard or
-- Admin API) and then attach public.users rows via the on_auth_user_created
-- trigger. See docs/DATABASE.md.

-- Demo school -----------------------------------------------------------------

insert into public.schools (
  id, name, slug, short_name, email, phone, city, state, country, timezone, locale
)
values (
  '11111111-1111-4111-8111-111111111111',
  'Northfield International School',
  'northfield',
  'Northfield',
  'hello@northfield.example',
  '+91 80 5550 1200',
  'Bengaluru',
  'Karnataka',
  'India',
  'Asia/Kolkata',
  'en-IN'
)
on conflict (id) do nothing;

insert into public.academic_years (
  id, school_id, name, start_date, end_date, status, is_current
)
values (
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  '2026–27',
  '2026-08-01',
  '2027-06-30',
  'active',
  true
)
on conflict (id) do nothing;

insert into public.campuses (
  id, school_id, name, code, address_line1, city, state, postal_code, is_primary
)
values (
  '33333333-3333-4333-8333-333333333333',
  '11111111-1111-4111-8111-111111111111',
  'Riverside Campus',
  'RVS',
  '14 Riverside Walk',
  'Bengaluru',
  'Karnataka',
  '560001',
  true
)
on conflict (id) do nothing;

-- Classes 1–12 ---------------------------------------------------------------

insert into public.classes (id, school_id, campus_id, name, level, code)
values
  ('40000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 1', 1, 'C01'),
  ('40000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 2', 2, 'C02'),
  ('40000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 3', 3, 'C03'),
  ('40000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 4', 4, 'C04'),
  ('40000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 5', 5, 'C05'),
  ('40000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 6', 6, 'C06'),
  ('40000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 7', 7, 'C07'),
  ('40000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 8', 8, 'C08'),
  ('40000000-0000-4000-8000-000000000009', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 9', 9, 'C09'),
  ('40000000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 10', 10, 'C10'),
  ('40000000-0000-4000-8000-000000000011', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 11', 11, 'C11'),
  ('40000000-0000-4000-8000-000000000012', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Class 12', 12, 'C12')
on conflict (id) do nothing;

insert into public.sections (
  school_id, class_id, academic_year_id, name, capacity, room
)
select
  c.school_id,
  c.id,
  '22222222-2222-4222-8222-222222222222',
  s.name,
  30,
  'Room ' || c.level || s.name
from public.classes c
cross join (values ('A'), ('B'), ('C')) as s(name)
where c.school_id = '11111111-1111-4111-8111-111111111111'
on conflict (class_id, academic_year_id, name) do nothing;

-- Subjects -------------------------------------------------------------------

insert into public.subjects (id, school_id, code, name, is_elective)
values
  ('60000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'ENG', 'English', false),
  ('60000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'MAT', 'Mathematics', false),
  ('60000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'SCI', 'Science', false),
  ('60000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'SOC', 'Social Studies', false),
  ('60000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'FRE', 'French', true),
  ('60000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'CSC', 'Computer Science', true),
  ('60000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'PE', 'Physical Education', false),
  ('60000000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', 'ART', 'Art', true)
on conflict (id) do nothing;

-- Demo people (no auth accounts) --------------------------------------------

insert into public.teachers (
  id, school_id, employee_number, joined_on, qualification, specialization, status
)
values (
  'a0000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'NIS-T-014',
  '2021-06-01',
  'MSc Mathematics, BEd',
  'Mathematics',
  'active'
)
on conflict (id) do nothing;

insert into public.students (
  id, school_id, admission_number, admission_date, date_of_birth, gender,
  class_id, section_id, status, emergency_contact_name, emergency_contact_phone
)
select
  '70000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'NIS-2026-0101',
  '2026-08-01',
  '2013-04-12',
  'female',
  c.id,
  s.id,
  'active',
  'Priya Sharma',
  '+91 98450 11001'
from public.classes c
join public.sections s
  on s.class_id = c.id
 and s.name = 'B'
 and s.academic_year_id = '22222222-2222-4222-8222-222222222222'
where c.school_id = '11111111-1111-4111-8111-111111111111'
  and c.level = 8
on conflict (id) do nothing;

insert into public.students (
  id, school_id, admission_number, admission_date, date_of_birth, gender,
  class_id, section_id, status, emergency_contact_name, emergency_contact_phone
)
select
  '70000000-0000-4000-8000-000000000002',
  '11111111-1111-4111-8111-111111111111',
  'NIS-2026-0102',
  '2026-08-01',
  '2014-01-23',
  'male',
  c.id,
  s.id,
  'active',
  'Rohan Patel',
  '+91 98450 11002'
from public.classes c
join public.sections s
  on s.class_id = c.id
 and s.name = 'A'
 and s.academic_year_id = '22222222-2222-4222-8222-222222222222'
where c.school_id = '11111111-1111-4111-8111-111111111111'
  and c.level = 7
on conflict (id) do nothing;

insert into public.students (
  id, school_id, admission_number, admission_date, date_of_birth, gender,
  class_id, section_id, status, emergency_contact_name, emergency_contact_phone
)
select
  '70000000-0000-4000-8000-000000000003',
  '11111111-1111-4111-8111-111111111111',
  'NIS-2026-0103',
  '2026-08-01',
  '2010-09-05',
  'female',
  c.id,
  s.id,
  'active',
  'Elena Reyes',
  '+91 98450 11003'
from public.classes c
join public.sections s
  on s.class_id = c.id
 and s.name = 'C'
 and s.academic_year_id = '22222222-2222-4222-8222-222222222222'
where c.school_id = '11111111-1111-4111-8111-111111111111'
  and c.level = 11
on conflict (id) do nothing;

insert into public.guardians (
  id, school_id, first_name, last_name, email, phone
)
values
  ('80000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Priya', 'Sharma', 'priya.sharma@example.com', '+91 98450 11001'),
  ('80000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'Rohan', 'Patel', 'rohan.patel@example.com', '+91 98450 11002'),
  ('80000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'Elena', 'Reyes', 'elena.reyes@example.com', '+91 98450 11003')
on conflict (id) do nothing;

insert into public.student_guardians (
  id, school_id, student_id, guardian_id, relationship, is_primary, is_emergency_contact
)
values
  ('90000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '70000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000001', 'mother', true, true),
  ('90000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '70000000-0000-4000-8000-000000000002', '80000000-0000-4000-8000-000000000002', 'father', true, true),
  ('90000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', '70000000-0000-4000-8000-000000000003', '80000000-0000-4000-8000-000000000003', 'mother', true, true)
on conflict (id) do nothing;
