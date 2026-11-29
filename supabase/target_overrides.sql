-- Per-session target overrides, including active scorecards. Other rule fields remain immutable.
create or replace function gn_private.validate_session() returns trigger language plpgsql security invoker set search_path='' as $$
declare
 p jsonb; r jsonb; pid text; finisher text; ids text[] := array[]::text[];
 vals numeric[]; sums numeric[]; i integer; j integer; idx integer := 0;
 n integer; minp integer; maxp integer; target integer; mode text; kind text; direction text;
 raw numeric; expected numeric; reached boolean := false; round_count integer; target_changed boolean := false; undo_round boolean := false;
begin
 if jsonb_typeof(new.players) is distinct from 'array' or jsonb_typeof(new.rounds) is distinct from 'array' or jsonb_typeof(new.rules) is distinct from 'object' then raise exception 'Invalid scorecard format'; end if;
 n := jsonb_array_length(new.players); round_count := jsonb_array_length(new.rounds);
 if n<1 or n>20 or round_count>1000 then raise exception 'Invalid scorecard size'; end if;
 kind := new.rules->>'kind'; mode := new.rules->>'end_mode'; direction := new.rules->>'win_direction';
 if kind is null or kind not in ('skyjo','custom') or mode is null or mode not in ('target','rounds','manual') or direction is null or direction not in ('low','high') or coalesce(length(trim(new.rules->>'name')),0) not between 1 and 80 then raise exception 'Invalid game rules'; end if;
 if coalesce(new.rules->>'min_players','') !~ '^[0-9]{1,2}$' or coalesce(new.rules->>'max_players','') !~ '^[0-9]{1,2}$' then raise exception 'Invalid player limits'; end if;
 minp := (new.rules->>'min_players')::integer; maxp := (new.rules->>'max_players')::integer;
 if minp<1 or maxp>20 or minp>maxp or n not between minp and maxp then raise exception 'Invalid player count'; end if;
 if mode='manual' then
  if new.rules->>'target' is not null then raise exception 'Manual games cannot have a target'; end if;
 else
  if coalesce(new.rules->>'target','') !~ '^[0-9]{1,7}$' then raise exception 'Invalid game target'; end if;
  target := (new.rules->>'target')::integer;
  if target<1 or target>1000000 or (mode='rounds' and target>1000) then raise exception 'Invalid game target'; end if;
 end if;
 if kind='skyjo' and (direction<>'low' or mode<>'target' or minp<>2 or maxp<>8 or new.rules->>'name'<>'Skyjo') then raise exception 'Invalid Skyjo Classic rules'; end if;
 for p in select value from jsonb_array_elements(new.players) loop
  pid := p->>'id';
  if coalesce(pid,'') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or pid=any(ids) or jsonb_typeof(p->'name') is distinct from 'string' or coalesce(length(trim(p->>'name')),0) not between 1 and 80 then raise exception 'Invalid or duplicate player'; end if;
  if TG_OP='INSERT' and not exists(select 1 from public.gn_players gp where gp.id=pid::uuid and gp.group_id=new.group_id and gp.name=p->>'name') then raise exception 'Player must belong to the family roster'; end if;
  ids := array_append(ids,pid);
 end loop;
 if TG_OP='INSERT' then
  if round_count<>0 or new.status<>'active' or new.revision<>0 then raise exception 'New scorecards must start empty'; end if;
 else
  if new.players<>old.players or new.group_id<>old.group_id then raise exception 'Scorecard snapshots are immutable'; end if;
  target_changed := new.rules is distinct from old.rules;
  if target_changed then
   if old.status<>'active' or old.rules->>'end_mode'<>'target' or (new.rules-'target') is distinct from (old.rules-'target') or new.rounds is distinct from old.rounds then
    raise exception 'Only the target score of an active target-score game can change';
   end if;
  elsif round_count=jsonb_array_length(old.rounds)+1 then
   if old.status<>'active' or (new.rounds - (round_count-1))<>old.rounds then raise exception 'Only append a round to an active scorecard'; end if;
  elsif round_count=jsonb_array_length(old.rounds)-1 then
   undo_round := true;
   if new.rounds<>(old.rounds - round_count) then raise exception 'Only the most recent round can be undone'; end if;
  elsif new.rounds=old.rounds and old.status='active' and new.status='completed' then
   null;
  else raise exception 'Invalid scorecard update'; end if;
 end if;
 sums := array_fill(0::numeric,ARRAY[n]);
 for r in select value from jsonb_array_elements(new.rounds) loop
  idx := idx+1;
  if jsonb_typeof(r->'raw') is distinct from 'object' or jsonb_typeof(r->'adjusted') is distinct from 'object' then raise exception 'Invalid round'; end if;
  if (select count(*) from jsonb_object_keys(r->'raw'))<>n or (select count(*) from jsonb_object_keys(r->'adjusted'))<>n then raise exception 'Exactly one score per player is required'; end if;
  finisher:=r->>'finisher';
  if kind='skyjo' then
   if finisher is null or not (finisher=any(ids)) then raise exception 'Choose the Skyjo round finisher'; end if;
  elsif finisher is not null then raise exception 'Only Skyjo uses a finisher'; end if;
  vals:=array_fill(0::numeric,ARRAY[n]);
  for i in 1..n loop
   pid:=ids[i];
   if jsonb_typeof(r->'raw'->pid) is distinct from 'number' or coalesce(r->'raw'->>pid,'') !~ '^-?[0-9]{1,7}$' then raise exception 'Enter whole-number scores'; end if;
   raw:=(r->'raw'->>pid)::numeric;
   if abs(raw)>1000000 or (kind='skyjo' and raw not between -24 and 144) then raise exception 'Score outside permitted range'; end if;
   vals[i]:=raw;
  end loop;
  for i in 1..n loop
   pid:=ids[i];expected:=vals[i];
   if kind='skyjo' and pid=finisher and expected>0 then
    for j in 1..n loop if i<>j and vals[j]<=expected then expected:=expected*2;exit;end if;end loop;
   end if;
   if jsonb_typeof(r->'adjusted'->pid) is distinct from 'number' or (r->'adjusted'->>pid)::numeric is distinct from expected then raise exception 'Round penalty or adjusted score is incorrect'; end if;
   sums[i]:=sums[i]+expected;
  end loop;
  reached := (mode='target' and exists(select 1 from unnest(sums) total where total>=target)) or (mode='rounds' and idx>=target);
 end loop;
 if (new.status='active' and reached) or (new.status='completed' and round_count=0) or ((target_changed or undo_round) and (new.status='completed') is distinct from reached) then raise exception 'Invalid game completion status'; end if;
 return new;
end $$;

grant update(rules) on public.gn_sessions to authenticated;
