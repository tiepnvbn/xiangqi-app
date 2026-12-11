-- Board Games Hub: online rooms (Cờ tướng, Cờ vua, Cờ caro).
-- Paste this whole file into Supabase > SQL Editor > Run. Safe to run again (it only replaces functions / adds missing objects).
--
-- Design: the browser can only READ the rooms table. Every change goes through the functions below, which check a secret seat token
-- (kept in room_secrets, which the browser cannot read), whose turn it is, and the clock. Spectators therefore cannot move or change results.
-- Game RULES are checked in the players' browsers (not on the server), so this is meant for friendly games, not tournaments.

create table if not exists public.rooms (
  id           text primary key,
  game         text not null check (game in ('xiangqi','chess','caro','go')),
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
-- Go was added after the first release: widen the allowed game list on existing databases
alter table public.rooms drop constraint if exists rooms_game_check;
alter table public.rooms add constraint rooms_game_check check (game in ('xiangqi','chess','caro','go'));

-- Chat settings (added later; safe on existing databases)
alter table public.rooms add column if not exists owner_seat int;      -- null = creator unknown (rooms made before chat): both players may moderate
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'rooms' and column_name = 'owner_seat' and is_nullable = 'NO') then
    alter table public.rooms alter column owner_seat drop not null;
    alter table public.rooms alter column owner_seat drop default;
    update public.rooms set owner_seat = null;                            -- earlier version guessed seat 0 for everyone
  end if;
end $$;
alter table public.rooms add column if not exists guest_chat text not null default 'off' check (guest_chat in ('off','ask','on'));
alter table public.rooms add column if not exists chat_keep_days int not null default 3 check (chat_keep_days between 1 and 30);
alter table public.rooms add column if not exists chat_muted boolean[] not null default '{false,false}';
create table if not exists public.room_chat_grants (
  room_id text not null references public.rooms(id) on delete cascade,
  guest_id text not null,                     -- md5 of the guest's secret browser id (the secret itself is never stored)
  name text not null default 'Guest',
  role text not null check (role in ('allowed','muted','requested','banned')),
  updated_at timestamptz not null default now(),
  primary key (room_id, guest_id)
);
create table if not exists public.room_messages (
  id bigint generated always as identity primary key,
  room_id text not null references public.rooms(id) on delete cascade,
  seat smallint not null,                     -- 0/1 = player seat, -1 = guest
  guest_id text,
  name text not null,
  kind text not null check (kind in ('preset','text')),
  body text not null,
  created_at timestamptz not null default now()
);
-- older databases were created with presets only
alter table public.room_messages drop constraint if exists room_messages_kind_check;
alter table public.room_messages add constraint room_messages_kind_check check (kind in ('preset','text'));
create index if not exists room_messages_room_idx on public.room_messages(room_id, id);
alter table public.room_chat_grants enable row level security;
alter table public.room_messages enable row level security;
drop policy if exists "grants are readable" on public.room_chat_grants;
create policy "grants are readable" on public.room_chat_grants for select using (true);
drop policy if exists "messages are readable" on public.room_messages;
create policy "messages are readable" on public.room_messages for select using (true);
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
  if p_game not in ('xiangqi','chess','caro','go') then raise exception 'bad_game'; end if;
  if p_base_ms is null or p_base_ms < 0 or p_base_ms > 10800000 then raise exception 'bad_clock'; end if;
  if length(coalesce(p_config,'{}'::jsonb)::text) > 500 then raise exception 'bad_config'; end if;
  nm := left(coalesce(nullif(trim(p_name),''),'Guest'),24);
  s := case when p_seat in (0,1) then p_seat else floor(random()*2)::int end;
  loop
    rid := substr(replace(gen_random_uuid()::text,'-',''),1,8);
    exit when not exists (select 1 from rooms where id = rid);
  end loop;
  tok := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
  insert into rooms(id, game, config, base_ms, time_left, players, seated, owner_seat)
  values (rid, p_game, coalesce(p_config,'{}'::jsonb), p_base_ms, jsonb_build_array(p_base_ms, p_base_ms),
          case when s = 0 then jsonb_build_array(nm, null) else jsonb_build_array(null, nm) end,
          case when s = 0 then array[true,false] else array[false,true] end, s)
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


