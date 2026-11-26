create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  work_seconds integer not null check (work_seconds >= 1),
  rest_seconds integer not null default 0 check (rest_seconds >= 0),
  start_seconds integer not null default 0 check (start_seconds >= 0),
  music text not null default '',
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now()
);

create index if not exists routines_user_created_idx
  on public.routines (user_id, created_at);

create index if not exists exercises_routine_position_idx
  on public.exercises (routine_id, position, created_at);

alter table public.routines enable row level security;
alter table public.exercises enable row level security;

grant select, insert, update, delete on public.routines to authenticated;
grant select, insert, update, delete on public.exercises to authenticated;

drop policy if exists "Users can read their routines" on public.routines;
create policy "Users can read their routines"
  on public.routines for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their routines" on public.routines;
create policy "Users can create their routines"
  on public.routines for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their routines" on public.routines;
create policy "Users can update their routines"
  on public.routines for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their routines" on public.routines;
create policy "Users can delete their routines"
  on public.routines for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can read exercises in their routines" on public.exercises;
create policy "Users can read exercises in their routines"
  on public.exercises for select to authenticated
  using (
    exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can create exercises in their routines" on public.exercises;
create policy "Users can create exercises in their routines"
  on public.exercises for insert to authenticated
  with check (
    exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can update exercises in their routines" on public.exercises;
create policy "Users can update exercises in their routines"
  on public.exercises for update to authenticated
  using (
    exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can delete exercises in their routines" on public.exercises;
create policy "Users can delete exercises in their routines"
  on public.exercises for delete to authenticated
  using (
    exists (
      select 1
      from public.routines
      where routines.id = exercises.routine_id
        and routines.user_id = (select auth.uid())
    )
  );
