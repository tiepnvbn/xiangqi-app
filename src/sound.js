// Game sounds, synthesised with the Web Audio API (no audio files to download). Settings are remembered in the browser.
import {useEffect,useRef,useSyncExternalStore} from 'react';
import {addResult} from './account/history.js';
const KEY='snd_v1';
let cfg={on:true,vol:.7,moves:true,jingles:true,vib:false};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s==='object')cfg={...cfg,...s}}catch(e){}
cfg.vol=Math.min(1,Math.max(0,Number(cfg.vol)||0));
const subs=new Set();
export const getSound=()=>cfg;
export function setSound(p){cfg={...cfg,...p};try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}subs.forEach(f=>f())}
export const useSound=()=>useSyncExternalStore(f=>{subs.add(f);return()=>subs.delete(f)},()=>cfg,()=>cfg);

let ctx=null,master=null,noiseBuf=null;
function ac(){try{if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();master=ctx.createGain();master.connect(ctx.destination)}
  if(ctx.state==='suspended')ctx.resume();master.gain.value=cfg.vol;return ctx}catch(e){return null}}
// browsers only allow audio after a tap: unlock on the first one
if(typeof window!=='undefined'){const un=()=>{ac();window.removeEventListener('pointerdown',un);window.removeEventListener('keydown',un)};window.addEventListener('pointerdown',un);window.addEventListener('keydown',un)}

function tone(c,t,f,dur,{type='sine',g=.4,to=null,att=.004}={}){const o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  v.gain.setValueAtTime(0.0001,t);v.gain.exponentialRampToValueAtTime(g,t+att);v.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(v);v.connect(master);o.start(t);o.stop(t+dur+.02)}
function click(c,t,{f=1800,q=3,dur=.05,g=.5}={}){if(!noiseBuf){noiseBuf=c.createBuffer(1,c.sampleRate*.1,c.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=c.createBufferSource(),b=c.createBiquadFilter(),v=c.createGain();s.buffer=noiseBuf;b.type='bandpass';b.frequency.value=f;b.Q.value=q;
  v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(b);b.connect(v);v.connect(master);s.start(t);s.stop(t+dur+.02)}
const SOUNDS={
  move:c=>{const t=c.currentTime;click(c,t,{f:1700,g:.55});tone(c,t,190,.09,{g:.45,to:110})},                         // wooden click
  capture:c=>{const t=c.currentTime;click(c,t,{f:1200,g:.8,dur:.07});tone(c,t,150,.12,{g:.6,to:80});click(c,t+.07,{f:2200,g:.5});tone(c,t+.07,240,.09,{g:.35,to:120})},
  stone:c=>{const t=c.currentTime;tone(c,t,950,.07,{g:.35,to:520});click(c,t,{f:3000,q:2,dur:.03,g:.25})},          // stone on a wooden board
  stoneTake:c=>{const t=c.currentTime;SOUNDS.stone(c);tone(c,t+.06,700,.1,{g:.3,to:380});click(c,t+.06,{f:2400,dur:.05,g:.3})},
  check:c=>{const t=c.currentTime;tone(c,t,660,.14,{type:'triangle',g:.4});tone(c,t+.13,880,.2,{type:'triangle',g:.45})},
  win:c=>{const t=c.currentTime;[523,659,784,1047].forEach((f,i)=>tone(c,t+i*.11,f,.32,{type:'triangle',g:.4}))},
  lose:c=>{const t=c.currentTime;[392,330,262].forEach((f,i)=>tone(c,t+i*.16,f,.4,{type:'sine',g:.4}))},
  draw:c=>{const t=c.currentTime;tone(c,t,440,.25,{type:'triangle',g:.35});tone(c,t+.2,440,.3,{type:'triangle',g:.35})}};
const JINGLE=new Set(['check','win','lose','draw']);
export function play(name,force=false){
  if(!force){if(!cfg.on)return;if(JINGLE.has(name)?!cfg.jingles:!cfg.moves)return}
  const c=ac();if(c&&SOUNDS[name])try{SOUNDS[name](c)}catch(e){}
  if(cfg.vib&&!force&&navigator.vibrate)try{navigator.vibrate(name==='check'?[30,40,30]:JINGLE.has(name)?[60,40,60]:12)}catch(e){}}

// Call from a game: plays a sound when a move is added to the game, and a jingle when the game ends.
//  n = number of moves so far, kind = 'wood'|'stone', capture = the last move captured something, check = side to move is in check,
//  outcome = null | 'win' | 'lose' | 'draw' (from the viewpoint of the person looking at the screen)
export function useGameSound({n,kind='wood',capture=false,check=false,outcome=null,cc=0,rec=null}){
  const prev=useRef({n,outcome,cc});
  useEffect(()=>{const p=prev.current;prev.current={n,outcome,cc};
    if(n>p.n){if(n-p.n>2)return;                       // a whole game being loaded or replayed: stay quiet
      if(outcome&&!p.outcome){play(outcome);if(rec)addResult({...rec,outcome,moves:n})}else if(check)play('check');else{const cap=capture||cc>p.cc;play(cap?(kind==='stone'?'stoneTake':'capture'):(kind==='stone'?'stone':'move'))}}
    else if(outcome&&!p.outcome&&n===p.n){play(outcome);if(rec)addResult({...rec,outcome,moves:n})}},[n,outcome]);}
