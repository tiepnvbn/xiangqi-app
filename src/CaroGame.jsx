import {useEffect,useMemo,useRef,useState} from 'react';
import {t,useLang} from './i18n.js';
import {winAt,newBoard,playerAt,SIZES} from './caro.js';
import {CARO_LEVELS} from './caroAI.js';
import {OnlineSetup} from './NewRoom.jsx';
import {makeHost} from './engineHost.js';
import {consumeLoad} from './account/store.js';
import {SaveButton,ShareButton} from './account/AccountUI.jsx';
import {useAutoSave} from './account/last.js';
import {useGameSound} from './sound.js';
const CS=32;
const ld=(k,d)=>{try{const v=localStorage.getItem('caro_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem('caro_'+k,JSON.stringify(v))}catch(e){}};
export default function CaroGame({onHome,online}){
  const [L]=useState(()=>online?null:consumeLoad('caro')),D=L&&L.data&&typeof L.data==='object'?L.data:null;
  const [N,setN]=useState(()=>online?(SIZES.includes(online.config.n)?online.config.n:15):D&&SIZES.includes(D.N)?D.N:SIZES.includes(ld('N',15))?ld('N',15):15),[rule,setRule]=useState(()=>online?(online.config.rule==='vn'?'vn':'free'):D&&(D.rule==='vn'||D.rule==='free')?D.rule:ld('rule','free')),[vsRaw,setVs]=useState(()=>D&&(D.vs==='ai'||D.vs==='two')?D.vs:ld('vs','ai')),[lv,setLv]=useState(()=>Math.min(CARO_LEVELS.length-1,Math.max(0,D&&Number.isInteger(D.lv)?D.lv:ld('lv',2)))),[human,setHuman]=useState(()=>D&&D.human===2?2:1);
  const [showOn,setShowOn]=useState(false);
  const [moves,setMoves]=useState(()=>D&&Array.isArray(D.moves)?D.moves.filter(m=>m&&Number.isInteger(m.i)&&m.i>=0&&m.i<N*N&&(m.p===1||m.p===2)).slice(0,N*N):[]),[busy,setBusy]=useState(false),[hover,setHover]=useState(null),[note,setNote]=useState('');
  const vs=online?'two':vsRaw;
  const wk=useRef(),job=useRef(0);
  const b=useMemo(()=>{const a=newBoard(N);for(const m of moves)a[m.i]=m.p;return a},[moves,N]);
  const last=moves.length?moves[moves.length-1]:null,win=useMemo(()=>last?winAt(b,N,last.i,rule):null,[b,last,N,rule]);
  const draw=!win&&moves.length>=N*N,over=!!win||draw,turn=playerAt(moves.length),ai=vs==='ai';
  const meP=online?(online.seat>=0?online.seat+1:null):(ai?human:null);
  useGameSound({n:moves.length,kind:'stone',outcome:over?(win?(meP&&last.p!==meP?'lose':'win'):'draw'):null,rec:(online?(meP?{game:'caro',mode:'online',opp:online.opp,id:online.id}:null):ai?{game:'caro',mode:'ai',lv}:null)});
  // online: follow the room's move list (X = first seat); report five-in-a-row / full board
  const fromRoom=ms=>ms.map((m,k)=>({i:+m,p:playerAt(k)})).filter(m=>Number.isInteger(m.i)&&m.i>=0&&m.i<N*N);
  const onMoves=online?online.moves.join('|'):'';
  useEffect(()=>{if(online&&onMoves!==moves.map(m=>m.i).join('|'))setMoves(fromRoom(online.moves))},[onMoves]);
  useEffect(()=>{if(!online||online.spectator||online.result!==null||moves.length!==online.ply)return;
    if(win)online.report(String(last.p-1),'five');else if(draw)online.report('d','full')},[moves,online&&online.result,online&&online.ply]);
  const reset=()=>{job.current++;setMoves([]);setBusy(false);setNote('')};
  const set=(k,fn,v)=>{fn(v);sv(k,v);reset()};
  useEffect(()=>()=>{wk.current&&wk.current.terminate()},[]);
  useEffect(()=>{
    if(!ai||over||turn===human)return;
    wk.current??=makeHost(()=>new Worker(new URL('./caro.worker.js',import.meta.url),{type:'module'}),()=>import('./caroAI.js').then(m=>d=>{const r=m.thinkCaro(d);return{move:r&&r.move,info:r&&{depth:r.depth,ms:r.ms}}}));
    const id=++job.current;setBusy(true);
    wk.current.run({id,board:b,N,player:turn,level:lv,rule},d=>{if(d.id!==job.current)return;setBusy(false);if(d.error){setNote('The AI failed: '+d.error);return}
      if(d.move!=null){setMoves(m=>[...m,{i:d.move,p:turn}]);if(d.info&&d.info.depth>1)setNote(`AI looked ${d.info.depth} moves ahead in ${(d.info.ms/1000).toFixed(1)}s`);else setNote('')}});
    return()=>{job.current++;setBusy(false)};
  },[moves,N,rule,vs,lv,human,over]);
  const click=i=>{if(over||b[i])return;if(busy){setNote('The AI is thinking… tap again once it has moved.');return}if(online){if(online.spectator){setNote('You are watching this game.');return}if(!online.both){setNote('Waiting for your opponent to join.');return}if(!online.canMove||turn!==online.seat+1){setNote(online.result!==null?'The game is over.':'Wait for your opponent to move.');return}}
    if(ai&&turn!==human)return;setNote('');setMoves(m=>[...m,{i,p:turn}]);
    if(online)online.send(String(i),moves.length).then(r=>{if(!r.ok&&r.room)setMoves(fromRoom(r.room.moves))})};
  const undo=()=>{if(!moves.length)return;const k=ai&&turn===human?2:1;setMoves(m=>m.slice(0,Math.max(0,m.length-k)));setNote('')};
  const name=p=>p===1?'X':'O',who=p=>!ai?name(p):p===human?`You (${name(p)})`:`AI (${name(p)})`;
  const status=win?`${ai?(last.p===human?'You win! 🎉':'The AI wins'):`${name(last.p)} wins!`} — five in a row`:draw?'Draw: the board is full':online&&online.result!==null?'Game over':`${who(turn)} to move`+(busy?' (thinking…)':'');
  const size=N*CS,winSet=new Set(win||[]),wl=win&&win.length?[win[0],win[win.length-1]]:null,xy=i=>[(i%N)*CS+CS/2,((i/N)|0)*CS+CS/2];
  const lines=[];for(let k=0;k<=N;k++){lines.push(<path key={'h'+k} d={`M0 ${k*CS}H${size}`}/>,<path key={'v'+k} d={`M${k*CS} 0V${size}`}/>)}
  const getSave=()=>({title:`Caro ${N}×${N} · ${moves.length} ${t('moves')}`,data:{N,rule,moves,vs:vsRaw,lv,human}});
  useAutoSave({game:'caro',n:moves.length,over:over,online:online,getSave});
  return <div className="wrap"><div className="boardbox sq">
    <svg className="board" viewBox={`0 0 ${size} ${size}`} style={{background:'#f1e6c8'}} onMouseLeave={()=>setHover(null)}>
      <g stroke="#a89c78" strokeWidth="1">{lines}</g>
      {last&&<rect x={(last.i%N)*CS+1} y={((last.i/N)|0)*CS+1} width={CS-2} height={CS-2} fill="rgba(255,214,0,.4)"/>}
      {[...winSet].map(i=><rect key={'w'+i} x={(i%N)*CS+1} y={((i/N)|0)*CS+1} width={CS-2} height={CS-2} fill="rgba(46,170,90,.35)"/>)}
      {b.map((p,i)=>{const[cx,cy]=xy(i);return <g key={i} onClick={()=>click(i)} onMouseEnter={()=>setHover(i)} style={{cursor:!p&&!over?'pointer':'default'}}>
        <rect x={(i%N)*CS} y={((i/N)|0)*CS} width={CS} height={CS} fill="transparent"/>
        {p===1&&<path d={`M${cx-8} ${cy-8}L${cx+8} ${cy+8}M${cx+8} ${cy-8}L${cx-8} ${cy+8}`} stroke="#d33" strokeWidth="3.5" strokeLinecap="round"/>}
        {p===2&&<circle cx={cx} cy={cy} r="9" fill="none" stroke="#2e86de" strokeWidth="3.5"/>}
        {!p&&hover===i&&!over&&(!ai||turn===human)&&!busy&&<g opacity=".3">{turn===1?<path d={`M${cx-8} ${cy-8}L${cx+8} ${cy+8}M${cx+8} ${cy-8}L${cx-8} ${cy+8}`} stroke="#d33" strokeWidth="3.5" strokeLinecap="round"/>:<circle cx={cx} cy={cy} r="9" fill="none" stroke="#2e86de" strokeWidth="3.5"/>}</g>}</g>})}
      {wl&&<line x1={xy(wl[0])[0]} y1={xy(wl[0])[1]} x2={xy(wl[1])[0]} y2={xy(wl[1])[1]} stroke="#1a8f4a" strokeWidth="5" strokeLinecap="round" opacity=".85"/>}
    </svg></div>
    <div className="panel">
      <div className="row"><button onClick={onHome}>{t('← All games')}</button></div>
      <h2 style={{margin:0}}>{t('Gomoku (Five in a Row)')}</h2><div className="msg">{t(status)}</div>
      {online&&online.bar}{note&&<div className="note">{t(note)}</div>}
      <div className="note" style={{color:'#bbb'}}>{t('Move ')}{moves.length}{last?` · last: ${String.fromCharCode(97+last.i%N)}${N-((last.i/N)|0)} by ${name(last.p)}`:''}</div>
      {!online&&<div className="row seg"><button className={ai&&!showOn?'on':''} onClick={()=>{setShowOn(false);set('vs',setVs,'ai')}}>{t('vs AI')}</button><button className={!ai&&!showOn?'on':''} onClick={()=>{setShowOn(false);set('vs',setVs,'two')}}>{t('2 players')}</button><button className={showOn?'on':''} onClick={()=>setShowOn(true)}>{t('Online')}</button></div>}
      {!online&&showOn&&<OnlineSetup game="caro" onGo={(id,g)=>{location.hash='#/room/'+(g||'x')+'/'+id}}/>}
      {ai&&!showOn&&<div className="row"><select value={lv} onChange={e=>set('lv',setLv,+e.target.value)}>{CARO_LEVELS.map((l,i)=><option key={i} value={i}>{t(l.name)}</option>)}</select>
        <select value={human} onChange={e=>{setHuman(+e.target.value);reset()}}><option value={1}>{t('You: X (first)')}</option><option value={2}>{t('You: O (second)')}</option></select></div>}
      {!online&&<>
      <div className="row"><select value={N} onChange={e=>set('N',setN,+e.target.value)}>{SIZES.map(s=><option key={s} value={s}>{s}×{s}{t(' board')}</option>)}</select>
        <label style={{display:'flex',gap:6,alignItems:'center',fontSize:14}}><input type="checkbox" checked={rule==='vn'} onChange={e=>set('rule',setRule,e.target.checked?'vn':'free')}/>{t('Blocked-both-ends rule')}</label></div>
      </>}
      <div className="note" style={{color:'#999'}}>{t(rule==='vn'?'Five in a row wins unless BOTH ends are blocked by the opponent (board edges do not block).':'Five or more in a row wins.')}</div>
      {!online&&<div className="row"><button onClick={undo} disabled={!moves.length}>{t('Undo')}</button><button onClick={reset}>{t('New game')}</button><SaveButton game="caro" slot={L&&L.id} getSave={getSave}/><ShareButton game="caro" getSave={getSave}/></div>}
    </div></div>}
