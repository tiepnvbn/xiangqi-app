// Results of finished games vs the computer and online games, kept on this device (newest first, max 200).
import {useSyncExternalStore} from 'react';
const K='history_v1';
let list=(()=>{try{const a=JSON.parse(localStorage.getItem(K));return Array.isArray(a)?a.filter(x=>x&&x.game&&x.outcome):[]}catch(e){return[]}})();
const subs=new Set(),emit=()=>subs.forEach(f=>f()),save=()=>{try{localStorage.setItem(K,JSON.stringify(list))}catch(e){}};
export const useHistory=()=>useSyncExternalStore(f=>{subs.add(f);return()=>subs.delete(f)},()=>list,()=>list);
// entry: {game, mode:'ai'|'online', outcome:'win'|'lose'|'draw', moves, lv?, opp?, id?}
export function addResult(e){if(!e||!['win','lose','draw'].includes(e.outcome))return;
  if(e.id&&list.some(x=>x.id===e.id))return;                                  // an online room is only counted once
  list=[{game:e.game,mode:e.mode,outcome:e.outcome,moves:e.moves|0,lv:e.lv??null,opp:e.opp?String(e.opp).slice(0,24):'',id:e.id||'',ts:Date.now()},...list].slice(0,200);save();emit()}
export function clearHistory(){list=[];save();emit()}
export function summarize(h){const out={};for(const x of h){const g=out[x.game]??={ai:{win:0,lose:0,draw:0},online:{win:0,lose:0,draw:0}};g[x.mode][x.outcome]++}return out}
