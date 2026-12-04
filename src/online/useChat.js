import {useCallback,useEffect,useRef,useState} from 'react';
import {transport} from './transport.js';
import {playerName} from './useRoom.js';
// A random secret per browser, used to recognise a guest across messages. Only its hash is stored on the server.
const NS=(()=>{try{return new URLSearchParams(location.search).get('as')||''}catch(e){return''}})();
export const clientId=()=>{const k='client_id'+(NS?'_'+NS:'');try{let c=localStorage.getItem(k);if(!c||c.length<16){c=Array.from({length:32},()=>'0123456789abcdef'[Math.random()*16|0]).join('');localStorage.setItem(k,c)}return c}catch(e){return 'volatile-'+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)}};
export const PRESETS=[['good_game','Good game'],['nice_move','Nice move!'],['oops','Oops!'],['thinking','Thinking…'],['rematch','Rematch?'],['thanks','Thanks!'],['hello','Hello!'],['gg_wp','Good game, well played!'],['e_thumb','👍'],['e_wow','😮'],['e_sweat','😅'],['e_pray','🙏']];
export const presetText=k=>(PRESETS.find(p=>p[0]===k)||[0,k])[1];
// Chat state for one room: messages, guest permissions, what this browser may do, and the owner's controls.
export function useChat(id,room,getToken,enabled=true,applyRoom){
  const [msgs,setMsgs]=useState([]),[grants,setGrants]=useState([]),[status,setStatus]=useState(null),[seen,setSeen]=useState(0);
  const alive=useRef(true);
  const refresh=useCallback(async()=>{try{const [m,g,s]=await Promise.all([transport.getMessages(id),transport.getGrants(id),transport.chatStatus({id,token:getToken(),cid:clientId()})]);if(alive.current){setMsgs(m);setGrants(g);setStatus(s)}}catch(e){}},[id,getToken]);
  useEffect(()=>{alive.current=true;if(!enabled)return;refresh();const un=transport.subscribeChat(id,refresh);const iv=setInterval(()=>{if(!document.hidden)refresh()},5000);
    return()=>{alive.current=false;un&&un();clearInterval(iv)}},[id,enabled,refresh]);
  useEffect(()=>{if(enabled)refresh()},[room.guest_chat,(room.chat_muted||[]).join(),room.seated.join(),enabled,refresh]);
  const call=useCallback(async(fn,args)=>{try{const r=await transport[fn]({id,token:getToken(),cid:clientId(),name:playerName(),...args});if(r&&r.id&&r.updated_at&&applyRoom)applyRoom(r);await refresh();return{ok:true,r}}catch(e){await refresh();return{ok:false,error:String(e.message||e)}}},[id,getToken,refresh]);
  const mine=m=>!!status&&(status.seat>=0?m.seat===status.seat:m.guest_id&&m.guest_id===status.guest_id);
  const unread=msgs.filter(m=>m.id>seen&&!mine(m)).length;
  const requests=grants.filter(g=>g.role==='requested').length;
  return{msgs,grants,status,unread,requests,markSeen:()=>setSeen(msgs.length?msgs[msgs.length-1].id:0),mine,
    send:body=>call('sendMessage',{kind:'preset',body}),sendText:body=>call('sendMessage',{kind:'text',body}),request:()=>call('requestChat',{}),
    setMode:mode=>call('setGuestChat',{mode}),setKeep:days=>call('setChatKeep',{days}),
    grant:(guest,name,role)=>call('grantGuest',{guest,name,role}),muteSeat:(seat,muted)=>call('muteSeat',{seat,muted}),del:msg=>call('deleteMessage',{msg})};
}
