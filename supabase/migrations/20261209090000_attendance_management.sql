-- Goal 7 (part 1): attendance management.
--
-- Attendance is modelled as a session (class + section + academic year + date +
-- label) with one record per enrolled student. Existing student_attendance rows
-- are kept and attached to a generated session where possible. Corrections are
-- written to an append-only history table by a trigger.

-- ---------------------------------------------------------------------------
-- Attendance sessions
-- ---------------------------------------------------------------------------

create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  academic_year_id uuid not null,
  class_id uuid not null,
  section_id uuid,
  attendance_date date not null,
  session_label text not null default 'Daily',
  status text not null default 'draft',
  notes text,
  created_by uuid references public.users (id) on delete set null,
  updated_by uuid references public.users (id) on delete set null,
  submitted_by uuid references public.users (id) on delete set null,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_sessions_school_id_unique unique (school_id, id),
  constraint attendance_sessions_year_school_fk foreign key (school_id, academic_year_id)
    references public.academic_years (school_id, id) on delete restrict,
  constraint attendance_sessions_class_school_fk foreign key (school_id, class_id)
    references public.classes (school_id, id) on delete restrict,
  constraint attendance_sessions_section_school_class_fk foreign key (school_id, class_id, section_id)
    references public.sections (school_id, class_id, id) on delete restrict,
  constraint attendance_sessions_status_check check (status in ('draft', 'submitted')),
  constraint attendance_sessions_unique unique nulls not distinct (
    school_id,
    class_id,
    section_id,
    academic_year_id,
    attendance_date,
    session_label
  )
);

create index if not exists attendance_sessions_school_date_idx
  on public.attendance_sessions (school_id, attendance_date desc);

create index if not exists attendance_sessions_school_class_date_idx
  on public.attendance_sessions (school_id, class_id, section_id, attendance_date desc);

create trigger attendance_sessions_set_updated_at
  before update on public.attendance_sessions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Explicit session-level teaching authorisation
--
-- Class teachers are authorised implicitly through is_class_teacher
-- assignments. Subject teachers only gain access when a school administrator
-- explicitly grants it for a specific session.
-- ---------------------------------------------------------------------------

create table if not exists public.attendance_session_teachers (
  session_id uuid not null,
  teacher_id uuid not null,
  school_id uuid not null references public.schools (id) on delete cascade,
  granted_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (session_id, teacher_id),
  constraint attendance_session_teachers_session_fk
    foreign key (school_id, session_id)
    references public.attendance_sessions (school_id, id) on delete cascade,
  constraint attendance_session_teachers_teacher_fk
    foreign key (school_id, teacher_id)
    references public.teachers (school_id, id) on delete cascade
);

create index if not exists attendance_session_teachers_teacher_idx
  on public.attendance_session_teachers (school_id, teacher_id);

-- ---------------------------------------------------------------------------
-- Extend student attendance rows
-- ---------------------------------------------------------------------------

alter table public.student_attendance
  add column if not exists session_id uuid,
  add column if not exists updated_by uuid references public.users (id) on delete set null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'student_attendance_session_school_fk'
  ) then
    alter table public.student_attendance
      add constraint student_attendance_session_school_fk
      foreign key (school_id, session_id)
      references public.attendance_sessions (school_id, id) on delete restrict;
  end if;
end $$;

-- Backfill legacy rows into generated sessions where the student placement and
-- academic year are known. Rows that cannot be attached keep a null session_id
-- and remain readable through the legacy policy branch.
do $$
declare
  row record;
  target_year uuid;
  target_session uuid;
begin
  for row in
    select
      sa.id,
      sa.school_id,
      sa.student_id,
      sa.attendance_date,
      s.class_id,
      s.section_id
    from public.student_attendance sa
    join public.students s
      on s.id = sa.student_id
     and s.school_id = sa.school_id
    where sa.session_id is null
      and s.class_id is not null
  loop
    select ay.id
      into target_year
    from public.academic_years ay
    where ay.school_id = row.school_id
    order by ay.is_current desc, ay.start_date desc
    limit 1;

    if target_year is not null then
      select ses.id
        into target_session
      from public.attendance_sessions ses
      where ses.school_id = row.school_id
        and ses.class_id = row.class_id
        and ses.section_id is not distinct from row.section_id
        and ses.academic_year_id = target_year
        and ses.attendance_date = row.attendance_date
        and ses.session_label = 'Daily'
      limit 1;

      if target_session is null then
        insert into public.attendance_sessions (
          school_id,
          academic_year_id,
          class_id,
          section_id,
          attendance_date,
          session_label,
          status,
          submitted_at
        )
        values (
          row.school_id,
          target_year,
          row.class_id,
          row.section_id,
          row.attendance_date,
          'Daily',
          'submitted',
          now()
        )
        returning id into target_session;
      end if;

      update public.student_attendance
      set session_id = target_session
      where id = row.id;
    end if;
  end loop;
