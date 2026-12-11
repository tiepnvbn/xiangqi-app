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
const PRESETS=['good_game','nice_move','oops','thinking','rematch','thanks','hello','gg_wp','e_thumb','e_wow','e_sweat','e_pray'];
const h32=s=>{let o='';for(let k=0;k<4;k++){let h=2166136261+k*7919;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}o+=(h>>>0).toString(16).padStart(8,'0')}return o};
const own=(x,t)=>{if(seatOf(x,t)!==x.room.owner_seat)E('not_owner')};
export const mockTransport={
  name:'mock',
  async createRoom({game,config,baseMs,seat,name}){const d=load();let id;do id=rid();while(d[id]);const s=seat===0||seat===1?seat:(Math.random()<.5?0:1),t=tok();
    if(!['xiangqi','chess','caro','go'].includes(game))E('bad_game');if(baseMs<0||baseMs>10800000)E('bad_clock');
    const room={id,game,config:config||{},moves:[],ply:0,players:s===0?[nameOf(name),null]:[null,nameOf(name)],seated:s===0?[true,false]:[false,true],result:null,reason:null,base_ms:baseMs||0,time_left:[baseMs||0,baseMs||0],last_move_at:null,draw_offer:-1,rematch:null,created_at:new Date().toISOString(),owner_seat:s,guest_chat:'off',chat_keep_days:3,chat_muted:[false,false]};
    d[id]={room,tokens:s===0?[t,null]:[null,t],messages:[],grants:{},nextMsg:1};put(d,id,room);return{room,seat:s,token:t}},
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
  // ---- chat: same rules as the SQL functions
  async sendMessage({id,token,cid,name,kind,body}){const d=load(),x=get(d,id),r=x.room;x.messages=x.messages||[];x.grants=x.grants||{};
    if(kind==='preset'){if(!PRESETS.includes(body))E('bad_message')}else if(kind==='text'){body=String(body||'').replace(/[\u0000-\u001f\u007f]+/g,' ').trim();if(body.length<1||body.length>200)E('bad_message')}else E('bad_message');let seat=seatOf(x,token),gid=null,nm=nameOf(name);
    if(seat!==null){if(r.chat_muted[seat])E('muted')}
    else{if(!cid||cid.length<16||cid.length>80)E('not_allowed');gid=h32(cid);const g=x.grants[gid];if(g&&(g.role==='muted'||g.role==='banned'))E('muted');if(!(g&&g.role==='allowed')&&r.guest_chat!=='on')E('not_allowed');seat=-1}
    if(seat===-1&&kind==='text'&&/(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|io|vn|cn|me|gg|ly|co|tv|xyz)\b|\d[\d\s.-]{7,}\d|@[a-z0-9_]{3,}|\b(zalo|telegram|wechat|whatsapp|facebook|fb|line)\b)/i.test(body))E('no_links');
    const last=x.messages.filter(m=>m.seat===seat&&m.guest_id===gid).pop();if(last&&Date.now()-Date.parse(last.created_at)<1000)E('rate_limited');
    if(x.messages.length>=300)E('room_full');
    const m={id:x.nextMsg++,room_id:id,seat,guest_id:gid,name:nm,kind,body,created_at:new Date().toISOString()};x.messages.push(m);save(d);bc&&bc.postMessage({t:'chat',id});return m},
  async chatStatus({id,token,cid}){const d=load(),x=get(d,id),r=x.room,seat=seatOf(x,token);
    if(seat!==null)return{role:seat===r.owner_seat?'owner':'player',seat,can_write:!(r.chat_muted[seat]&&seat!==r.owner_seat),guest_id:null,grant:null};
    const gid=cid&&cid.length>=16?h32(cid):null,g=(x.grants||{})[gid];
    return{role:'guest',seat:-1,can_write:!!((g&&g.role==='allowed')||(r.guest_chat==='on'&&!(g&&['muted','banned'].includes(g.role)))),guest_id:gid,grant:g?g.role:null}},
  async setGuestChat({id,token,mode}){const d=load(),x=get(d,id),r={...x.room};own(x,token);if(!['off','ask','on'].includes(mode))E('bad_mode');r.guest_chat=mode;put(d,id,r);bc&&bc.postMessage({t:'chat',id});return r},
  async setChatKeep({id,token,days}){const d=load(),x=get(d,id),r={...x.room};own(x,token);if(!(days>=1&&days<=30))E('bad_days');r.chat_keep_days=days;return put(d,id,r)},
  async grantGuest({id,token,guest,name,role}){const d=load(),x=get(d,id);own(x,token);if(!['allowed','muted','banned'].includes(role)||!guest||guest.length!==32)E('bad_grant');x.grants=x.grants||{};x.grants[guest]={room_id:id,guest_id:guest,name:nameOf(name),role,updated_at:new Date().toISOString()};save(d);bc&&bc.postMessage({t:'chat',id});return{ok:true}},
  async muteSeat({id,token,seat,muted}){const d=load(),x=get(d,id),r={...x.room};own(x,token);if(![0,1].includes(seat)||seat===r.owner_seat)E('bad_seat');r.chat_muted=[...r.chat_muted];r.chat_muted[seat]=!!muted;put(d,id,r);bc&&bc.postMessage({t:'chat',id});return r},
  async requestChat({id,cid,name}){const d=load(),x=get(d,id);if(!cid||cid.length<16||cid.length>80)E('not_allowed');const gid=h32(cid);x.grants=x.grants||{};const g=x.grants[gid];if(g&&['muted','banned'].includes(g.role))E('muted');
    if(!g){x.grants[gid]={room_id:id,guest_id:gid,name:nameOf(name),role:'requested',updated_at:new Date().toISOString()};save(d);bc&&bc.postMessage({t:'chat',id})}return{ok:true,guest_id:gid}},
  async deleteMessage({id,token,msg}){const d=load(),x=get(d,id);own(x,token);x.messages=(x.messages||[]).filter(m=>m.id!==msg);save(d);bc&&bc.postMessage({t:'chat',id});return{ok:true}},
  async getMessages(id){const d=load();return d[id]?(d[id].messages||[]):[]},
  async getGrants(id){const d=load();return d[id]?Object.values(d[id].grants||{}):[]},
  subscribeChat(id,onChange){const h=e=>{if(e.data.id===id&&e.data.t==='chat')onChange()};bc&&bc.addEventListener('message',h);return()=>bc&&bc.removeEventListener('message',h)},
  async serverNow(){return Date.now()},
  subscribe(id,{onRoom,onPresence,me}){const peers=new Map();let last='';
    const announce=()=>bc&&bc.postMessage({t:'here',id,key:me.key,seat:me.seat,name:me.name,at:Date.now()});
    const emit=()=>{const now=Date.now();for(const[k,v]of peers)if(now-v.at>6000)peers.delete(k);const list=[{seat:me.seat,name:me.name},...[...peers.values()].map(v=>({seat:v.seat,name:v.name}))];const s=JSON.stringify(list);if(s!==last){last=s;onPresence(list)}};
    const h=e=>{const m=e.data;if(m.id!==id)return;if(m.t==='room')onRoom(m.room);if(m.t==='here'&&m.key!==me.key){const isNew=!peers.has(m.key);peers.set(m.key,m);if(isNew)announce();emit()}if(m.t==='bye'){peers.delete(m.key);emit()}};
    bc&&bc.addEventListener('message',h);announce();emit();const iv=setInterval(()=>{announce();emit()},2000);
    return()=>{clearInterval(iv);bc&&(bc.postMessage({t:'bye',id,key:me.key}),bc.removeEventListener('message',h))}}};
