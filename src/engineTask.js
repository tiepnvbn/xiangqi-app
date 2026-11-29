// One engine search for xiangqi / cờ úp, shared by the Web Worker and the main-thread fallback.
import {think} from './engine.js';
import {thinkUp} from './jieqiAI.js';
export function runTask(data){
  if(data.variant==='up'){const r=thinkUp(data);return{move:r&&r.move,info:r&&{depth:r.dets,ms:r.ms,dets:r.dets}}}
  const r=think(data);return{move:r&&r.move,info:r&&{depth:r.depth,ms:r.ms}}}