end $$;

-- Status now includes "not_marked". It is deliberately never treated as absent
-- by the application summaries.
alter table public.student_attendance
  drop constraint if exists student_attendance_status_check;

alter table public.student_attendance
  add constraint student_attendance_status_check check (
    status in ('present', 'absent', 'late', 'excused', 'not_marked')
  );

alter table public.student_attendance
  alter column status set default 'not_marked';

-- One row per student and session. Legacy rows without a session keep the old
-- per-day uniqueness so they cannot be duplicated either.
alter table public.student_attendance
  drop constraint if exists student_attendance_unique;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'student_attendance_session_student_unique'
  ) then
    alter table public.student_attendance
      add constraint student_attendance_session_student_unique unique (session_id, student_id);
  end if;
end $$;

create unique index if not exists student_attendance_legacy_unique_idx
  on public.student_attendance (student_id, attendance_date)
  where session_id is null;

create index if not exists student_attendance_session_idx
  on public.student_attendance (session_id);

create index if not exists student_attendance_school_date_idx
  on public.student_attendance (school_id, attendance_date desc);

-- ---------------------------------------------------------------------------
-- Attendance audit history
-- ---------------------------------------------------------------------------

create table if not exists public.student_attendance_history (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  attendance_id uuid,
  session_id uuid,
  student_id uuid not null,
  attendance_date date not null,
  action text not null,
  previous_status text,
  new_status text,
  previous_note text,
  new_note text,
  changed_by uuid references public.users (id) on delete set null,
  changed_at timestamptz not null default now(),
  constraint student_attendance_history_action_check check (
    action in ('create', 'update', 'delete')
  )
);

create index if not exists student_attendance_history_student_idx
  on public.student_attendance_history (school_id, student_id, changed_at desc);

create index if not exists student_attendance_history_attendance_idx
  on public.student_attendance_history (attendance_id);

-- ---------------------------------------------------------------------------
-- Validation + audit triggers
-- ---------------------------------------------------------------------------

create or replace function public.validate_student_attendance()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  session_row record;
  student_row record;
  is_enrolled boolean;
begin
  if new.session_id is null then
    select * into student_row
    from public.students
    where id = new.student_id;

    if not found or student_row.school_id <> new.school_id then
      raise exception 'Attendance student does not belong to the school';
    end if;

    return new;
  end if;

  select * into session_row
  from public.attendance_sessions
  where id = new.session_id;

  if not found then
    raise exception 'Attendance session not found';
  end if;

  select school_id, class_id, section_id into student_row
  from public.students
  where id = new.student_id
    and deleted_at is null;

  if not found or student_row.school_id <> session_row.school_id then
    raise exception 'Attendance student does not belong to the session school';
  end if;

  if student_row.class_id is distinct from session_row.class_id
     or (session_row.section_id is not null and student_row.section_id is distinct from session_row.section_id) then
    select exists (
      select 1
      from public.student_enrollments e
      where e.school_id = session_row.school_id
        and e.student_id = new.student_id
        and e.academic_year_id = session_row.academic_year_id
        and e.class_id = session_row.class_id
        and (session_row.section_id is null or e.section_id = session_row.section_id)
        and e.status in ('enrolled', 'promoted', 'repeated')
    )
    into is_enrolled;

    if not is_enrolled then
      raise exception 'Student is not enrolled in the attendance session class and section';
    end if;
  end if;

  new.school_id := session_row.school_id;
  new.attendance_date := session_row.attendance_date;

  return new;
end;
$$;

