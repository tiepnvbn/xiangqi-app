-- Board Games Hub: online rooms (Cờ tướng, Cờ vua, Cờ caro).
-- Paste this whole file into Supabase > SQL Editor > Run. Safe to run again (it only replaces functions / adds missing objects).
--
-- Design: the browser can only READ the rooms table. Every change goes through the functions below, which check a secret seat token
-- (kept in room_secrets, which the browser cannot read), whose turn it is, and the clock. Spectators therefore cannot move or change results.
-- Game RULES are checked in the players' browsers (not on the server), so this is meant for friendly games, not tournaments.

create table if not exists public.rooms (
  id           text primary key,
  game         text not null check (game in ('xiangqi','chess','caro')),
  config       jsonb not null default '{}',
  moves        jsonb not null default '[]',               -- list of move strings, first mover = seat 0
  ply          int  not null default 0,
  players      jsonb not null default '[null,null]',      -- display names per seat
  seated       boolean[] not null default '{false,false}',
  result       text,                                      -- '0' / '1' = that seat won, 'd' = draw
  reason       text,
  base_ms      int  not null default 0,                   -- 0 = no clock
  time_left    jsonb not null default '[0,0]',
  last_move_at timestamptz,
  draw_offer   int  not null default -1,
  rematch      text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create table if not exists public.room_secrets (
  room_id text primary key references public.rooms(id) on delete cascade,
  tokens  text[] not null default array[null,null]::text[]
);
alter table public.rooms enable row level security;
alter table public.room_secrets enable row level security;
drop policy if exists "rooms are readable" on public.rooms;
create policy "rooms are readable" on public.rooms for select using (true);
-- (no policy on room_secrets and no insert/update/delete policy on rooms = the browser cannot touch them directly)

create or replace function public._seat_of(p_id text, p_token text) returns int
language sql stable security definer set search_path = public as $$
  select case when p_token is null then null when s.tokens[1] = p_token then 0 when s.tokens[2] = p_token then 1 else null end
  from room_secrets s where s.room_id = p_id $$;

create or replace function public.server_now() returns timestamptz
language sql stable as $$ select clock_timestamp() $$;

create or replace function public.create_room(p_game text, p_config jsonb, p_base_ms int, p_seat int, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare rid text; tok text; s int; nm text; r rooms;
begin
  if p_game not in ('xiangqi','chess','caro') then raise exception 'bad_game'; end if;
  if p_base_ms is null or p_base_ms < 0 or p_base_ms > 10800000 then raise exception 'bad_clock'; end if;
  if length(coalesce(p_config,'{}'::jsonb)::text) > 500 then raise exception 'bad_config'; end if;
  nm := left(coalesce(nullif(trim(p_name),''),'Guest'),24);
  s := case when p_seat in (0,1) then p_seat else floor(random()*2)::int end;
  loop
    rid := substr(replace(gen_random_uuid()::text,'-',''),1,8);
    exit when not exists (select 1 from rooms where id = rid);
  end loop;
  tok := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
  insert into rooms(id, game, config, base_ms, time_left, players, seated)
  values (rid, p_game, coalesce(p_config,'{}'::jsonb), p_base_ms, jsonb_build_array(p_base_ms, p_base_ms),
          case when s = 0 then jsonb_build_array(nm, null) else jsonb_build_array(null, nm) end,
          case when s = 0 then array[true,false] else array[false,true] end)
  returning * into r;
  insert into room_secrets(room_id, tokens) values (rid, case when s = 0 then array[tok,null] else array[null,tok] end);
  return jsonb_build_object('room', to_jsonb(r), 'seat', s, 'token', tok);
end $$;

-- Rejoin with your token, or take a free seat, or become a spectator (seat -1, no token).
create or replace function public.join_room(p_id text, p_token text, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms; sec room_secrets; seat int := -1; tok text; nm text;
begin
  select * into r from rooms where id = p_id for update;
  if not found then raise exception 'no_room'; end if;
  select * into sec from room_secrets where room_id = p_id;
  nm := left(coalesce(nullif(trim(p_name),''),'Guest'),24);
  if p_token is not null and sec.tokens[1] = p_token then seat := 0; tok := p_token;
  elsif p_token is not null and sec.tokens[2] = p_token then seat := 1; tok := p_token;
  elsif not r.seated[1] then seat := 0;
  elsif not r.seated[2] then seat := 1;
  end if;
  if seat >= 0 and tok is null then
    tok := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
    update room_secrets set tokens[seat+1] = tok where room_id = p_id;
    update rooms set seated[seat+1] = true, players = jsonb_set(players, array[seat::text], to_jsonb(nm)), updated_at = now()
      where id = p_id returning * into r;
  end if;
  return jsonb_build_object('room', to_jsonb(r), 'seat', seat, 'token', tok);
end $$;

-- Play a move. p_ply must equal the number of moves already played (stops double / stale submissions).
create or replace function public.make_move(p_id text, p_token text, p_ply int, p_move text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms; seat int; elapsed bigint; left_ms bigint; tl jsonb;
begin
  if p_move is null or p_move !~ '^[A-Za-z0-9=+#,\-]{1,32}$' then raise exception 'bad_move'; end if;
  select * into r from rooms where id = p_id for update;
  if not found then raise exception 'no_room'; end if;
  if r.result is not null then raise exception 'game_over'; end if;
  seat := _seat_of(p_id, p_token);
  if seat is null then raise exception 'not_seated'; end if;
  if not (r.seated[1] and r.seated[2]) then raise exception 'waiting_for_opponent'; end if;
  if r.ply <> p_ply then raise exception 'out_of_sync'; end if;
  if seat <> r.ply % 2 then raise exception 'not_your_turn'; end if;
  if r.ply >= 1000 then raise exception 'too_long'; end if;
  tl := r.time_left;
  -- the clock starts after each player's first move
  if r.base_ms > 0 and r.ply >= 2 then
    elapsed := floor(extract(epoch from (clock_timestamp() - r.last_move_at)) * 1000);
    left_ms := (tl ->> seat)::bigint - elapsed;
    if left_ms <= 0 then
      update rooms set result = (1 - seat)::text, reason = 'timeout', time_left = jsonb_set(tl, array[seat::text], '0'::jsonb), updated_at = now()
        where id = p_id returning * into r;
      return to_jsonb(r);
    end if;
    tl := jsonb_set(tl, array[seat::text], to_jsonb(left_ms));
  end if;
  update rooms set moves = moves || to_jsonb(p_move), ply = ply + 1, time_left = tl, last_move_at = clock_timestamp(), draw_offer = -1, updated_at = now()
    where id = p_id returning * into r;
  return to_jsonb(r);
end $$;

-- A player's browser reports a result decided by the rules (checkmate, stalemate, repetition, five in a row, ...). The first report wins.
create or replace function public.set_result(p_id text, p_token text, p_result text, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms;
begin
  if p_result not in ('0','1','d') then raise exception 'bad_result'; end if;
  if p_reason is null or p_reason !~ '^[a-z_]{1,24}$' then raise exception 'bad_reason'; end if;
  select * into r from rooms where id = p_id for update;
  if not found then raise exception 'no_room'; end if;
  if _seat_of(p_id, p_token) is null then raise exception 'not_seated'; end if;
  if r.result is null then
    update rooms set result = p_result, reason = p_reason, draw_offer = -1, updated_at = now() where id = p_id returning * into r;
  end if;
  return to_jsonb(r);
end $$;

create or replace function public.resign(p_id text, p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms; seat int;
begin
  select * into r from rooms where id = p_id for update;
  if not found then raise exception 'no_room'; end if;
  seat := _seat_of(p_id, p_token);
  if seat is null then raise exception 'not_seated'; end if;
  if r.result is null then
    update rooms set result = (1 - seat)::text, reason = 'resign', draw_offer = -1, updated_at = now() where id = p_id returning * into r;
  end if;
  return to_jsonb(r);
end $$;

create or replace function public.offer_draw(p_id text, p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms; seat int;
begin
  select * into r from rooms where id = p_id for update;
  if not found then raise exception 'no_room'; end if;
  seat := _seat_of(p_id, p_token);
  if seat is null then raise exception 'not_seated'; end if;
  if r.result is not null then raise exception 'game_over'; end if;
  update rooms set draw_offer = seat, updated_at = now() where id = p_id returning * into r;
  return to_jsonb(r);
end $$;

create or replace function public.respond_draw(p_id text, p_token text, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms; seat int;
begin
  select * into r from rooms where id = p_id for update;
  if not found then raise exception 'no_room'; end if;
  seat := _seat_of(p_id, p_token);
  if seat is null then raise exception 'not_seated'; end if;
  if r.result is not null then raise exception 'game_over'; end if;
  if r.draw_offer not in (0,1) or r.draw_offer = seat then raise exception 'no_offer'; end if;
  if p_accept then
    update rooms set result = 'd', reason = 'agreement', draw_offer = -1, updated_at = now() where id = p_id returning * into r;
  else
    update rooms set draw_offer = -1, updated_at = now() where id = p_id returning * into r;
  end if;
  return to_jsonb(r);
end $$;

-- Anyone may ask the server to check whether the player to move has run out of time (the server decides, not the caller).
create or replace function public.claim_timeout(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms; mover int; elapsed bigint;
begin
  select * into r from rooms where id = p_id for update;
  if not found then raise exception 'no_room'; end if;
  if r.result is null and r.base_ms > 0 and r.ply >= 2 and r.seated[1] and r.seated[2] then
    mover := r.ply % 2;
    elapsed := floor(extract(epoch from (clock_timestamp() - r.last_move_at)) * 1000);
    if elapsed >= (r.time_left ->> mover)::bigint then
      update rooms set result = (1 - mover)::text, reason = 'timeout', time_left = jsonb_set(time_left, array[mover::text], '0'::jsonb), updated_at = now()
        where id = p_id returning * into r;
    end if;
  end if;
  return to_jsonb(r);
end $$;

-- After a finished game, a player creates a new room and links it here so the opponent can follow.
create or replace function public.set_rematch(p_id text, p_token text, p_new text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms;
begin
  if p_new is null or p_new !~ '^[0-9a-f]{8}$' then raise exception 'bad_room'; end if;
  select * into r from rooms where id = p_id for update;
  if not found then raise exception 'no_room'; end if;
  if _seat_of(p_id, p_token) is null then raise exception 'not_seated'; end if;
  if r.result is null then raise exception 'game_not_over'; end if;
  if r.rematch is null then
    update rooms set rematch = p_new, updated_at = now() where id = p_id returning * into r;
  end if;
  return to_jsonb(r);
end $$;

-- Optional housekeeping: delete rooms untouched for a week (run by hand, or schedule it with pg_cron if you enable that extension).
create or replace function public.cleanup_rooms() returns int
language sql security definer set search_path = public as $$
  with d as (delete from rooms where updated_at < now() - interval '7 days' returning 1) select count(*)::int from d $$;

-- Supabase-only settings (skipped automatically on a plain Postgres):
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on public.rooms from anon, authenticated';
    execute 'grant select on public.rooms to anon, authenticated';
    execute 'revoke all on public.room_secrets from anon, authenticated';
    execute 'revoke all on function public._seat_of(text,text) from public, anon, authenticated';
    execute 'revoke all on function public.cleanup_rooms() from public, anon, authenticated';
    execute 'grant execute on function public.server_now(), public.create_room(text,jsonb,int,int,text), public.join_room(text,text,text), public.make_move(text,text,int,text), public.set_result(text,text,text,text), public.resign(text,text), public.offer_draw(text,text), public.respond_draw(text,text,boolean), public.claim_timeout(text), public.set_rematch(text,text,text) to anon, authenticated';
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms') then
    execute 'alter publication supabase_realtime add table public.rooms';
  end if;
end $$;