-- ===== Chat (quick reactions now; free text later). Roles: owner (creator) and invited player always may write unless the owner mutes them;
-- guests (spectators) are read-only unless the owner allows them (per guest, or rooms.guest_chat = 'on'). Enforced here, not in the browser.
create or replace function public._chat_ok_preset(p text) returns boolean language sql immutable as $$
  select p in ('good_game','nice_move','oops','thinking','rematch','thanks','hello','gg_wp','e_thumb','e_wow','e_sweat','e_pray') $$;

create or replace function public.send_room_message(p_id text, p_token text, p_cid text, p_name text, p_kind text, p_body text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms; v_seat int; gid text; g room_chat_grants; nm text; last timestamptz; m room_messages;
begin
  select * into r from rooms where id = p_id; if not found then raise exception 'no_room'; end if;
  if p_kind = 'preset' then
    if not _chat_ok_preset(p_body) then raise exception 'bad_message'; end if;
  elsif p_kind = 'text' then
    p_body := trim(regexp_replace(coalesce(p_body,''), '[[:cntrl:]]+', ' ', 'g'));
    if length(p_body) < 1 or length(p_body) > 200 then raise exception 'bad_message'; end if;
  else raise exception 'bad_message'; end if;
  v_seat := _seat_of(p_id, p_token);
  nm := left(coalesce(nullif(trim(p_name),''),'Guest'),24);
  if v_seat is not null then
    if r.chat_muted[v_seat+1] then raise exception 'muted'; end if;
    select max(created_at) into last from room_messages where room_id = p_id and room_messages.seat = v_seat;
  else
    if p_cid is null or length(p_cid) < 16 or length(p_cid) > 80 then raise exception 'not_allowed'; end if;
    gid := md5(p_cid);
    select * into g from room_chat_grants where room_id = p_id and guest_id = gid;
    if found and g.role in ('muted','banned') then raise exception 'muted'; end if;
    if not (found and g.role = 'allowed') and r.guest_chat <> 'on' then raise exception 'not_allowed'; end if;
    select max(created_at) into last from room_messages where room_id = p_id and guest_id = gid;
    v_seat := -1;
  end if;
  -- guests may not post links or contact details (the browser also masks bad words; the owner can mute, kick or delete)
  if v_seat = -1 and p_kind = 'text' and p_body ~* '(https?://|www\.|[a-z0-9-]+\.(com|net|org|io|vn|cn|me|gg|ly|co|tv|xyz)\y|[0-9][0-9 .-]{7,}[0-9]|@[a-z0-9_]{3,}|\y(zalo|telegram|wechat|whatsapp|facebook|fb|line)\y)' then raise exception 'no_links'; end if;
  if last is not null and clock_timestamp() - last < interval '1 second' then raise exception 'rate_limited'; end if;
  if (select count(*) from room_messages where room_id = p_id) >= 300 then raise exception 'room_full'; end if;
  insert into room_messages(room_id, seat, guest_id, name, kind, body) values (p_id, v_seat, gid, nm, p_kind, p_body) returning * into m;
  return to_jsonb(m);
end $$;

-- What may this browser do in this room? (guests pass their secret browser id; the server hashes it)
create or replace function public.chat_status(p_id text, p_token text, p_cid text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r rooms; seat int; gid text; g room_chat_grants; can boolean; role text;
begin
  select * into r from rooms where id = p_id; if not found then raise exception 'no_room'; end if;
  seat := _seat_of(p_id, p_token);
  if seat is not null then
    role := case when r.owner_seat is null or seat = r.owner_seat then 'owner' else 'player' end;
    can := not (r.chat_muted[seat+1] and r.owner_seat is not null and seat <> r.owner_seat);
    return jsonb_build_object('role',role,'seat',seat,'can_write',can,'guest_id',null,'grant',null);
  end if;
  gid := case when p_cid is null or length(p_cid) < 16 then null else md5(p_cid) end;
  select * into g from room_chat_grants where room_id = p_id and guest_id = gid;
  can := (found and g.role = 'allowed') or (r.guest_chat = 'on' and not (found and g.role in ('muted','banned')));
  return jsonb_build_object('role','guest','seat',-1,'can_write',coalesce(can,false),'guest_id',gid,'grant',case when found then g.role else null end);
end $$;

create or replace function public._owner_check(p_id text, p_token text) returns rooms
language plpgsql stable security definer set search_path = public as $$
declare r rooms; seat int;
begin
  select * into r from rooms where id = p_id; if not found then raise exception 'no_room'; end if;
  seat := _seat_of(p_id, p_token);
  if seat is null or (r.owner_seat is not null and seat <> r.owner_seat) then raise exception 'not_owner'; end if;
  return r;
end $$;

create or replace function public.set_guest_chat(p_id text, p_token text, p_mode text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms;
begin
  perform _owner_check(p_id, p_token);
  if p_mode not in ('off','ask','on') then raise exception 'bad_mode'; end if;
  update rooms set guest_chat = p_mode, updated_at = now() where id = p_id returning * into r;
  return to_jsonb(r);
end $$;

create or replace function public.set_chat_keep(p_id text, p_token text, p_days int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms;
begin
  perform _owner_check(p_id, p_token);
  if p_days is null or p_days < 1 or p_days > 30 then raise exception 'bad_days'; end if;
  update rooms set chat_keep_days = p_days, updated_at = now() where id = p_id returning * into r;
  return to_jsonb(r);
end $$;

create or replace function public.grant_guest(p_id text, p_token text, p_guest text, p_name text, p_role text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform _owner_check(p_id, p_token);
  if p_role not in ('allowed','muted','banned') or p_guest is null or length(p_guest) <> 32 then raise exception 'bad_grant'; end if;
  insert into room_chat_grants(room_id, guest_id, name, role) values (p_id, p_guest, left(coalesce(nullif(trim(p_name),''),'Guest'),24), p_role)
  on conflict (room_id, guest_id) do update set role = excluded.role, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.mute_seat(p_id text, p_token text, p_seat int, p_muted boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms; m boolean[]; me int;
begin
  r := _owner_check(p_id, p_token);
  me := _seat_of(p_id, p_token);
  if p_seat not in (0,1) or p_seat = me then raise exception 'bad_seat'; end if;
  m := r.chat_muted; m[p_seat+1] := coalesce(p_muted,false);
  update rooms set chat_muted = m, updated_at = now() where id = p_id returning * into r;
  return to_jsonb(r);
end $$;

-- A guest asks to be allowed to chat. A guest the owner muted or banned cannot ask again.
create or replace function public.request_chat(p_id text, p_cid text, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare gid text; g room_chat_grants;
begin
  if not exists (select 1 from rooms where id = p_id) then raise exception 'no_room'; end if;
  if p_cid is null or length(p_cid) < 16 or length(p_cid) > 80 then raise exception 'not_allowed'; end if;
  gid := md5(p_cid);
  select * into g from room_chat_grants where room_id = p_id and guest_id = gid;
  if found and g.role in ('muted','banned') then raise exception 'muted'; end if;
  if not found then
    insert into room_chat_grants(room_id, guest_id, name, role) values (p_id, gid, left(coalesce(nullif(trim(p_name),''),'Guest'),24), 'requested');
  end if;
  return jsonb_build_object('ok', true, 'guest_id', gid);
end $$;

create or replace function public.delete_message(p_id text, p_token text, p_msg bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform _owner_check(p_id, p_token);
  delete from room_messages where id = p_msg and room_id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- Housekeeping: drop chat older than each room's own retention (default 3 days). Schedule with pg_cron, or run by hand.
create or replace function public.cleanup_chat() returns int
language sql security definer set search_path = public as $$
  with d as (delete from room_messages m using rooms r where r.id = m.room_id and m.created_at < now() - make_interval(days => r.chat_keep_days) returning 1) select count(*)::int from d $$;

-- Optional housekeeping: delete rooms untouched for a week (run by hand, or schedule it with pg_cron if you enable that extension).
create or replace function public.cleanup_rooms() returns int
language sql security definer set search_path = public as $$
  with d as (delete from rooms where updated_at < now() - interval '7 days' returning 1) select count(*)::int from d $$;

-- ===== Accounts: saved games (needs Supabase Auth; the signed-in user is auth.uid()) =====
create table if not exists public.saved_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null check (game in ('xiangqi','jieqi','chess','caro','go')),
  title text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create index if not exists saved_games_user_idx on public.saved_games (user_id, updated_at desc);
alter table public.saved_games enable row level security;
drop policy if exists "own saves are readable" on public.saved_games;
create policy "own saves are readable" on public.saved_games for select using (user_id = auth.uid());
-- (no insert/update/delete policy: the browser changes saves only through the functions below)

-- Create a save, or overwrite one of YOUR saves when p_id is given. Max 50 saves per user, 200 KB each.
create or replace function public.save_game(p_id uuid, p_game text, p_title text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r saved_games; n int;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if p_game is null or p_game not in ('xiangqi','jieqi','chess','caro','go') then raise exception 'bad_game'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 200000 then raise exception 'bad_data'; end if;
  p_title := left(coalesce(nullif(trim(regexp_replace(coalesce(p_title,''), '[[:cntrl:]]', '', 'g')), ''), 'Game'), 80);
  if p_id is not null then
    update saved_games set game = p_game, title = p_title, data = p_data, updated_at = now() where id = p_id and user_id = uid returning * into r;
    if found then return to_jsonb(r) - 'data'; end if;
  end if;
  select count(*) into n from saved_games where user_id = uid;
  if n >= 50 then raise exception 'too_many_saves'; end if;
  insert into saved_games(user_id, game, title, data) values (uid, p_game, p_title, p_data) returning * into r;
  return to_jsonb(r) - 'data';
end $$;

create or replace function public.delete_saved_game(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  delete from saved_games where id = p_id and user_id = auth.uid();
end $$;

-- Lets a user delete their own account (their saves go with it).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Supabase-only settings (skipped automatically on a plain Postgres):
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on public.rooms from anon, authenticated';
    execute 'grant select on public.rooms to anon, authenticated';
    execute 'revoke all on public.room_secrets from anon, authenticated';
    execute 'revoke all on function public._seat_of(text,text) from public, anon, authenticated';
    execute 'revoke all on function public.cleanup_rooms() from public, anon, authenticated';
    execute 'revoke all on function public.cleanup_chat() from public, anon, authenticated';
    execute 'revoke all on function public._owner_check(text,text) from public, anon, authenticated';
    execute 'revoke all on public.room_messages, public.room_chat_grants from anon, authenticated';
    execute 'grant select on public.room_messages, public.room_chat_grants to anon, authenticated';
    execute 'grant execute on function public.send_room_message(text,text,text,text,text,text), public.chat_status(text,text,text), public.set_guest_chat(text,text,text), public.set_chat_keep(text,text,int), public.grant_guest(text,text,text,text,text), public.mute_seat(text,text,int,boolean), public.request_chat(text,text,text), public.delete_message(text,text,bigint) to anon, authenticated';
    execute 'revoke all on public.saved_games from anon, authenticated';
    execute 'grant select on public.saved_games to authenticated';
    execute 'revoke all on function public.save_game(uuid,text,text,jsonb), public.delete_saved_game(uuid), public.delete_my_account() from public, anon';
    execute 'grant execute on function public.save_game(uuid,text,text,jsonb), public.delete_saved_game(uuid), public.delete_my_account() to authenticated';
    execute 'grant execute on function public.server_now(), public.create_room(text,jsonb,int,int,text), public.join_room(text,text,text), public.make_move(text,text,int,text), public.set_result(text,text,text,text), public.resign(text,text), public.offer_draw(text,text), public.respond_draw(text,text,boolean), public.claim_timeout(text), public.set_rematch(text,text,text) to anon, authenticated';
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms') then
    execute 'alter publication supabase_realtime add table public.rooms';
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_messages') then
      execute 'alter publication supabase_realtime add table public.room_messages';
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_chat_grants') then
      execute 'alter publication supabase_realtime add table public.room_chat_grants';
    end if;
  end if;
end $$;
