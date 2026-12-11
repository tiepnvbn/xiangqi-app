// Runs supabase/schema.sql on an in-process Postgres (PGlite) and exercises every function.  node supabase/test-schema.mjs
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'fs';
const db=new PGlite();let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const q=async(sql,p=[])=>(await db.query(sql,p)).rows;
const call=async(fn,args)=>{const ph=args.map((_,i)=>`$${i+1}`).join(',');return(await q(`select public.${fn}(${ph}) as r`,args))[0].r};
const err=async(fn,args)=>{try{await call(fn,args);return null}catch(e){return e.message}};
const sql=readFileSync(new URL('./schema.sql',import.meta.url),'utf8');
// stand-ins for Supabase Auth (the real schema 'auth' exists on Supabase)
await db.exec(`create schema if not exists auth; create table if not exists auth.users(id uuid primary key default gen_random_uuid(), email text);
  create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;`);
await db.exec(sql);await db.exec(sql);ok('schema runs twice without error',true);

// create + join
const a=await call('create_room',['chess','{}',600000,0,'Alice']);
ok('creator gets seat 0 and a token',a.seat===0&&a.token.length>=32);
ok('room json never contains tokens',!JSON.stringify(a.room).includes(a.token));
ok('waiting: only seat 0 taken',JSON.stringify(a.room.seated)==='[true,false]'&&a.room.players[0]==='Alice');
ok('move before the opponent joins is refused',(await err('make_move',[a.room.id,a.token,0,'e4']))==='waiting_for_opponent');
const id=a.room.id;
const b=await call('join_room',[id,null,'Bob']);
ok('second visitor gets seat 1',b.seat===1&&b.token&&b.room.players[1]==='Bob');
const s=await call('join_room',[id,null,'Carol']);
ok('third visitor is a spectator (seat -1, no token)',s.seat===-1&&s.token===null);
const re=await call('join_room',[id,a.token,'Alice2']);
ok('rejoining with a token returns the same seat',re.seat===0&&re.token===a.token);
ok('rejoin with a wrong token does not steal a seat',(await call('join_room',[id,'x'.repeat(64),'Mallory'])).seat===-1);

// moves
ok('spectator cannot move',(await err('make_move',[id,s.token,0,'e4']))==='not_seated');
ok('wrong seat cannot move first',(await err('make_move',[id,b.token,0,'e5']))==='not_your_turn');
ok('stale ply is refused',(await err('make_move',[id,a.token,5,'e4']))==='out_of_sync');
ok('junk move text is refused',(await err('make_move',[id,a.token,0,"e4'; drop table rooms;--"]))==='bad_move');
let r=await call('make_move',[id,a.token,0,'e4']);ok('seat 0 plays e4',r.ply===1&&r.moves[0]==='e4');
ok('same player cannot move twice',(await err('make_move',[id,a.token,1,'d4']))==='not_your_turn');
r=await call('make_move',[id,b.token,1,'e5']);ok('seat 1 replies',r.ply===2&&r.moves.length===2);
ok('first moves do not use clock time',r.time_left[0]===600000&&r.time_left[1]===600000);
// clock deducts from ply 2 on
await q(`update rooms set last_move_at = clock_timestamp() - interval '30 seconds' where id=$1`,[id]);
r=await call('make_move',[id,a.token,2,'Nf3']);
ok('clock deducts ~30s from the mover only',r.time_left[0]>=568000&&r.time_left[0]<=571000&&r.time_left[1]===600000,JSON.stringify(r.time_left));

// timeout
await q(`update rooms set last_move_at = clock_timestamp() - interval '11 minutes' where id=$1`,[id]);
ok('claim_timeout by a spectator ends the game for the slow player (seat 1)',(await call('claim_timeout',[id])).result==='0');
const rr=(await q('select * from rooms where id=$1',[id]))[0];ok('reason timeout',rr.reason==='timeout'&&rr.time_left[1]===0);
ok('no moves after the game is over',(await err('make_move',[id,b.token,3,'Nc6']))==='game_over');
ok('result cannot be overwritten',(await call('set_result',[id,a.token,'1','checkmate'])).result==='0');

// make_move noticing an expired clock itself
const c=await call('create_room',['xiangqi','{}',60000,1,'Cy']);const d=await call('join_room',[c.room.id,null,'Di']);
ok('creator asked for seat 1 got it',c.seat===1&&d.seat===0);
for(const [t,ply,m] of [[d.token,0,'1,2'],[c.token,1,'3,4']])await call('make_move',[c.room.id,t,ply,m]);
await q(`update rooms set last_move_at = clock_timestamp() - interval '2 minutes' where id=$1`,[c.room.id]);
r=await call('make_move',[c.room.id,d.token,2,'5,6']);
ok('late move is not applied; mover loses on time',r.result==='1'&&r.ply===2&&r.reason==='timeout');

