create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id boolean primary key default true check (id),
  require_invitation boolean not null default false
);

insert into public.app_settings (id, require_invitation)
values (true, false)
on conflict (id) do nothing;

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz,
  revoked_at timestamptz
);

create index if not exists invitations_status_idx
  on public.invitations (expires_at, used_at, revoked_at);

insert into public.profiles (user_id, email, role, is_active, created_at)
select id, email, 'user', true, created_at
from auth.users
on conflict (user_id) do update
set email = excluded.email;

alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.invitations enable row level security;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where user_id = (select auth.uid())
      and is_active
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where user_id = (select auth.uid())
      and role = 'admin'
      and is_active
  );
$$;

revoke all on function public.is_active_user() from public, anon;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Users can read their routines" on public.routines;
drop policy if exists "Active users can read their routines" on public.routines;
create policy "Active users can read their routines"
  on public.routines for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active_user()));

drop policy if exists "Users can create their routines" on public.routines;
drop policy if exists "Active users can create their routines" on public.routines;
create policy "Active users can create their routines"
  on public.routines for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));

drop policy if exists "Users can update their routines" on public.routines;
drop policy if exists "Active users can update their routines" on public.routines;
create policy "Active users can update their routines"
  on public.routines for update to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active_user()))
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));

drop policy if exists "Users can delete their routines" on public.routines;
drop policy if exists "Active users can delete their routines" on public.routines;
create policy "Active users can delete their routines"
  on public.routines for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active_user()));

drop policy if exists "Users can read exercises in their routines" on public.exercises;
drop policy if exists "Active users can read exercises in their routines" on public.exercises;
create policy "Active users can read exercises in their routines"
  on public.exercises for select to authenticated
  using (
    (select public.is_active_user())
    and exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can create exercises in their routines" on public.exercises;
drop policy if exists "Active users can create exercises in their routines" on public.exercises;
create policy "Active users can create exercises in their routines"
  on public.exercises for insert to authenticated
  with check (
    (select public.is_active_user())
    and exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can update exercises in their routines" on public.exercises;
drop policy if exists "Active users can update exercises in their routines" on public.exercises;
create policy "Active users can update exercises in their routines"
  on public.exercises for update to authenticated
  using (
    (select public.is_active_user())
    and exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  )
  with check (
    (select public.is_active_user())
    and exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can delete exercises in their routines" on public.exercises;
drop policy if exists "Active users can delete exercises in their routines" on public.exercises;
create policy "Active users can delete exercises in their routines"
  on public.exercises for delete to authenticated
  using (
    (select public.is_active_user())
    and exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can read their own profile or admins can read all" on public.profiles;
create policy "Users can read their own profile or admins can read all"
  on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Admins can read invitations" on public.invitations;
create policy "Admins can read invitations"
  on public.invitations for select to authenticated
  using ((select public.is_admin()));

grant select on public.profiles to authenticated;
grant select on public.invitations to authenticated;

create or replace function public.signup_requires_invitation()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select require_invitation from public.app_settings where id = true),
    false
  );
$$;

create or replace function public.set_signup_invitation_requirement(p_required boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'ADMIN_REQUIRED';
  end if;

  insert into public.app_settings (id, require_invitation)
  values (true, p_required)
  on conflict (id) do update
  set require_invitation = excluded.require_invitation;
end;
$$;

create or replace function public.create_invitation(p_code_hash text, p_expires_at timestamptz)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation_id uuid;
begin
  if not (select public.is_admin()) then
    raise exception 'ADMIN_REQUIRED';
  end if;

  if p_code_hash !~ '^[0-9a-f]{64}$'
    or p_expires_at <= pg_catalog.now()
    or p_expires_at > pg_catalog.now() + interval '90 days' then
    raise exception 'INVALID_INVITATION';
  end if;

  insert into public.invitations (code_hash, created_by, expires_at)
  values (p_code_hash, (select auth.uid()), p_expires_at)
  returning id into invitation_id;

  return invitation_id;
end;
$$;

create or replace function public.revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'ADMIN_REQUIRED';
  end if;

  update public.invitations
  set revoked_at = pg_catalog.now()
  where id = p_invitation_id
    and used_at is null
    and revoked_at is null;

  if not found then
    raise exception 'INVITATION_NOT_REVOCABLE';
  end if;
end;
$$;

create or replace function public.set_user_active(p_user_id uuid, p_is_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  active_admin_count integer;
begin
  if not (select public.is_admin()) then
    raise exception 'ADMIN_REQUIRED';
  end if;
  if p_is_active is null then
    raise exception 'INVALID_ACTIVE_STATE';
  end if;

  if p_user_id = (select auth.uid()) and not p_is_active then
    raise exception 'CANNOT_DEACTIVATE_SELF';
  end if;

  if not p_is_active then
    perform 1
    from public.profiles
    where role = 'admin'
      and is_active
    for update;

    select count(*) into active_admin_count
    from public.profiles
    where role = 'admin'
      and is_active;

    if active_admin_count <= 1
      and exists (
        select 1 from public.profiles
        where user_id = p_user_id and role = 'admin' and is_active
      ) then
      raise exception 'CANNOT_DEACTIVATE_LAST_ADMIN';
    end if;
  end if;

  update public.profiles
  set is_active = p_is_active
  where user_id = p_user_id;

  if not found then
    raise exception 'USER_NOT_FOUND';
  end if;
end;
$$;

revoke all on function public.signup_requires_invitation() from public;
revoke all on function public.set_signup_invitation_requirement(boolean) from public, anon;
revoke all on function public.create_invitation(text, timestamptz) from public, anon;
revoke all on function public.revoke_invitation(uuid) from public, anon;
revoke all on function public.set_user_active(uuid, boolean) from public, anon;

grant execute on function public.signup_requires_invitation() to anon, authenticated;
grant execute on function public.set_signup_invitation_requirement(boolean) to authenticated;
grant execute on function public.create_invitation(text, timestamptz) to authenticated;
grant execute on function public.revoke_invitation(uuid) to authenticated;
grant execute on function public.set_user_active(uuid, boolean) to authenticated;

create or replace function public.handle_auth_user_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation_required boolean;
  invitation_code text;
  claimed_invitation uuid;
begin
  if tg_op = 'INSERT' then
    select require_invitation into invitation_required
    from public.app_settings
    where id = true;

    if coalesce(invitation_required, false) then
      invitation_code := upper(pg_catalog.btrim(new.raw_user_meta_data ->> 'invitation_code'));
      if invitation_code is null or invitation_code = '' then
        raise exception 'INVITATION_REQUIRED';
      end if;

      update public.invitations
      set used_by = new.id,
          used_at = pg_catalog.now()
      where code_hash = pg_catalog.encode(
          extensions.digest(pg_catalog.convert_to(invitation_code, 'UTF8'), 'sha256'),
          'hex'
        )
        and used_by is null
        and revoked_at is null
        and expires_at > pg_catalog.now()
      returning id into claimed_invitation;

      if claimed_invitation is null then
        raise exception 'INVALID_OR_EXPIRED_INVITATION';
      end if;
    end if;
  end if;

  insert into public.profiles (user_id, email)
  values (new.id, new.email)
  on conflict (user_id) do update
  set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_auth_user_change();

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.handle_auth_user_change();
