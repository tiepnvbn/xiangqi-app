// "Continue where you left off": the running local game is remembered in this browser (one slot, the most recent game of any kind).
import {useEffect,useRef} from 'react';
const K='last_game_v1';
export const getLast=()=>{try{const o=JSON.parse(localStorage.getItem(K));return o&&typeof o.game==='string'&&o.data&&typeof o.data==='object'?o:null}catch(e){return null}};
const put=o=>{try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}};
export const clearLast=game=>{try{const o=getLast();if(o&&(!game||o.game===game))localStorage.removeItem(K)}catch(e){}};
// Call inside a game: n = moves played, over = game finished, online = online room (never stored), getSave() -> {title,data}
export function useAutoSave({game,n,over,online,getSave}){
  const f=useRef(getSave),p=useRef(n);f.current=getSave;
  useEffect(()=>{if(online)return;const was=p.current;p.current=n;
    if(over||n===0){if(over||was>0)clearLast(game);return}
    const id=setTimeout(()=>{try{const s=f.current();put({game,title:s.title,data:s.data,ts:Date.now()})}catch(e){}},300);return()=>clearTimeout(id)},[n,over,online]);}
