import {useState} from 'react';
import {useRoom} from './online/useRoom.js';
import OnlineBar,{roomUrl} from './online/OnlineBar.jsx';
import {isMock} from './online/transport.js';
import App from './App.jsx';
import ChessGame from './ChessGame.jsx';
import CaroGame from './CaroGame.jsx';
const LABELS={xiangqi:['Red (first)','Black'],chess:['White','Black'],caro:['X (first)','O']};
const Msg=({children,onHome})=><div className="hub"><div className="card" style={{display:'block'}}>{children}<div className="row" style={{marginTop:14}}><button onClick={onHome}>← All games</button></div></div></div>;
// Sticky strip shown to the room creator while nobody has joined yet, so the invite link is the first thing on a phone screen.
function WaitBar({room}){
  const [c,setC]=useState(false),url=roomUrl(room.game,room.id);
  const copy=async()=>{try{await navigator.clipboard.writeText(url);setC(true);setTimeout(()=>setC(false),1500)}catch(e){window.prompt('Copy this link:',url)}};
  const share=async()=>{if(navigator.share){try{await navigator.share({title:'Play with me',url})}catch(e){}}else copy()};
  return <div className="waitbar"><span>Waiting for your opponent… send them the link</span><button onClick={copy}>{c?'Copied ✓':'Copy link'}</button><button onClick={share}>Share</button></div>}
export default function RoomPage({id,onHome,onGo}){
  const r=useRoom(id);
  if(r.status==='loading')return <Msg onHome={onHome}><h2>Connecting…</h2><p>Joining room {id}{isMock?' (test mode)':''}</p></Msg>;
  if(r.status==='error'){const e=r.error;return <Msg onHome={onHome}>
    <h2>Cannot open this room</h2>
    {e==='no_room'?<p>This room does not exist or has expired. Ask your friend for a new link.</p>
     :e==='setup_needed'?<p>The online server is not set up yet: run <code>supabase/schema.sql</code> in the Supabase SQL Editor (see README), then reload.</p>
     :<p>{e}. Check your connection and reload.</p>}</Msg>}
  const {room,seat}=r,labels=LABELS[room.game];
  const online={seat,spectator:seat<0,moves:room.moves,ply:room.ply,result:room.result,config:room.config,canMove:r.canMove,both:r.both,
    send:r.actions.send,report:r.actions.report,
    bar:<OnlineBar room={room} seat={seat} presence={r.presence} actions={r.actions} now={r.now} both={r.both} labels={labels} onGo={onGo}/>};
  const props={key:id,online,onHome};
  const g=room.game==='chess'?<ChessGame {...props}/>:room.game==='caro'?<CaroGame {...props}/>:<App {...props} game="std"/>;
  return <>{!r.both&&room.result===null&&seat>=0&&<WaitBar room={room}/>}{g}</>}
