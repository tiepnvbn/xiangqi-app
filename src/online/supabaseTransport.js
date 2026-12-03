// Talks to Supabase: reads rooms, calls the functions from supabase/schema.sql, listens for changes (Realtime) and presence.
import {SUPABASE_URL,SUPABASE_KEY} from './config.js';
let cl=null;
async function client(){if(!cl){const {createClient}=await import('@supabase/supabase-js');cl=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false},realtime:{params:{eventsPerSecond:10}}})}return cl}
const fail=e=>{const m=String((e&&e.message)||e||'error');throw new Error(/Could not find the function|schema cache|relation .* does not exist/i.test(m)?'setup_needed':m)};
async function rpc(fn,args){const c=await client();const {data,error}=await c.rpc(fn,args);if(error)fail(error);return data}
export const supabaseTransport={
  name:'supabase',
  createRoom:({game,config,baseMs,seat,name})=>rpc('create_room',{p_game:game,p_config:config||{},p_base_ms:baseMs||0,p_seat:seat??-1,p_name:name}),
  joinRoom:({id,token,name})=>rpc('join_room',{p_id:id,p_token:token||null,p_name:name}),
  async getRoom(id){const c=await client();const {data,error}=await c.from('rooms').select('*').eq('id',id).maybeSingle();if(error)fail(error);return data},
  makeMove:({id,token,ply,move})=>rpc('make_move',{p_id:id,p_token:token,p_ply:ply,p_move:move}),
  setResult:({id,token,result,reason})=>rpc('set_result',{p_id:id,p_token:token,p_result:result,p_reason:reason}),
  resign:({id,token})=>rpc('resign',{p_id:id,p_token:token}),
  offerDraw:({id,token})=>rpc('offer_draw',{p_id:id,p_token:token}),
  respondDraw:({id,token,accept})=>rpc('respond_draw',{p_id:id,p_token:token,p_accept:accept}),
  claimTimeout:({id})=>rpc('claim_timeout',{p_id:id}),
  setRematch:({id,token,newId})=>rpc('set_rematch',{p_id:id,p_token:token,p_new:newId}),
  async serverNow(){return Date.parse(await rpc('server_now',{}))},
  // onRoom(row) on every change, onPresence(list of {seat,name}) when people come and go. Returns an unsubscribe function.
  subscribe(id,{onRoom,onPresence,me}){let ch=null,dead=false;
    client().then(c=>{if(dead)return;
      ch=c.channel('room:'+id,{config:{presence:{key:me.key}}});
      ch.on('postgres_changes',{event:'*',schema:'public',table:'rooms',filter:`id=eq.${id}`},p=>{if(p.new&&p.new.id)onRoom(p.new)})
        .on('presence',{event:'sync'},()=>onPresence(Object.values(ch.presenceState()).flat()))
        .subscribe(s=>{if(s==='SUBSCRIBED')ch.track({seat:me.seat,name:me.name})})}).catch(()=>{});
    return()=>{dead=true;if(ch){try{ch.untrack();client().then(c=>c.removeChannel(ch))}catch(e){}}}}};
