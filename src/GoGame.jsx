import {useEffect,useMemo,useRef,useState} from 'react';
import {t,useLang} from './i18n.js';
import {SIZES,defaultKomi,replay,tryMove,areaScore,group,coord} from './go.js';
import {GO_LEVELS} from './goAI.js';
import {OnlineSetup} from './NewRoom.jsx';
import {makeHost} from './engineHost.js';
import {consumeLoad} from './account/store.js';
import {SaveButton,ShareButton} from './account/AccountUI.jsx';
import {useAutoSave} from './account/last.js';
import {useGameSound} from './sound.js';
const CS=32,KOMIS=[0,5.5,6.5,7,7.5];
const ld=(k,d)=>{try{const v=localStorage.getItem('go_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem('go_'+k,JSON.stringify(v))}catch(e){}};
const STARS={9:[2,4,6],13:[3,6,9],19:[3,9,15]};
const name=p=>p===1?'Black':'White';
export default function GoGame({onHome,online}){
  useLang();
  const [L]=useState(()=>online?null:consumeLoad('go')),D=L&&L.data&&typeof L.data==='object'?L.data:null;
  const [N,setN]=useState(()=>online?(SIZES.includes(online.config.n)?online.config.n:9):D&&SIZES.includes(D.N)?D.N:SIZES.includes(ld('N',9))?ld('N',9):9);
  const [komiRaw,setKomi]=useState(()=>online?(typeof online.config.komi==='number'?online.config.komi:defaultKomi(N)):D&&typeof D.komi==='number'?D.komi:ld('komi',null));
  const komi=komiRaw===null||komiRaw===undefined?defaultKomi(N):komiRaw;
  const [vsRaw,setVs]=useState(()=>D&&(D.vs==='ai'||D.vs==='two')?D.vs:ld('vs','ai')),[lv,setLv]=useState(()=>Math.min(GO_LEVELS.length-1,Math.max(0,D&&Number.isInteger(D.lv)?D.lv:ld('lv',2)))),[human,setHuman]=useState(()=>D&&D.human===2?2:1);
  const [showOn,setShowOn]=useState(false),[moves,setMoves]=useState(()=>D&&Array.isArray(D.moves)?D.moves.filter(m=>m==='p'||(Number.isInteger(m)&&m>=0&&m<N*N)).slice(0,N*N*4):[]),[busy,setBusy]=useState(false),[hover,setHover]=useState(null),[note,setNote]=useState('');
  const [dead,setDead]=useState(()=>new Set()),[confirmed,setConfirmed]=useState(false);
  const vs=online?'two':vsRaw,ai=vs==='ai',wk=useRef(),job=useRef(0);
  const pos=useMemo(()=>replay(N,moves),[moves,N]);
  const {b,turn,ended,last}=pos;
  // local games have a scoring phase (tap dead stones); online games are scored with every stone on the board counted as alive
  const scoring=ended&&!online&&!confirmed,done=ended&&(!!online||confirmed);
  const score=useMemo(()=>ended?areaScore(b,N,online?null:dead,komi):null,[ended,b,N,dead,komi,online]);
  const meG=online?(online.seat>=0?online.seat+1:null):(ai?human:null);
  useGameSound({n:moves.length,kind:'stone',cc:pos.caps[0]+pos.caps[1],outcome:done&&score?(meG&&score.winner!==meG?'lose':'win'):null,rec:(online?(meG?{game:'go',mode:'online',opp:online.opp,id:online.id}:null):ai?{game:'go',mode:'ai',lv}:null)});
  // online: follow the room's move list; report the score when both players have passed
  const fromRoom=ms=>ms.map(m=>m==='p'?'p':+m).filter(m=>m==='p'||(Number.isInteger(m)&&m>=0&&m<N*N));
  const onMoves=online?online.moves.join('|'):'';
  useEffect(()=>{if(online&&onMoves!==moves.map(m=>m==='p'?'p':String(m)).join('|'))setMoves(fromRoom(online.moves))},[onMoves]);
  useEffect(()=>{if(!online||online.spectator||online.result!==null||moves.length!==online.ply||!ended)return;online.report(String(score.winner-1),'score')},[moves,ended,online&&online.result,online&&online.ply]);
  const reset=()=>{job.current++;setMoves([]);setBusy(false);setNote('');setDead(new Set());setConfirmed(false)};
  const set=(k,fn,v)=>{fn(v);sv(k,v);reset()};
  useEffect(()=>()=>{wk.current&&wk.current.terminate()},[]);
  useEffect(()=>{
    if(!ai||ended||turn===human)return;
    wk.current??=makeHost(()=>new Worker(new URL('./go.worker.js',import.meta.url),{type:'module'}),()=>import('./goAI.js').then(m=>d=>{const r=m.thinkGo(d);return{move:r&&r.move,info:r&&r.info}}));
    const id=++job.current;setBusy(true);
    wk.current.run({id,board:Array.from(b),N,player:turn,level:lv,komi,histKeys:[...pos.hist],prevPass:!!(last&&last.pass)},d=>{if(d.id!==job.current)return;setBusy(false);
      if(d.error){setNote('The AI failed: '+d.error);return}
      if(d.move!=null){setMoves(m=>[...m,d.move]);setNote(d.move==='p'?'The AI passed.':'')}});
    return()=>{job.current++;setBusy(false)};
  },[moves,N,vs,lv,human,ended,komi]);
  const why=i=>{const p=turn;if(b[i])return'';return tryMove(b,N,i,p,null)?'Ko: you cannot recreate an earlier position.':'That move is not allowed: it would be suicide.'};
  const guard=()=>{if(online){if(online.spectator){setNote('You are watching this game.');return false}if(!online.both){setNote('Waiting for your opponent to join.');return false}if(!online.canMove||turn!==online.seat+1){setNote(online.result!==null?'The game is over.':'Wait for your opponent to move.');return false}}
    if(busy){setNote('The AI is thinking… tap again once it has moved.');return false}if(ai&&turn!==human)return false;return true};
  const push=m=>{setMoves(x=>[...x,m]);setNote('');if(online)online.send(m==='p'?'p':String(m),moves.length).then(r=>{if(!r.ok&&r.room)setMoves(fromRoom(r.room.moves))})};
  const click=i=>{
    if(scoring){if(!b[i])return;const g=group(b,N,i).stones,all=g.every(s=>dead.has(s));setDead(d=>{const n=new Set(d);for(const s of g)all?n.delete(s):n.add(s);return n});return}
    if(ended||b[i])return;if(!guard())return;
    if(!tryMove(b,N,i,turn,pos.hist)){setNote(why(i));return}push(i)};
  const pass=()=>{if(ended||!guard())return;push('p')};
  const undo=()=>{if(!moves.length)return;const k=ai&&turn===human&&!ended?2:ended&&ai?(last&&last.p===human?1:2):1;setMoves(m=>m.slice(0,Math.max(0,m.length-k)));setNote('');setDead(new Set());setConfirmed(false)};
  const resume=()=>{setMoves(m=>m.slice(0,-2));setDead(new Set());setConfirmed(false);setNote('')};
  const who=p=>!ai?name(p):p===human?`You (${name(p)})`:`AI (${name(p)})`;
  const margin=score?Math.abs(score.diff):0;
  const status=done?`${name(score.winner)} wins by ${margin}`:scoring?'Both players passed. Tap dead stones to remove them, then confirm.':online&&online.result!==null?'Game over':`${who(turn)} to move`+(busy?' (thinking…)':'');
  const size=(N+1)*CS,P=i=>[((i%N)+1)*CS,(((i/N)|0)+1)*CS];
  const lines=[];for(let k=0;k<N;k++){lines.push(<path key={'h'+k} d={`M${CS} ${(k+1)*CS}H${N*CS}`}/>,<path key={'v'+k} d={`M${(k+1)*CS} ${CS}V${N*CS}`}/>)}
  const stars=(STARS[N]||[]).flatMap(r=>(STARS[N]||[]).map(c=>[r,c]));
  const canPlay=!ended&&!busy&&(!ai||turn===human)&&(!online||(!online.spectator&&online.both&&online.canMove&&turn===online.seat+1));
  const getSave=()=>({title:`Go ${N}×${N} · ${moves.length} ${t('moves')}`,data:{N,komi,moves,vs:vsRaw,lv,human}});
  useAutoSave({game:'go',n:moves.length,over:ended,online:online,getSave});
  return <div className="wrap"><div className="boardbox sq">
    <svg className="board" viewBox={`0 0 ${size} ${size}`} style={{background:'#dcb35c'}} onMouseLeave={()=>setHover(null)}>
      <defs>
        <linearGradient id="go-bd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e8c47f"/><stop offset=".55" stopColor="#dcb35c"/><stop offset="1" stopColor="#c99d4d"/></linearGradient>
        <radialGradient id="go-b" cx=".34" cy=".3" r=".85"><stop offset="0" stopColor="#6d6d72"/><stop offset=".45" stopColor="#222226"/><stop offset="1" stopColor="#050506"/></radialGradient>
        <radialGradient id="go-w" cx=".34" cy=".3" r=".9"><stop offset="0" stopColor="#ffffff"/><stop offset=".6" stopColor="#eeeae0"/><stop offset="1" stopColor="#bdb7a8"/></radialGradient>
        <filter id="go-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.8"/></filter>
      </defs>
      <rect width={size} height={size} fill="url(#go-bd)"/>
      <g stroke="#6b4e1e" strokeWidth="1.2">{lines}</g>
      <g fill="#6b4e1e">{stars.map(([r,c])=><circle key={r+'-'+c} cx={(c+1)*CS} cy={(r+1)*CS} r="3.2"/>)}</g>
      {Array.from({length:N*N},(_,i)=>{const[cx,cy]=P(i),v=b[i],isDead=dead.has(i)&&!online;const own=score&&!v&&score.owner[i];
        return <g key={i} onClick={()=>click(i)} onMouseEnter={()=>setHover(i)} style={{cursor:(scoring&&v)||(!v&&canPlay)?'pointer':'default'}}>
          <rect x={cx-CS/2} y={cy-CS/2} width={CS} height={CS} fill="transparent"/>
          {v>0&&<g opacity={isDead?.35:1} pointerEvents="none"><ellipse cx={cx+2} cy={cy+3.5} rx={CS/2-2} ry={CS/2-3} fill="#000" opacity=".4" filter="url(#go-blur)"/>
            <circle cx={cx} cy={cy} r={CS/2-1.5} fill={v===1?'url(#go-b)':'url(#go-w)'} stroke={v===1?'#000':'#8d8778'} strokeWidth=".8"/>
            <ellipse cx={cx-4} cy={cy-5} rx="5" ry="3" fill="#fff" opacity={v===1?.28:.7} transform={`rotate(-30 ${cx-4} ${cy-5})`}/></g>}
          {own>0&&<rect x={cx-5} y={cy-5} width="10" height="10" fill={own===1?'#111':'#fff'} stroke="#555" strokeWidth=".8" opacity=".85"/>}
          {isDead&&v>0&&<path d={`M${cx-6} ${cy-6}L${cx+6} ${cy+6}M${cx+6} ${cy-6}L${cx-6} ${cy+6}`} stroke="#d33" strokeWidth="2.5"/>}
          {last&&!last.pass&&last.i===i&&<circle cx={cx} cy={cy} r="6" fill="none" stroke={v===1?'#fff':'#c00'} strokeWidth="2"/>}
          {!v&&canPlay&&hover===i&&<circle cx={cx} cy={cy} r={CS/2-2} fill={turn===1?'#1b1b1b':'#f6f4ee'} opacity=".4"/>}</g>})}
    </svg></div>
    <div className="panel">
      <div className="row"><button onClick={onHome}>{t('← All games')}</button></div>
      <h2 style={{margin:0}}>{t('Go (Weiqi)')}</h2><div className="msg">{t(status)}</div>
      {score&&<div className="note">{t(`Score: Black ${score.black} · White ${score.white} + komi ${komi}`)}</div>}
      {online&&online.bar}{note&&<div className="note">{t(note)}</div>}
      <div className="note" style={{color:'#bbb'}}>{t('Move ')}{pos.ply}{last?` · ${last.pass?t('Pass'):coord(last.i,N)} (${t(name(last.p))})`:''} · {t('Captured:')} ⚫ {pos.caps[0]} ⚪ {pos.caps[1]}</div>
      {!online&&<div className="row seg"><button className={ai&&!showOn?'on':''} onClick={()=>{setShowOn(false);set('vs',setVs,'ai')}}>{t('vs AI')}</button><button className={!ai&&!showOn?'on':''} onClick={()=>{setShowOn(false);set('vs',setVs,'two')}}>{t('2 players')}</button><button className={showOn?'on':''} onClick={()=>setShowOn(true)}>{t('Online')}</button></div>}
      {!online&&showOn&&<OnlineSetup game="go" onGo={(id,g)=>{location.hash='#/room/'+(g||'x')+'/'+id}}/>}
      {ai&&!showOn&&<div className="row"><select value={lv} onChange={e=>set('lv',setLv,+e.target.value)}>{GO_LEVELS.map((l,i)=><option key={i} value={i}>{t(l.name)}</option>)}</select>
        <select value={human} onChange={e=>{setHuman(+e.target.value);reset()}}><option value={1}>{t('You: Black (first)')}</option><option value={2}>{t('You: White (second)')}</option></select></div>}
      {!online&&!showOn&&<div className="row"><select value={N} onChange={e=>{const n=+e.target.value;setN(n);sv('N',n);setKomi(null);sv('komi',null);reset()}}>{SIZES.map(s=><option key={s} value={s}>{s}×{s}{t(' board')}</option>)}</select>
        <select value={komi} onChange={e=>set('komi',setKomi,+e.target.value)}>{[...new Set([...KOMIS,defaultKomi(N)])].sort((x,y)=>x-y).map(k=><option key={k} value={k}>{t('Komi')} {k}</option>)}</select></div>}
      {!online&&ai&&N>9&&<div className="note">{t('The AI is much stronger on 9×9 than on larger boards.')}</div>}
      {scoring&&<div className="row"><button className="on" onClick={()=>setConfirmed(true)}>{t('Confirm result')}</button><button onClick={resume}>{t('Resume play')}</button></div>}
      {!ended&&<div className="row"><button onClick={pass} disabled={!canPlay}>{t('Pass')}</button>{!online&&<button onClick={undo} disabled={!moves.length}>{t('Undo')}</button>}{!online&&<button onClick={reset}>{t('New game')}</button>}</div>}
      {ended&&!online&&<div className="row"><button onClick={undo} disabled={!moves.length}>{t('Undo')}</button><button onClick={reset}>{t('New game')}</button></div>}
      {!online&&<div className="row"><SaveButton game="go" slot={L&&L.id} getSave={getSave}/><ShareButton game="go" getSave={getSave}/></div>}
      <div className="note" style={{color:'#999'}}>{t(online?'Online games count every stone left on the board as alive: capture dead stones before you pass.':'Area scoring: stones plus surrounded empty points, with komi for White. Two passes in a row end the game.')}</div>
    </div></div>}