// unlimited game: claim_timeout never fires
const u=await call('create_room',['caro','{"n":15}',0,0,'U']);await call('join_room',[u.room.id,null,'V']);
ok('no clock: claim_timeout does nothing',(await call('claim_timeout',[u.room.id])).result===null);
// resign
const rs=await call('resign',[u.room.id,u.token]);ok('resign: other seat wins',rs.result==='1'&&rs.reason==='resign');
ok('spectator cannot resign',(await err('resign',[u.room.id,null]))==='not_seated');
// draw offers
const e=await call('create_room',['chess','{}',0,0,'E']);const f=await call('join_room',[e.room.id,null,'F']);
await call('offer_draw',[e.room.id,e.token]);
ok('offerer cannot accept own offer',(await err('respond_draw',[e.room.id,e.token,true]))==='no_offer');
ok('decline clears the offer',(await call('respond_draw',[e.room.id,f.token,false])).draw_offer===-1);
await call('offer_draw',[e.room.id,f.token]);
ok('accept ends in a draw',(await call('respond_draw',[e.room.id,e.token,true])).result==='d');
// a move clears a pending offer
const g=await call('create_room',['chess','{}',0,0,'G']);const h=await call('join_room',[g.room.id,null,'H']);
await call('offer_draw',[g.room.id,h.token]);r=await call('make_move',[g.room.id,g.token,0,'e4']);ok('moving clears the draw offer',r.draw_offer===-1);
// rule results
ok('bad result value refused',(await err('set_result',[g.room.id,g.token,'2','checkmate']))==='bad_result');
ok('bad reason refused',(await err('set_result',[g.room.id,g.token,'0','Check; mate']))==='bad_reason');
ok('spectator cannot report a result',(await err('set_result',[g.room.id,'zzz','0','checkmate']))==='not_seated');
ok('seated player reports checkmate',(await call('set_result',[g.room.id,g.token,'0','checkmate'])).result==='0');
// rematch
ok('rematch link allowed on a finished game',(await err('set_rematch',[u.room.id,u.token,'abcdef01']))===null);   // u is already resigned (finished)
ok('rematch id must look like a room id',(await err('set_rematch',[u.room.id,u.token,'../etc']))==='bad_room');
const live=await call('create_room',['chess','{}',0,0,'L']);await call('join_room',[live.room.id,null,'M']);
ok('rematch refused for an unfinished game',(await err('set_rematch',[live.room.id,live.token,'abcdef01']))==='game_not_over');
ok('only the first rematch link sticks',(await call('set_rematch',[u.room.id,u.token,'11111111'])).rematch==='abcdef01');
// validation
ok('unknown game refused',(await err('create_room',['shogi','{}',0,0,'x']))==='bad_game');
ok('absurd clock refused',(await err('create_room',['chess','{}',99999999,0,'x']))==='bad_clock');
ok('missing room reported',(await err('join_room',['nope',null,'x']))==='no_room');
ok('name is trimmed to 24 chars',(await call('create_room',['chess','{}',0,0,'n'.repeat(60)])).room.players[0].length===24);
ok('random seat when none asked',[0,1].includes((await call('create_room',['chess','{}',0,-1,'R'])).seat));
// secrets table is separate and not part of rooms
ok('room_secrets holds the tokens',(await q('select tokens from room_secrets where room_id=$1',[id]))[0].tokens.includes(a.token));

// ===== chat =====
const cidG='guest-secret-0123456789abcdef',cidH='other-secret-0123456789abcdef';
ok('chat: owner (seat 0) can send a preset',(await call('send_room_message',[id,a.token,null,'Alice','preset','hello'])).body==='hello');
await q(`update room_messages set created_at = now() - interval '5 seconds'`);
ok('chat: invited player is auto-allowed',(await call('send_room_message',[id,b.token,null,'Bob','preset','good_game'])).seat===1);
// legacy rooms (creator unknown): both seated players act as owners
{const L=await call('create_room',['chess','{}',0,1,'Lena']);const Lb=await call('join_room',[L.room.id,null,'Leo']);
 ok('chat: creator on seat 1 is the owner',(await call('chat_status',[L.room.id,L.token,null])).role==='owner'&&(await call('chat_status',[L.room.id,Lb.token,null])).role==='player');
 await q('update rooms set owner_seat = null where id=$1',[L.room.id]);
 ok('chat: legacy room -> both players are owners',(await call('chat_status',[L.room.id,L.token,null])).role==='owner'&&(await call('chat_status',[L.room.id,Lb.token,null])).role==='owner');
 ok('chat: legacy room -> either player can change guest chat, a guest cannot',(await call('set_guest_chat',[L.room.id,Lb.token,'ask'])).guest_chat==='ask'&&(await err('set_guest_chat',[L.room.id,null,'on']))==='not_owner');
 ok('chat: legacy room -> a player cannot mute themselves but can mute the other',(await err('mute_seat',[L.room.id,L.token,0,true]))===null&&(await err('mute_seat',[L.room.id,L.token,1,true]))==='bad_seat');}
