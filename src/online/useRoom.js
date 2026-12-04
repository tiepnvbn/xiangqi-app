import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {transport} from './transport.js';
// ?as=NAME separates identities inside one browser (used by the automated two-player tests; normal users never need it)
const NS=(()=>{try{return new URLSearchParams(location.search).get('as')||''}catch(e){return''}})(),K=k=>NS?k+'_'+NS:k;
const ld=k=>{try{return localStorage.getItem(K(k))}catch(e){return null}},sv=(k,v)=>{try{localStorage.setItem(K(k),v)}catch(e){}};
export const playerName=()=>{let n=ld('player_name');if(!n){n='Guest'+(1000+Math.floor(Math.random()*9000));sv('player_name',n)}return n};
export const setPlayerName=n=>sv('player_name',String(n||'').trim().slice(0,24));
export const saveToken=(id,t)=>t&&sv('room_token_'+id,t);
const tokKey=id=>'room_token_'+id;

// Joins a room (takes a free seat, or rejoins with the saved token, or becomes a spectator) and keeps it in sync.
export function useRoom(id){
  const [st,setSt]=useState({status:'loading',room:null,seat:-1,error:null});
  const [presence,setPresence]=useState([]);
  const ref=useRef({token:null,room:null,seat:-1,offset:0}),key=useRef(Math.random().toString(36).slice(2));
  const accept=useCallback(room=>{if(!room)return;const cur=ref.current.room;if(cur&&Date.parse(room.updated_at)<Date.parse(cur.updated_at))return;ref.current.room=room;setSt(s=>({...s,room}))},[]);
  useEffect(()=>{let dead=false,unsub=null,poll=null,onVis=null;
    (async()=>{try{
      const t0=Date.now(),[j,now]=await Promise.all([transport.joinRoom({id,token:ld(tokKey(id)),name:playerName()}),transport.serverNow().catch(()=>Date.now())]);
      if(dead)return;
      ref.current={token:j.token,room:j.room,seat:j.seat,offset:now-(t0+Date.now())/2};saveToken(id,j.token);
      setSt({status:'ready',room:j.room,seat:j.seat,error:null});
      unsub=transport.subscribe(id,{onRoom:accept,onPresence:setPresence,me:{key:key.current,seat:j.seat,name:playerName()}});
      const tick=async()=>{if(document.hidden)return;try{accept(await transport.getRoom(id))}catch(e){}};   // safety net if the realtime connection drops
      poll=setInterval(tick,5000);onVis=tick;document.addEventListener('visibilitychange',onVis);
    }catch(e){if(!dead)setSt({status:'error',room:null,seat:-1,error:String(e.message||e)})}})();
    return()=>{dead=true;unsub&&unsub();poll&&clearInterval(poll);onVis&&document.removeEventListener('visibilitychange',onVis)};
  },[id,accept]);
  const call=useCallback(async(fn,args)=>{
    try{const room=await transport[fn]({id,token:ref.current.token,...args});accept(room);return{ok:true,room}}
    catch(e){let room=ref.current.room;try{const fresh=await transport.getRoom(id);if(fresh){accept(fresh);room=fresh}}catch(_){}return{ok:false,error:String(e.message||e),room}}},[id,accept]);
  const actions=useMemo(()=>({
    send:(move,ply)=>call('makeMove',{move,ply}),
    report:(result,reason)=>call('setResult',{result,reason}),
    resign:()=>call('resign',{}),offerDraw:()=>call('offerDraw',{}),respondDraw:a=>call('respondDraw',{accept:a}),claimTimeout:()=>call('claimTimeout',{}),
    async rematch(){const room=ref.current.room;if(room.rematch)return room.rematch;
      const j=await transport.createRoom({game:room.game,config:room.config,baseMs:room.base_ms,seat:1-ref.current.seat,name:playerName()});saveToken(j.room.id,j.token);
      const r=await call('setRematch',{newId:j.room.id});return(r.room&&r.room.rematch)||j.room.id}
  }),[call]);
  const room=st.room,seat=st.seat;
  const both=!!room&&room.seated[0]&&room.seated[1];
  const canMove=!!room&&seat>=0&&both&&room.result===null&&seat===room.ply%2;
  return{status:st.status,error:st.error,room,seat,presence,actions,both,canMove,now:()=>Date.now()+ref.current.offset,token:()=>ref.current.token,applyRoom:accept};
}
