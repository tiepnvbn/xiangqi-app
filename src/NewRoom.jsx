import {SIZES,defaultKomi} from './go.js';
import {useState} from 'react';
import {t,useLang} from './i18n.js';
import {transport,isMock} from './online/transport.js';
import {playerName,setPlayerName,saveToken} from './online/useRoom.js';
const GAMES={xiangqi:{title:'Xiangqi',sides:['Red (moves first)','Black']},chess:{title:'Chess',sides:['White (moves first)','Black']},caro:{title:'Gomoku (Five in a Row)',sides:['X (moves first)','O']},go:{title:'Go (Weiqi)',sides:['Black (moves first)','White']}};
const TIMES=[[0,'No clock'],[180000,'3 min'],[300000,'5 min'],[600000,'10 min'],[900000,'15 min']];
// Reusable panel: used inline inside each game (mode "Online") and by the #/new/<game> page.
export function OnlineSetup({game,onGo}){
  useLang();
  const [ms,setMs]=useState(600000),[side,setSide]=useState(-1),[name,setName]=useState(playerName),[n,setN]=useState(game==='go'?9:15),[komi,setKomi]=useState(null),[rule,setRule]=useState('free'),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[code,setCode]=useState('');
  const create=async()=>{setBusy(true);setErr('');try{setPlayerName(name);
    const j=await transport.createRoom({game,config:game==='caro'?{n,rule}:game==='go'?{n,komi:komi===null?defaultKomi(n):komi}:{},baseMs:ms,seat:side,name:playerName()});saveToken(j.room.id,j.token);onGo(j.room.id,game)}
    catch(e){setErr(e.message==='setup_needed'?'The online server is not set up yet: run supabase/schema.sql in the Supabase SQL Editor (see README).':e.message);setBusy(false)}};
  const join=()=>{const m=code.match(/[0-9a-f]{8}/i);if(m)onGo(m[0].toLowerCase(),game);else setErr('Paste a room link or the 8-character code.')};
  return <div className="onlsetup">
    <div className="note">{t('Play a friend online: no sign-up. Create a room, send the link, play live.')}{isMock?t(' (test mode: same browser only)'):''}</div>
    <label className="note">{t('Your name')}<div className="row"><input value={name} maxLength={24} onChange={e=>setName(e.target.value)}/></div></label>
    <label className="note">{t('Time per player')}<div className="row">{TIMES.map(([v,l])=><button key={v} className={ms===v?'on':''} onClick={()=>setMs(v)}>{t(l)}</button>)}</div></label>
    <label className="note">{t('You play')}<div className="row"><button className={side===-1?'on':''} onClick={()=>setSide(-1)}>{t('Random')}</button><button className={side===0?'on':''} onClick={()=>setSide(0)}>{t(GAMES[game].sides[0])}</button><button className={side===1?'on':''} onClick={()=>setSide(1)}>{t(GAMES[game].sides[1])}</button></div></label>
    {game==='caro'&&<label className="note">{t('Board')}<div className="row"><select value={n} onChange={e=>setN(+e.target.value)}><option value={15}>15×15</option><option value={19}>19×19</option></select>
      <select value={rule} onChange={e=>setRule(e.target.value)}><option value="free">{t('Five or more wins')}</option><option value="vn">{t('Blocked-both-ends rule')}</option></select></div></label>}
    {game==='go'&&<label className="note">{t('Board')}<div className="row"><select value={n} onChange={e=>{setN(+e.target.value);setKomi(null)}}>{SIZES.map(s=><option key={s} value={s}>{s}×{s}</option>)}</select>
      <select value={komi===null?defaultKomi(n):komi} onChange={e=>setKomi(+e.target.value)}>{[...new Set([0,5.5,6.5,7,7.5,defaultKomi(n)])].sort((x,y)=>x-y).map(k=><option key={k} value={k}>{t('Komi')} {k}</option>)}</select></div></label>}
    {err&&<div className="msg" style={{color:'#e66'}}>{t(err)}</div>}
    <div className="row"><button className="on" disabled={busy} onClick={create}>{busy?t('Creating…'):t('Create room')}</button></div>
    <label className="note">{t('Have a link or code?')}<div className="row"><input placeholder={t('paste link or 8-character code')} value={code} onChange={e=>setCode(e.target.value)}/><button onClick={join}>{t('Join')}</button></div></label>
  </div>}
// Kept so old #/new/<game> links still work.
export default function NewRoom({game:g0,onHome,onGo}){
  useLang();
  const [game,setGame]=useState(GAMES[g0]?g0:'chess');
  return <div className="hub"><header><h1>{t('Play online with a friend')}</h1></header>
    <div className="card" style={{display:'block',maxWidth:560}}>
      <div className="row"><select value={game} onChange={e=>setGame(e.target.value)}>{Object.entries(GAMES).map(([k,v])=><option key={k} value={k}>{t(v.title)}</option>)}</select><button onClick={onHome}>{t('← All games')}</button></div>
      <OnlineSetup key={game} game={game} onGo={onGo}/></div></div>}