ok('go rooms can be created',(await call('create_room',['go','{"n":9,"komi":7}',0,0,'Gina'])).room.game==='go'&&(await err('create_room',['shogi','{}',0,0,'X']))==='bad_game');
ok('chat: free text from a player works, trimmed and controls removed',(await call('send_room_message',[id,a.token,null,'Alice','text','  hi\nthere  '])).body==='hi there');
await q(`update room_messages set created_at = now() - interval '5 seconds' where seat = 0`);
ok('chat: empty / 201-char text refused',(await err('send_room_message',[id,a.token,null,'Alice','text','   ']))==='bad_message'&&(await err('send_room_message',[id,a.token,null,'Alice','text','x'.repeat(201)]))==='bad_message');
ok('chat: unknown kind refused',(await err('send_room_message',[id,a.token,null,'Alice','image','x']))==='bad_message');
ok('chat: unknown preset refused',(await err('send_room_message',[id,a.token,null,'Alice','preset','<script>']))==='bad_message');
ok('chat: rate limit (1 msg/s per sender)',(await err('send_room_message',[id,b.token,null,'Bob','preset','thanks']))==='rate_limited');
ok('chat: guest is muted by default',(await err('send_room_message',[id,null,cidG,'Carol','preset','hello']))==='not_allowed');
ok('chat: guest without a secret id is refused',(await err('send_room_message',[id,null,null,'X','preset','hello']))==='not_allowed');
let st=await call('chat_status',[id,null,cidG]);ok('chat_status: guest cannot write, has an id',st.role==='guest'&&st.can_write===false&&st.guest_id.length===32);
const gid=st.guest_id;
ok('chat_status: owner / player',(await call('chat_status',[id,a.token,null])).role==='owner'&&(await call('chat_status',[id,b.token,null])).role==='player');
ok('guest cannot change room chat settings',(await err('set_guest_chat',[id,null,'on']))==='not_owner');
ok('invited player (not owner) cannot change settings',(await err('set_guest_chat',[id,b.token,'on']))==='not_owner');
ok('guest asks to chat',(await call('request_chat',[id,cidG,'Carol'])).guest_id===gid&&(await q('select role from room_chat_grants where room_id=$1 and guest_id=$2',[id,gid]))[0].role==='requested');
ok('a request alone does not allow writing',(await err('send_room_message',[id,null,cidG,'Carol','preset','hello']))==='not_allowed');
ok('owner allows the guest',(await call('grant_guest',[id,a.token,gid,'Carol','allowed'])).ok===true);
ok('allowed guest can write',(await call('send_room_message',[id,null,cidG,'Carol','preset','hello'])).seat===-1);
await q(`update room_messages set created_at = now() - interval '5 seconds'`);
ok('guest text works',(await call('send_room_message',[id,null,cidG,'Carol','text','nice game'])).body==='nice game');
await q(`update room_messages set created_at = now() - interval '5 seconds'`);
for(const bad of ['see https://spam.example.com','visit spam.vn now','call 0912 345 678','add me @bobby99','zalo me','www.x.io']){ok('guest link/contact refused: '+bad,(await err('send_room_message',[id,null,cidG,'Carol','text',bad]))==='no_links');}
ok('a player may send a link (only guests are restricted)',(await call('send_room_message',[id,b.token,null,'Bob','text','1.e4 e5 see lichess.org'])).seat===1);
await q(`update room_messages set created_at = now() - interval '5 seconds'`);
ok('other guests still cannot',(await err('send_room_message',[id,null,cidH,'Dave','preset','hello']))==='not_allowed');
await call('grant_guest',[id,a.token,gid,'Carol','muted']);
ok('owner mutes the guest',(await err('send_room_message',[id,null,cidG,'Carol','preset','oops']))==='muted');
ok('muted guest cannot ask again',(await err('request_chat',[id,cidG,'Carol']))==='muted');
await call('set_guest_chat',[id,a.token,'on']);
ok('room setting On lets other guests write',(await call('send_room_message',[id,null,cidH,'Dave','preset','hello'])).seat===-1);
ok('...but a muted guest stays muted even when On',(await err('send_room_message',[id,null,cidG,'Carol','preset','oops']))==='muted');
ok('bad room setting refused',(await err('set_guest_chat',[id,a.token,'maybe']))==='bad_mode');
await call('set_guest_chat',[id,a.token,'off']);
ok('owner can mute the invited player',(await call('mute_seat',[id,a.token,1,true])).chat_muted[1]===true&&(await err('send_room_message',[id,b.token,null,'Bob','preset','thanks']))==='muted');
ok('the owner cannot be muted',(await err('mute_seat',[id,a.token,0,true]))==='bad_seat');
ok('only the owner can mute',(await err('mute_seat',[id,b.token,0,true]))==='not_owner');
await call('mute_seat',[id,a.token,1,false]);
ok('retention default is 3 days; owner can set 1..30',(await q('select chat_keep_days from rooms where id=$1',[id]))[0].chat_keep_days===3&&(await call('set_chat_keep',[id,a.token,7])).chat_keep_days===7&&(await err('set_chat_keep',[id,a.token,99]))==='bad_days');
await call('set_chat_keep',[id,a.token,3]);
await q(`update room_messages set created_at = now() - interval '4 days' where id = (select min(id) from room_messages where room_id=$1)`,[id]);
ok('cleanup_chat removes only messages older than the room retention',(await q('select public.cleanup_chat() as n'))[0].n===1);
const mid=(await q('select min(id) as i from room_messages where room_id=$1',[id]))[0].i;
ok('owner can delete a message; others cannot',(await err('delete_message',[id,b.token,mid]))==='not_owner'&&(await call('delete_message',[id,a.token,mid])).ok===true);
ok('chat on an unknown room fails',(await err('send_room_message',['zzzzzzzz',a.token,null,'A','preset','hello']))==='no_room');