create or replace function public.log_student_attendance_history()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.student_attendance_history (
      school_id,
      attendance_id,
      session_id,
      student_id,
      attendance_date,
      action,
      previous_status,
      new_status,
      previous_note,
      new_note,
      changed_by
    )
    values (
      new.school_id,
      new.id,
      new.session_id,
      new.student_id,
      new.attendance_date,
      'create',
      null,
      new.status,
      null,
      new.note,
      coalesce(auth.uid(), new.recorded_by, new.updated_by)
    );

    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.status is distinct from new.status or old.note is distinct from new.note then
      insert into public.student_attendance_history (
        school_id,
        attendance_id,
        session_id,
        student_id,
        attendance_date,
        action,
        previous_status,
        new_status,
        previous_note,
        new_note,
        changed_by
      )
      values (
        new.school_id,
        new.id,
        new.session_id,
        new.student_id,
        new.attendance_date,
        'update',
        old.status,
        new.status,
        old.note,
        new.note,
        coalesce(auth.uid(), new.updated_by, new.recorded_by)
      );
    end if;

    return new;
  end if;

  if tg_op = 'DELETE' then
    insert into public.student_attendance_history (
      school_id,
      attendance_id,
      session_id,
      student_id,
      attendance_date,
      action,
      previous_status,
      new_status,
      previous_note,
      new_note,
      changed_by
    )
    values (
      old.school_id,
      old.id,
      old.session_id,
      old.student_id,
      old.attendance_date,
      'delete',
      old.status,
      null,
      old.note,
      null,
      coalesce(auth.uid(), old.updated_by, old.recorded_by)
    );

    return old;
  end if;

  return null;
end;
$$;

drop trigger if exists student_attendance_validate on public.student_attendance;
create trigger student_attendance_validate
  before insert or update on public.student_attendance
  for each row execute function public.validate_student_attendance();

drop trigger if exists student_attendance_audit on public.student_attendance;
create trigger student_attendance_audit
  after insert or update or delete on public.student_attendance
  for each row execute function public.log_student_attendance_history();

-- ---------------------------------------------------------------------------
-- Permission helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_class_teacher_for_class(
  target_school_id uuid,
  target_class_id uuid,
  target_section_id uuid,
  target_year_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.teachers t
    join public.user_roles ur
      on ur.user_id = t.user_id
     and ur.school_id = t.school_id
     and ur.disabled_at is null
    join public.roles r
      on r.id = ur.role_id
     and r.key = 'teacher'
    join public.teacher_class_assignments tca
      on tca.school_id = t.school_id
     and tca.teacher_id = t.id
     and tca.class_id = target_class_id
     and tca.academic_year_id = target_year_id
     and tca.is_class_teacher
     and (
       target_section_id is null
       or tca.section_id is null
       or tca.section_id = target_section_id
     )
    where t.school_id = target_school_id
      and t.user_id = auth.uid()
      and t.status <> 'inactive'
  );
$$;

create or replace function public.is_attendance_session_teacher(target_session_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.attendance_sessions ses
    where ses.id = target_session_id
      and (
        public.is_class_teacher_for_class(
          ses.school_id,
          ses.class_id,
          ses.section_id,
          ses.academic_year_id
        )
        or exists (
          select 1
          from public.attendance_session_teachers ast
          join public.teachers t
            on t.id = ast.teacher_id
           and t.school_id = ast.school_id
          join public.user_roles ur
            on ur.user_id = t.user_id
           and ur.school_id = t.school_id
           and ur.disabled_at is null
          join public.roles r
            on r.id = ur.role_id
           and r.key = 'teacher'
          where ast.session_id = ses.id
            and t.user_id = auth.uid()
            and t.status <> 'inactive'
        )
      )
  );
$$;

create or replace function public.can_manage_attendance_session(target_session_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.attendance_sessions ses
    where ses.id = target_session_id
      and (
        public.can_manage_school(ses.school_id)
        or public.is_attendance_session_teacher(ses.id)
      )
  );
$$;

