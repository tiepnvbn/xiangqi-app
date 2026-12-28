// "Show moves" preference: the move list is hidden by default (less clutter while playing) and remembered per device.
import {useState} from 'react';
export function useShowMoves(){
  const [on,set]=useState(()=>{try{return localStorage.getItem('show_moves')==='1'}catch(e){return false}});
  return [on,()=>set(v=>{try{localStorage.setItem('show_moves',v?'0':'1')}catch(e){}return !v})]}
