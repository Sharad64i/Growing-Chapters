-- Parent portal foundation: announcements, communication, and
-- student-visible progress records (attendance/results/feedback).
-- Sensitive wellbeing/counselling/safety records are intentionally excluded.

-- ---------------------------------------------------------------------------
-- Announcements
-- ---------------------------------------------------------------------------

create table public.school_announcements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  title text not null,
  body text not null,
  audience text not null default 'all',
  published_at timestamptz not null default now(),
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_announcements_audience_check check (
    audience in ('all', 'parents', 'students', 'staff')
  )
);

create index school_announcements_school_published_idx
  on public.school_announcements (school_id, published_at desc);

-- ---------------------------------------------------------------------------
-- Parent-teacher communication foundation
-- ---------------------------------------------------------------------------

create table public.parent_messages (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid,
  guardian_id uuid,
  sender_user_id uuid references public.users (id) on delete set null,
  sender_role text not null default 'school',
  subject text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint parent_messages_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint parent_messages_guardian_school_fk
    foreign key (school_id, guardian_id)
    references public.guardians (school_id, id) on delete cascade,
  constraint parent_messages_sender_role_check check (
    sender_role in ('school', 'teacher', 'parent', 'administrator')
  )
);

create index parent_messages_school_student_idx
  on public.parent_messages (school_id, student_id, created_at desc);
create index parent_messages_school_guardian_idx
  on public.parent_messages (school_id, guardian_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Attendance records (visible to guardians for linked students)
-- ---------------------------------------------------------------------------

create table public.student_attendance (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null,
  attendance_date date not null,
  status text not null,
  note text,
  recorded_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_attendance_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint student_attendance_status_check check (
    status in ('present', 'absent', 'late', 'excused')
  ),
  constraint student_attendance_unique unique (student_id, attendance_date)
);

create index student_attendance_school_student_date_idx
  on public.student_attendance (school_id, student_id, attendance_date desc);

-- ---------------------------------------------------------------------------
-- Results / marks (visible to guardians for linked students)
-- ---------------------------------------------------------------------------

create table public.student_results (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null,
  academic_year_id uuid,
  subject_name text not null,
  term text,
  assessment_name text not null,
  score numeric(5,2),
  max_score numeric(5,2),
  grade text,
  remarks text,
  recorded_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_results_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint student_results_year_school_fk
    foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete set null
);

create index student_results_school_student_idx
  on public.student_results (school_id, student_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Teacher feedback / academic reports (non-sensitive)
-- ---------------------------------------------------------------------------

create table public.student_feedback (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null,
  teacher_name text,
  category text not null default 'general',
  title text not null,
  body text not null,
  visible_to_parent boolean not null default true,
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_feedback_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint student_feedback_category_check check (
    category in ('general', 'academic', 'attendance', 'behaviour', 'report')
  )
);

create index student_feedback_school_student_idx
  on public.student_feedback (school_id, student_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Assignment visibility (minimal read model for parent portal)
-- ---------------------------------------------------------------------------

create table public.student_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid,
  class_id uuid,
  title text not null,
  subject_name text,
  description text,
  due_date date,
  status text not null default 'assigned',
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_assignments_student_school_fk
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint student_assignments_class_school_fk
    foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete cascade,
  constraint student_assignments_status_check check (
    status in ('assigned', 'submitted', 'reviewed', 'overdue')
  )
);

create index student_assignments_school_student_idx
  on public.student_assignments (school_id, student_id, due_date desc);
create index student_assignments_school_class_idx
  on public.student_assignments (school_id, class_id, due_date desc);

create trigger student_assignments_set_updated_at
  before update on public.student_assignments
  for each row execute function public.set_updated_at();

alter table public.student_assignments enable row level security;
revoke all on public.student_assignments from anon;
grant select, insert, update, delete on public.student_assignments to authenticated;

create policy "student_assignments_select_visible"
  on public.student_assignments for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.has_school_role(school_id, array['teacher','counsellor','school_admin','principal']::text[])
    or (student_id is not null and public.can_view_student(student_id))
    or (
      student_id is null and class_id is not null and exists (
        select 1 from public.students s
        where s.class_id = student_assignments.class_id
          and s.school_id = student_assignments.school_id
          and public.can_view_student(s.id)
      )
    )
  );

create policy "student_assignments_manage_staff"
  on public.student_assignments for all to authenticated
  using (public.can_manage_school(school_id) or public.has_school_role(school_id, array['teacher']::text[]))
  with check (public.can_manage_school(school_id) or public.has_school_role(school_id, array['teacher']::text[]));

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger school_announcements_set_updated_at
  before update on public.school_announcements
  for each row execute function public.set_updated_at();

create trigger parent_messages_set_updated_at
  before update on public.parent_messages
  for each row execute function public.set_updated_at();

create trigger student_attendance_set_updated_at
  before update on public.student_attendance
  for each row execute function public.set_updated_at();

create trigger student_results_set_updated_at
  before update on public.student_results
  for each row execute function public.set_updated_at();

create trigger student_feedback_set_updated_at
  before update on public.student_feedback
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.school_announcements enable row level security;
alter table public.parent_messages enable row level security;
alter table public.student_attendance enable row level security;
alter table public.student_results enable row level security;
alter table public.student_feedback enable row level security;

revoke all on public.school_announcements from anon;
revoke all on public.parent_messages from anon;
revoke all on public.student_attendance from anon;
revoke all on public.student_results from anon;
revoke all on public.student_feedback from anon;

grant select, insert, update, delete on public.school_announcements to authenticated;
grant select, insert, update, delete on public.parent_messages to authenticated;
grant select, insert, update, delete on public.student_attendance to authenticated;
grant select, insert, update, delete on public.student_results to authenticated;
grant select, insert, update, delete on public.student_feedback to authenticated;

-- Announcements: school members can read, managers can manage.
create policy "school_announcements_select_members"
  on public.school_announcements for select to authenticated
  using (public.is_school_member(school_id) or public.current_user_is_platform_admin());

create policy "school_announcements_insert_managers"
  on public.school_announcements for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "school_announcements_update_managers"
  on public.school_announcements for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "school_announcements_delete_managers"
  on public.school_announcements for delete to authenticated
  using (public.can_manage_school(school_id));

-- Messages: guardian can read own messages; staff/managers can read/manage school messages.
create policy "parent_messages_select_visible"
  on public.parent_messages for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.has_school_role(school_id, array['teacher','counsellor','school_admin','principal']::text[])
    or (
      guardian_id is not null and exists (
        select 1 from public.guardians g
        where g.id = parent_messages.guardian_id
          and g.user_id = auth.uid()
      )
    )
    or (
      student_id is not null and public.is_guardian_of_student(student_id)
    )
  );