revoke all on function public.is_class_teacher_for_class(uuid, uuid, uuid, uuid) from public;
revoke all on function public.is_attendance_session_teacher(uuid) from public;
revoke all on function public.can_manage_attendance_session(uuid) from public;
grant execute on function public.is_class_teacher_for_class(uuid, uuid, uuid, uuid) to authenticated;
grant execute on function public.is_attendance_session_teacher(uuid) to authenticated;
grant execute on function public.can_manage_attendance_session(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.attendance_sessions enable row level security;
alter table public.attendance_session_teachers enable row level security;
alter table public.student_attendance_history enable row level security;

revoke all on public.attendance_sessions from anon;
revoke all on public.attendance_session_teachers from anon;
revoke all on public.student_attendance_history from anon;

grant select, insert, update, delete on public.attendance_sessions to authenticated;
grant select, insert, update, delete on public.attendance_session_teachers to authenticated;
grant select on public.student_attendance_history to authenticated;

drop policy if exists "attendance_sessions_select_visible" on public.attendance_sessions;
create policy "attendance_sessions_select_visible"
  on public.attendance_sessions for select to authenticated
  using (
    public.can_manage_school(school_id)
    or public.is_attendance_session_teacher(id)
  );

drop policy if exists "attendance_sessions_insert_class_teacher" on public.attendance_sessions;
create policy "attendance_sessions_insert_class_teacher"
  on public.attendance_sessions for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or public.is_class_teacher_for_class(
      school_id,
      class_id,
      section_id,
      academic_year_id
    )
  );

drop policy if exists "attendance_sessions_update_authorised" on public.attendance_sessions;
create policy "attendance_sessions_update_authorised"
  on public.attendance_sessions for update to authenticated
  using (public.can_manage_attendance_session(id))
  with check (public.can_manage_attendance_session(id));

drop policy if exists "attendance_sessions_delete_managers" on public.attendance_sessions;
create policy "attendance_sessions_delete_managers"
  on public.attendance_sessions for delete to authenticated
  using (public.can_manage_school(school_id));

drop policy if exists "attendance_session_teachers_select_visible" on public.attendance_session_teachers;
create policy "attendance_session_teachers_select_visible"
  on public.attendance_session_teachers for select to authenticated
  using (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.teachers t
      where t.id = attendance_session_teachers.teacher_id
        and t.school_id = attendance_session_teachers.school_id
        and t.user_id = auth.uid()
    )
  );

drop policy if exists "attendance_session_teachers_manage_managers" on public.attendance_session_teachers;
create policy "attendance_session_teachers_manage_managers"
  on public.attendance_session_teachers for all to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

-- Attendance records: students/parents see their own or verified linked rows;
-- class teachers and explicitly authorised session teachers manage them.
drop policy if exists "student_attendance_select_visible" on public.student_attendance;
create policy "student_attendance_select_visible"
  on public.student_attendance for select to authenticated
  using (
    public.can_manage_school(school_id)
    or exists (
      select 1
      from public.students s
      where s.id = student_attendance.student_id
        and (
          s.user_id = auth.uid()
          or public.is_guardian_of_student(s.id)
        )
    )
    or (
      session_id is not null
      and public.is_attendance_session_teacher(session_id)
    )
    or (
      session_id is null
      and public.can_view_student(student_id)
    )
  );

drop policy if exists "student_attendance_manage_staff" on public.student_attendance;
drop policy if exists "student_attendance_insert_authorised" on public.student_attendance;
create policy "student_attendance_insert_authorised"
  on public.student_attendance for insert to authenticated
  with check (
    public.can_manage_school(school_id)
    or (
      session_id is not null
      and public.is_attendance_session_teacher(session_id)
    )
  );

drop policy if exists "student_attendance_update_authorised" on public.student_attendance;
create policy "student_attendance_update_authorised"
  on public.student_attendance for update to authenticated
  using (
    public.can_manage_school(school_id)
    or (
      session_id is not null
      and public.is_attendance_session_teacher(session_id)
    )
  )
  with check (
    public.can_manage_school(school_id)
    or (
      session_id is not null
      and public.is_attendance_session_teacher(session_id)
    )
  );

drop policy if exists "student_attendance_delete_authorised" on public.student_attendance;
create policy "student_attendance_delete_authorised"
  on public.student_attendance for delete to authenticated
  using (
    public.can_manage_school(school_id)
    or (
      session_id is not null
      and public.is_attendance_session_teacher(session_id)
    )
  );

drop policy if exists "student_attendance_history_select_visible" on public.student_attendance_history;
create policy "student_attendance_history_select_visible"
  on public.student_attendance_history for select to authenticated
  using (
    public.can_manage_school(school_id)
    or (
      session_id is not null
      and public.is_attendance_session_teacher(session_id)
    )
    or exists (
      select 1
      from public.students s
      where s.id = student_attendance_history.student_id
        and (
          s.user_id = auth.uid()
          or public.is_guardian_of_student(s.id)
        )
    )
  );
