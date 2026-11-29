-- Family members may edit their group's custom templates and Skyjo default only.
alter table public.gn_games add column revision integer not null default 0 check (revision>=0);
create policy gn_games_update on public.gn_games for update to authenticated
 using (exists(select 1 from public.gn_groups g where g.id=gn_games.group_id))
 with check (exists(select 1 from public.gn_groups g where g.id=gn_games.group_id));
grant update(name,win_direction,end_mode,target,min_players,max_players,revision) on public.gn_games to authenticated;
create function gn_private.check_game_revision() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.revision<>old.revision+1 then raise exception 'Game settings changed; reload before saving'; end if;
 return new;
end $$;
revoke all on function gn_private.check_game_revision() from public,anon,authenticated;
create trigger gn_game_revision before update on public.gn_games for each row execute function gn_private.check_game_revision();
alter table public.gn_groups add column skyjo_default_target integer not null default 100 check (skyjo_default_target between 1 and 1000000);
grant update(skyjo_default_target) on public.gn_groups to authenticated;
create policy gn_groups_skyjo_update on public.gn_groups for update to authenticated
 using (owner_id=(select auth.uid()) or exists(select 1 from public.gn_members m where m.group_id=gn_groups.id and m.user_id=(select auth.uid())))
 with check (owner_id=(select auth.uid()) or exists(select 1 from public.gn_members m where m.group_id=gn_groups.id and m.user_id=(select auth.uid())));
