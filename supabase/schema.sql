-- GameNight isolated application tables; does not drop legacy OurStory objects.
create schema if not exists gn_private;
revoke all on schema gn_private from public, anon;
grant usage on schema gn_private to authenticated;

create table public.gn_groups (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null check (length(trim(name)) between 1 and 80),
 invite_code uuid not null unique default gen_random_uuid(),
 created_at timestamptz not null default now()
);
create table public.gn_members (
 group_id uuid not null references public.gn_groups(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key (group_id,user_id)
);
create index gn_members_user_idx on public.gn_members(user_id,group_id);
create table public.gn_players (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.gn_groups(id) on delete cascade,
 name text not null check (length(trim(name)) between 1 and 80),
 created_at timestamptz not null default now()
);
create unique index gn_players_name_idx on public.gn_players(group_id,lower(trim(name)));
create table public.gn_games (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.gn_groups(id) on delete cascade,
 name text not null check (length(trim(name)) between 1 and 80),
 win_direction text not null check (win_direction in ('low','high')),
 end_mode text not null check (end_mode in ('target','rounds','manual')),
 target integer check (target between 1 and 1000000),
 min_players integer not null default 2,
 max_players integer not null default 12,
 created_at timestamptz not null default now(),
 check (min_players between 1 and 20 and max_players between min_players and 20),
 check ((end_mode='manual' and target is null) or (end_mode<>'manual' and target is not null))
);
create unique index gn_games_name_idx on public.gn_games(group_id,lower(trim(name)));
create table public.gn_sessions (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.gn_groups(id) on delete cascade,
 created_by uuid default auth.uid() references auth.users(id) on delete set null,
 rules jsonb not null check (jsonb_typeof(rules)='object'),
 players jsonb not null check (jsonb_typeof(players)='array' and jsonb_array_length(players) between 1 and 20),
 rounds jsonb not null default '[]'::jsonb check (jsonb_typeof(rounds)='array' and jsonb_array_length(rounds)<=1000),
 status text not null default 'active' check (status in ('active','completed')),
 revision integer not null default 0 check (revision>=0),
 created_at timestamptz not null default now(),
 finished_at timestamptz,
 check ((status='completed')=(finished_at is not null))
);
create index gn_sessions_group_date_idx on public.gn_sessions(group_id,created_at desc);
alter table public.gn_groups enable row level security;
alter table public.gn_members enable row level security;
alter table public.gn_players enable row level security;
alter table public.gn_games enable row level security;
alter table public.gn_sessions enable row level security;
revoke all on public.gn_groups,public.gn_members,public.gn_players,public.gn_games,public.gn_sessions from public,anon,authenticated;
grant select,insert on public.gn_groups to authenticated;
grant select on public.gn_members to authenticated;
grant select,insert on public.gn_players,public.gn_games to authenticated;
grant select,insert on public.gn_sessions to authenticated;
grant update(rounds,status,revision,finished_at) on public.gn_sessions to authenticated;
create policy gn_members_read on public.gn_members for select to authenticated using (user_id=(select auth.uid()));
create policy gn_groups_read on public.gn_groups for select to authenticated using (
 owner_id=(select auth.uid()) or exists(select 1 from public.gn_members m where m.group_id=gn_groups.id and m.user_id=(select auth.uid()))
);
create policy gn_groups_insert on public.gn_groups for insert to authenticated with check (owner_id=(select auth.uid()));
create policy gn_players_read on public.gn_players for select to authenticated using (exists(select 1 from public.gn_groups g where g.id=gn_players.group_id));
create policy gn_players_insert on public.gn_players for insert to authenticated with check (exists(select 1 from public.gn_groups g where g.id=gn_players.group_id));
create policy gn_games_read on public.gn_games for select to authenticated using (exists(select 1 from public.gn_groups g where g.id=gn_games.group_id));
create policy gn_games_insert on public.gn_games for insert to authenticated with check (exists(select 1 from public.gn_groups g where g.id=gn_games.group_id));
create policy gn_sessions_read on public.gn_sessions for select to authenticated using (exists(select 1 from public.gn_groups g where g.id=gn_sessions.group_id));
create policy gn_sessions_insert on public.gn_sessions for insert to authenticated with check (
 created_by=(select auth.uid()) and exists(select 1 from public.gn_groups g where g.id=gn_sessions.group_id)
);
create policy gn_sessions_update on public.gn_sessions for update to authenticated
 using (exists(select 1 from public.gn_groups g where g.id=gn_sessions.group_id))
 with check (exists(select 1 from public.gn_groups g where g.id=gn_sessions.group_id));

create function gn_private.join_group(code uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare gid uuid; uid uuid := auth.uid();
begin
 if uid is null or not exists(select 1 from auth.users where id=uid) then raise exception 'Sign in first'; end if;
 select id into gid from public.gn_groups where invite_code=code;
 if gid is null then raise exception 'Invalid family invitation'; end if;
 if not exists(select 1 from public.gn_groups where id=gid and owner_id=uid) then
  insert into public.gn_members(group_id,user_id) values(gid,uid) on conflict do nothing;
 end if;
 return gid;
end $$;
revoke all on function gn_private.join_group(uuid) from public,anon,authenticated;
grant execute on function gn_private.join_group(uuid) to authenticated;
create function public.gn_join_group(code uuid) returns uuid
language sql security invoker set search_path='' as $$ select gn_private.join_group(code) $$;
revoke all on function public.gn_join_group(uuid) from public,anon,authenticated;
grant execute on function public.gn_join_group(uuid) to authenticated;

-- All shared score writes use an optimistic version; database rejects stale or skipped versions.
create function gn_private.check_revision() returns trigger language plpgsql set search_path='' as $$
begin
 if new.revision<>old.revision+1 then raise exception 'Scorecard changed; reload before saving'; end if;
 return new;
end $$;
revoke all on function gn_private.check_revision() from public,anon,authenticated;
create trigger gn_session_revision before update on public.gn_sessions for each row execute function gn_private.check_revision();
