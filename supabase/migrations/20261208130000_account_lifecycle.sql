-- Account lifecycle: invitations and role deactivation support.

alter table public.user_roles
  add column if not exists disabled_at timestamptz,
  add column if not exists disabled_by uuid references public.users (id) on delete set null;

create table public.account_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  profile_type text not null,
  profile_id uuid not null,
  user_id uuid references public.users (id) on delete set null,
  email text not null,
  role_key text not null,
  status text not null default 'pending',
  invited_by uuid references public.users (id) on delete set null,
  last_sent_at timestamptz not null default now(),
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint account_invitations_profile_type_check check (profile_type in ('teacher','student','guardian','school_admin')),
  constraint account_invitations_status_check check (status in ('pending','accepted','revoked','expired')),
  constraint account_invitations_role_key_check check (role_key in ('teacher','student','parent','school_admin'))
);

create index account_invitations_school_idx on public.account_invitations (school_id, created_at desc);
create index account_invitations_profile_idx on public.account_invitations (school_id, profile_type, profile_id);
create index account_invitations_email_idx on public.account_invitations (school_id, lower(email));

create trigger account_invitations_set_updated_at
  before update on public.account_invitations
  for each row execute function public.set_updated_at();

alter table public.account_invitations enable row level security;
revoke all on public.account_invitations from anon;
grant select, insert, update, delete on public.account_invitations to authenticated;

create policy "account_invitations_select_managers"
  on public.account_invitations for select to authenticated
  using (public.can_manage_school(school_id));

create policy "account_invitations_insert_managers"
  on public.account_invitations for insert to authenticated
  with check (public.can_manage_school(school_id));

create policy "account_invitations_update_managers"
  on public.account_invitations for update to authenticated
  using (public.can_manage_school(school_id))
  with check (public.can_manage_school(school_id));

create policy "account_invitations_delete_managers"
  on public.account_invitations for delete to authenticated
  using (public.can_manage_school(school_id));
