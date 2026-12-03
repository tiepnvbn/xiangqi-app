// In-browser stand-in for Supabase, used for development and automated tests (open the app with ?mock=1).
// Rooms live in localStorage and tabs of the same browser talk through BroadcastChannel, so two tabs can play each other with no server.
// It follows the same rules as supabase/schema.sql (seat tokens, turn order, clock from ply 2, first result wins).
const KEY='mock_rooms_v1',bc=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('mock_rooms'):null;
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return{}}};
const save=d=>localStorage.setItem(KEY,JSON.stringify(d));
const rid=()=>Array.from({length:8},()=>'0123456789abcdef'[Math.random()*16|0]).join('');
const tok=()=>Array.from({length:48},()=>'0123456789abcdef'[Math.random()*16|0]).join('');
const nameOf=n=>String(n||'Guest').trim().slice(0,24)||'Guest';
const seatOf=(s,t)=>!t||!s?null:s.tokens[0]===t?0:s.tokens[1]===t?1:null;
const E=m=>{throw new Error(m)};
function put(d,id,room){room.updated_at=new Date().toISOString();d[id].room=room;save(d);bc&&bc.postMessage({t:'room',id,room});return room}
function get(d,id){return d[id]||E('no_room')}
const noWait=r=>r.seated[0]&&r.seated[1];
export const mockTransport={
  name:'mock',
  async createRoom({game,config,baseMs,seat,name}){const d=load();let id;do id=rid();while(d[id]);const s=seat===0||seat===1?seat:(Math.random()<.5?0:1),t=tok();
    if(!['xiangqi','chess','caro'].includes(game))E('bad_game');if(baseMs<0||baseMs>10800000)E('bad_clock');
    const room={id,game,config:config||{},moves:[],ply:0,players:s===0?[nameOf(name),null]:[null,nameOf(name)],seated:s===0?[true,false]:[false,true],result:null,reason:null,base_ms:baseMs||0,time_left:[baseMs||0,baseMs||0],last_move_at:null,draw_offer:-1,rematch:null,created_at:new Date().toISOString()};
    d[id]={room,tokens:s===0?[t,null]:[null,t]};put(d,id,room);return{room,seat:s,token:t}},
  async joinRoom({id,token,name}){const d=load(),x=get(d,id),r={...x.room};let seat=-1,t=null;
    const mine=seatOf(x,token);if(mine!==null){seat=mine;t=token}else if(!r.seated[0])seat=0;else if(!r.seated[1])seat=1;
    if(seat>=0&&!t){t=tok();x.tokens[seat]=t;r.seated=[...r.seated];r.seated[seat]=true;r.players=[...r.players];r.players[seat]=nameOf(name);put(d,id,r)}
    return{room:d[id].room,seat,token:t}},
  async getRoom(id){const d=load();return d[id]?d[id].room:null},
  async makeMove({id,token,ply,move}){const d=load(),x=get(d,id),r={...x.room};if(!/^[A-Za-z0-9=+#,\-]{1,32}$/.test(move||''))E('bad_move');
    if(r.result!==null)E('game_over');const seat=seatOf(x,token);if(seat===null)E('not_seated');if(!noWait(r))E('waiting_for_opponent');
    if(r.ply!==ply)E('out_of_sync');if(seat!==r.ply%2)E('not_your_turn');
    let tl=[...r.time_left];
    if(r.base_ms>0&&r.ply>=2){const left=tl[seat]-(Date.now()-Date.parse(r.last_move_at));if(left<=0){tl[seat]=0;r.result=String(1-seat);r.reason='timeout';r.time_left=tl;return put(d,id,r)}tl[seat]=left}
    r.moves=[...r.moves,move];r.ply++;r.time_left=tl;r.last_move_at=new Date().toISOString();r.draw_offer=-1;return put(d,id,r)},
  async setResult({id,token,result,reason}){const d=load(),x=get(d,id),r={...x.room};if(!['0','1','d'].includes(result))E('bad_result');if(!/^[a-z_]{1,24}$/.test(reason||''))E('bad_reason');
    if(seatOf(x,token)===null)E('not_seated');if(r.result===null){r.result=result;r.reason=reason;r.draw_offer=-1;return put(d,id,r)}return r},
  async resign({id,token}){const d=load(),x=get(d,id),r={...x.room},s=seatOf(x,token);if(s===null)E('not_seated');if(r.result===null){r.result=String(1-s);r.reason='resign';r.draw_offer=-1;return put(d,id,r)}return r},
  async offerDraw({id,token}){const d=load(),x=get(d,id),r={...x.room},s=seatOf(x,token);if(s===null)E('not_seated');if(r.result!==null)E('game_over');r.draw_offer=s;return put(d,id,r)},
  async respondDraw({id,token,accept}){const d=load(),x=get(d,id),r={...x.room},s=seatOf(x,token);if(s===null)E('not_seated');if(r.result!==null)E('game_over');
    if(![0,1].includes(r.draw_offer)||r.draw_offer===s)E('no_offer');if(accept){r.result='d';r.reason='agreement'}r.draw_offer=-1;return put(d,id,r)},
  async claimTimeout({id}){const d=load(),x=get(d,id),r={...x.room};if(r.result===null&&r.base_ms>0&&r.ply>=2&&noWait(r)){const m=r.ply%2;
    if(Date.now()-Date.parse(r.last_move_at)>=r.time_left[m]){r.result=String(1-m);r.reason='timeout';r.time_left=[...r.time_left];r.time_left[m]=0;return put(d,id,r)}}return r},
  async setRematch({id,token,newId}){const d=load(),x=get(d,id),r={...x.room};if(!/^[0-9a-f]{8}$/.test(newId||''))E('bad_room');if(seatOf(x,token)===null)E('not_seated');if(r.result===null)E('game_not_over');
    if(r.rematch===null){r.rematch=newId;return put(d,id,r)}return r},
  async serverNow(){return Date.now()},
  subscribe(id,{onRoom,onPresence,me}){const peers=new Map();let last='';
    const announce=()=>bc&&bc.postMessage({t:'here',id,key:me.key,seat:me.seat,name:me.name,at:Date.now()});
    const emit=()=>{const now=Date.now();for(const[k,v]of peers)if(now-v.at>6000)peers.delete(k);const list=[{seat:me.seat,name:me.name},...[...peers.values()].map(v=>({seat:v.seat,name:v.name}))];const s=JSON.stringify(list);if(s!==last){last=s;onPresence(list)}};
    const h=e=>{const m=e.data;if(m.id!==id)return;if(m.t==='room')onRoom(m.room);if(m.t==='here'&&m.key!==me.key){const isNew=!peers.has(m.key);peers.set(m.key,m);if(isNew)announce();emit()}if(m.t==='bye'){peers.delete(m.key);emit()}};
    bc&&bc.addEventListener('message',h);announce();emit();const iv=setInterval(()=>{announce();emit()},2000);
    return()=>{clearInterval(iv);bc&&(bc.postMessage({t:'bye',id,key:me.key}),bc.removeEventListener('message',h))}}};