create policy "parent_messages_insert_staff_or_guardian"
  on public.parent_messages for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or public.has_school_role(school_id, array['teacher','counsellor']::text[])
    or (
      guardian_id is not null
      and exists (
        select 1 from public.guardians g
        where g.id = guardian_id
          and g.user_id = auth.uid()
          and g.school_id = school_id
      )
      and (student_id is null or public.is_guardian_of_student(student_id))
    )
  );

-- Attendance/results/feedback: visible through can_view_student (includes guardians).
create policy "student_attendance_select_visible"
  on public.student_attendance for select to authenticated
  using (public.can_view_student(student_id));

create policy "student_attendance_manage_staff"
  on public.student_attendance for all to authenticated
  using (public.can_manage_school(school_id) or public.has_school_role(school_id, array['teacher']::text[]))
  with check (public.can_manage_school(school_id) or public.has_school_role(school_id, array['teacher']::text[]));

create policy "student_results_select_visible"
  on public.student_results for select to authenticated
  using (public.can_view_student(student_id));

create policy "student_results_manage_staff"
  on public.student_results for all to authenticated
  using (public.can_manage_school(school_id) or public.has_school_role(school_id, array['teacher']::text[]))
  with check (public.can_manage_school(school_id) or public.has_school_role(school_id, array['teacher']::text[]));

create policy "student_feedback_select_visible"
  on public.student_feedback for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.has_school_role(school_id, array['teacher','counsellor','school_admin','principal']::text[])
    or (
      visible_to_parent = true
      and (
        public.is_guardian_of_student(student_id)
        or exists (
          select 1 from public.students s
          where s.id = student_feedback.student_id
            and s.user_id = auth.uid()
        )
      )
    )
  );

create policy "student_feedback_manage_staff"
  on public.student_feedback for all to authenticated
  using (public.can_manage_school(school_id) or public.has_school_role(school_id, array['teacher','counsellor']::text[]))
  with check (public.can_manage_school(school_id) or public.has_school_role(school_id, array['teacher','counsellor']::text[]));
