import {useState} from 'react';
import {t,useLang} from './i18n.js';
import {useRoom} from './online/useRoom.js';
import OnlineBar,{roomUrl} from './online/OnlineBar.jsx';
import {isMock} from './online/transport.js';
import App from './App.jsx';
import ChessGame from './ChessGame.jsx';
import GoGame from './GoGame.jsx';
import CaroGame from './CaroGame.jsx';
const LABELS={xiangqi:['Red (first)','Black'],chess:['White','Black'],caro:['X (first)','O'],go:['Black (first)','White']};
const Msg=({children,onHome})=><div className="hub"><div className="card" style={{display:'block'}}>{children}<div className="row" style={{marginTop:14}}><button onClick={onHome}>{t('← All games')}</button></div></div></div>;
// Sticky strip shown to the room creator while nobody has joined yet, so the invite link is the first thing on a phone screen.
function WaitBar({room}){
  const [c,setC]=useState(false),url=roomUrl(room.game,room.id);
  const copy=async()=>{try{await navigator.clipboard.writeText(url);setC(true);setTimeout(()=>setC(false),1500)}catch(e){window.prompt('Copy this link:',url)}};
  const share=async()=>{if(navigator.share){try{await navigator.share({title:'Play with me',url})}catch(e){}}else copy()};
  return <div className="waitbar"><span>{t('Waiting for your opponent… send them the link')}</span><button onClick={copy}>{c?t('Copied ✓'):t('Copy link')}</button><button onClick={share}>{t('Share')}</button></div>}
export default function RoomPage({id,onHome,onGo}){
  const r=useRoom(id);
  if(r.status==='loading')return <Msg onHome={onHome}><h2>{t('Connecting…')}</h2><p>{t('Joining room ')}{id}{isMock?t(' (test mode)'):''}</p></Msg>;
  if(r.status==='error'){const e=r.error;return <Msg onHome={onHome}>
    <h2>{t('Cannot open this room')}</h2>
    {e==='no_room'?<p>{t('This room does not exist or has expired. Ask your friend for a new link.')}</p>
     :e==='setup_needed'?<p>{t('The online server is not set up yet: run ')}<code>supabase/schema.sql</code>{t(' in the Supabase SQL Editor (see README), then reload.')}</p>
     :<p>{e}{t('. Check your connection and reload.')}</p>}</Msg>}
  const {room,seat}=r,labels=LABELS[room.game];
  const online={id:room.id,opp:(room.players&&seat>=0?room.players[1-seat]:'')||'',seat,spectator:seat<0,moves:room.moves,ply:room.ply,result:room.result,config:room.config,canMove:r.canMove,both:r.both,
    send:r.actions.send,report:r.actions.report,
    bar:<OnlineBar room={room} seat={seat} presence={r.presence} actions={r.actions} now={r.now} getToken={r.token} applyRoom={r.applyRoom} both={r.both} labels={labels} onGo={onGo}/>};
  const props={key:id,online,onHome};
  const g=room.game==='chess'?<ChessGame {...props}/>:room.game==='caro'?<CaroGame {...props}/>:room.game==='go'?<GoGame {...props}/>:<App {...props} game="std"/>;
  return <>{!r.both&&room.result===null&&seat>=0&&<WaitBar room={room}/>}{g}</>}