// ---- accounts: saved games
const U1='11111111-1111-1111-1111-111111111111',U2='22222222-2222-2222-2222-222222222222';
await q(`insert into auth.users(id,email) values ($1,'a@x.io'),($2,'b@x.io')`,[U1,U2]);
const as=async u=>{await q(`select set_config('test.uid',$1,false)`,[u||''])};
await as(null);
ok('saving needs sign-in',(await err('save_game',[null,'go','t','{"a":1}']))==='not_signed_in');
await as(U1);
const s1=await call('save_game',[null,'go','  My\u0001 game ','{"moves":[1,2]}']);
ok('save returns a row without the data',s1.id&&s1.title==='My game'&&s1.data===undefined,JSON.stringify(s1));
ok('unknown game refused',(await err('save_game',[null,'shogi','t','{}']))==='bad_game');
ok('non-object data refused',(await err('save_game',[null,'go','t','[1]']))==='bad_data');
ok('oversized data refused',(await err('save_game',[null,'go','t',JSON.stringify({x:'a'.repeat(210000)})]))==='bad_data');
const s2=await call('save_game',[s1.id,'go','Renamed','{"moves":[1,2,3]}']);
ok('saving with your own id overwrites',s2.id===s1.id&&s2.title==='Renamed'&&(await q('select count(*)::int n from saved_games where user_id=$1',[U1]))[0].n===1);
await as(U2);
const s3=await call('save_game',[s1.id,'go','Hijack','{"x":1}']);
ok("another user cannot overwrite your save (a new one is made)",s3.id!==s1.id&&(await q('select title from saved_games where id=$1',[s1.id]))[0].title==='Renamed');
await call('delete_saved_game',[s1.id]);
ok("another user cannot delete your save",(await q('select count(*)::int n from saved_games where id=$1',[s1.id]))[0].n===1);
await as(U1);
for(let k=0;k<49;k++)await call('save_game',[null,'chess','g'+k,'{}']);
ok('51st save is refused',(await err('save_game',[null,'chess','x','{}']))==='too_many_saves');
await call('delete_saved_game',[s1.id]);
ok('owner can delete a save',(await q('select count(*)::int n from saved_games where id=$1',[s1.id]))[0].n===0);
await call('delete_my_account',[]);
ok('deleting the account removes its saves',(await q('select count(*)::int n from saved_games where user_id=$1',[U1]))[0].n===0&&(await q('select count(*)::int n from saved_games where user_id=$1',[U2]))[0].n===1);
await as(null);

ok('cleanup removes only stale rooms',await (async()=>{await q(`update rooms set updated_at = now() - interval '8 days' where id=$1`,[id]);const n=(await q('select public.cleanup_rooms() as n'))[0].n;return n===1})());
console.log(bad?bad+' FAILED':'all SQL tests passed');process.exit(bad?1:0);
