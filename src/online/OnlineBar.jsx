import {useEffect,useRef,useState} from 'react';
import {t,useLang} from '../i18n.js';
import ChatPanel from './ChatPanel.jsx';
const fmt=ms=>{ms=Math.max(0,Math.ceil(ms/1000));const m=Math.floor(ms/60),s=ms%60;return m+':'+String(s).padStart(2,'0')};
const REASON={checkmate:'checkmate',stalemate:'stalemate',timeout:'time ran out',resign:'resignation',agreement:'agreement',rule:'the rules of the game',repetition:'repetition',five:'five in a row',score:'score',draw:'the rules of the game'};
export const roomUrl=(game,id)=>{try{return location.origin+location.pathname+'#/room/'+game+'/'+id}catch(e){return''}};
// Everything about the match that is not the board: players, clocks, invite link, resign / draw / rematch, result.
export default function OnlineBar({room,seat,presence,actions,now,getToken,applyRoom,both,labels,onGo}){
  const [tick,setTick]=useState(0),[confirm,setConfirm]=useState(false),[copied,setCopied]=useState(false),[busy,setBusy]=useState('');
  const claim=useRef(0);
  const live=room.result===null&&both,clocked=room.base_ms>0,running=live&&clocked&&room.ply>=2,mover=room.ply%2;
  useEffect(()=>{if(!running)return;const iv=setInterval(()=>setTick(t=>t+1),250);return()=>clearInterval(iv)},[running]);
  const left=s=>{let l=room.time_left[s];if(running&&s===mover)l-=now()-Date.parse(room.last_move_at);return l};
  useEffect(()=>{if(running&&left(mover)<=0&&Date.now()-claim.current>2000){claim.current=Date.now();actions.claimTimeout()}});   // the server decides; we only ask
  useEffect(()=>{setConfirm(false)},[room.ply,room.result]);
  const spectators=presence.filter(p=>p.seat===-1).length,online=s=>presence.some(p=>p.seat===s);
  const url=roomUrl(room.game,room.id),me=seat;
  const copy=async()=>{try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),1500)}catch(e){window.prompt('Copy this link:',url)}};
  const share=async()=>{if(navigator.share){try{await navigator.share({title:'Play with me',url})}catch(e){}}else copy()};
  const run=async(k,fn)=>{setBusy(k);try{await fn()}finally{setBusy('')}};
  const player=s=><div key={s} className={'pl'+(live&&mover===s?' turn':'')}>
    <span className={'dot'+(both?(s===me||online(s)?' on':''):' off')} title={t(s===me?'you':online(s)?'online':'offline')}/>
    <span className="nm">{room.players[s]||t('Waiting…')}{s===me?t(' (you)'):''}</span><span className="col">{t(labels[s])}</span>
    {clocked&&<span className={'clk'+(running&&s===mover?' run':'')+(left(s)<20000&&room.ply>=2?' low':'')}>{fmt(left(s))}</span>}</div>;
  let banner=null;
  if(room.result!==null){const w=room.result,why=REASON[room.reason]||room.reason;
    banner=w==='d'?`Draw — ${why}`:me<0?`${labels[+w]} wins — ${why}`:(+w===me?`You win — ${why}`:`You lose — ${why}`)}
  return <div className="onl">
    <div className="players">{player(0)}{player(1)}</div>
    {!both&&room.result===null&&<div className="invite"><div className="note">{t('Waiting for your opponent. Send them this link:')}</div>
      <div className="row"><input readOnly value={url} onFocus={e=>e.target.select()}/><button onClick={copy}>{copied?t('Copied ✓'):t('Copy')}</button><button onClick={share}>{t('Share')}</button></div></div>}
    {banner&&<div className="result">{t(banner)}</div>}
    {me>=0&&live&&<div className="row">
      {room.draw_offer===1-me?<><span className="note">{t('Opponent offers a draw')}</span><button onClick={()=>run('a',()=>actions.respondDraw(true))}>{t('Accept')}</button><button onClick={()=>run('d',()=>actions.respondDraw(false))}>{t('Decline')}</button></>
       :room.draw_offer===me?<span className="note">{t('Draw offered… waiting for an answer')}</span>
       :<button disabled={!!busy} onClick={()=>run('o',actions.offerDraw)}>{t('Offer draw')}</button>}
      {confirm?<><button className="danger" onClick={()=>run('r',actions.resign)}>{t('Confirm resign')}</button><button onClick={()=>setConfirm(false)}>{t('Cancel')}</button></>:<button onClick={()=>setConfirm(true)}>{t('Resign')}</button>}</div>}
    {room.result!==null&&me>=0&&<div className="row">{room.rematch
      ?<button className="on" onClick={()=>onGo(room.rematch)}>{t('Join rematch')}</button>
      :<button disabled={!!busy} onClick={()=>run('m',async()=>onGo(await actions.rematch()))}>{t('Rematch (swap sides)')}</button>}</div>}
    <ChatPanel room={room} getToken={getToken} applyRoom={applyRoom} labels={labels}/>
    <div className="note" style={{color:'#999'}}>{me<0?t('You are watching. '):''}{both&&me>=0&&!online(1-me)&&room.result===null?t('Opponent seems offline. '):''}{spectators>0?t(`👁 ${spectators} watching · `):''}<a href="#" onClick={e=>{e.preventDefault();copy()}} style={{color:'#9ab'}}>{copied?t('link copied'):t('copy invite link')}</a></div>
  </div>}
