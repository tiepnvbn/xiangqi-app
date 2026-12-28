import {useShowMoves} from './showMoves.js';
import {useEffect,useMemo,useRef,useState} from 'react';
import {t,useLang} from './i18n.js';
import {Chess} from 'chess.js';
import {OnlineSetup} from './NewRoom.jsx';
import {Stockfish,CHESS_LEVELS} from './stockfishClient.js';
import {consumeLoad} from './account/store.js';
import {SaveButton,ShareButton} from './account/AccountUI.jsx';
import {useAutoSave} from './account/last.js';
import {useGameSound} from './sound.js';
import {ChessDefs,BoardShade,Piece,SQ_LIGHT,SQ_DARK} from './ChessPieces.jsx';
const GLYPH={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const FILES='abcdefgh',START_FEN='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const ld=(k,d)=>{try{const v=localStorage.getItem('chess_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem('chess_'+k,JSON.stringify(v))}catch(e){}};
const sqXY=(sq,fl)=>{const c=FILES.indexOf(sq[0]),r=8-+sq[1];return[(fl?7-c:c)*50+25,(fl?7-r:r)*50+25]};
export default function ChessGame({onHome,online}){
  const [L]=useState(()=>online?null:consumeLoad('chess')),D=L&&L.data&&typeof L.data==='object'?L.data:null;
  const [startFen,setStartFen]=useState(()=>D&&typeof D.startFen==='string'&&D.startFen.length<100?D.startFen:START_FEN),[hist,setHist]=useState(()=>D&&Array.isArray(D.hist)?D.hist.filter(x=>typeof x==='string'&&x.length<12).slice(0,800):[]);        // hist = list of SAN strings played from startFen
  const [showOn,setShowOn]=useState(false),[vsRaw,setVs]=useState(()=>D&&(D.vs==='ai'||D.vs==='two')?D.vs:ld('vs','ai')),[lv,setLv]=useState(()=>Math.min(CHESS_LEVELS.length-1,Math.max(0,D&&Number.isInteger(D.lv)?D.lv:ld('lv',2)))),[human,setHuman]=useState(()=>D&&D.human==='b'?'b':'w'),[flip,setFlip]=useState(false);
  const [sel,setSel]=useState(null),[promo,setPromo]=useState(null),[view,setView]=useState(null),[busy,setBusy]=useState(false),[note,setNote]=useState(''),[msg,setMsg]=useState(''),[fenIn,setFenIn]=useState(''),[engine,setEngine]=useState('idle');
  const vs=online?'two':vsRaw;
  const [showMv,toggleMv]=useShowMoves();
  const sf=useRef(null),histRef=useRef(null);
  // positions after every ply (index 0 = start), plus verbose move info
  const {fens,moves,game}=useMemo(()=>{const c=new Chess(startFen),fens=[c.fen()],moves=[];for(const san of hist){let m;try{m=c.move(san)}catch(e){break}moves.push(m);fens.push(c.fen())}return{fens,moves,game:c}},[startFen,hist]);
  const n=hist.length,cur=view??n,shown=useMemo(()=>view===null?game:new Chess(fens[view]),[view,game,fens]);
  const turn=game.turn(),ai=vs==='ai',lastMove=cur>0?moves[cur-1]:null;
  const over=game.isGameOver(),inChk=shown.inCheck();
  const mate=game.isCheckmate(),winC=mate?(turn==='w'?'b':'w'):null,meC=online?(online.seat===0?'w':online.seat===1?'b':null):(ai?human:null);
  useGameSound({n:hist.length,capture:!!(moves.length&&moves[moves.length-1].captured),check:game.inCheck(),outcome:over?(mate?(meC&&winC!==meC?'lose':'win'):'draw'):null,rec:(online?(meC?{game:'chess',mode:'online',opp:online.opp,id:online.id}:null):ai?{game:'chess',mode:'ai',lv}:null)});
  const fl=flip!==((ai&&human==='b')||(!!online&&online.seat===1));
  // online: follow the room's move list; report results the rules decide (checkmate, stalemate, draws)
  const onMoves=online?online.moves.join('|'):'';
  useEffect(()=>{if(online&&onMoves!==hist.join('|'))setHist(online.moves.slice())},[onMoves]);
  useEffect(()=>{if(!online||online.spectator||online.result!==null||view!==null||hist.length!==online.ply)return;
    let r=null;if(game.isCheckmate())r=[String(turn==='w'?1:0),'checkmate'];else if(game.isStalemate())r=['d','stalemate'];else if(game.isDraw()||game.isThreefoldRepetition()||game.isInsufficientMaterial())r=['d','draw'];
    if(r)online.report(r[0],r[1])},[hist,online&&online.result,online&&online.ply]);
  const board=shown.board(),legal=useMemo(()=>sel&&view===null?game.moves({square:sel,verbose:true}):[],[sel,game,view]);
  useEffect(()=>()=>{sf.current&&sf.current.terminate()},[]);
  const reset=(fen=START_FEN)=>{sf.current&&sf.current.cancel();setStartFen(fen);setHist([]);setSel(null);setPromo(null);setView(null);setNote('');setMsg('');setBusy(false)};
  const play=mv=>{try{const c=new Chess(fens[n]);const m=c.move(mv);if(!m)return;setHist(h=>[...h,m.san]);setSel(null);setPromo(null);setNote('');if(online)online.send(m.san,n).then(r=>{if(!r.ok&&r.room)setHist(r.room.moves.slice())})}catch(e){}};
  // engine reply
  useEffect(()=>{
    if(!ai||over||turn===human||view!==null)return;let dead=false;setBusy(true);
    sf.current??=new Stockfish();setEngine(e=>e==='ready'?e:'loading');
    const fen=game.fen();
    sf.current.best(fen,CHESS_LEVELS[lv]).then(r=>{if(dead||r.stale)return;setEngine('ready');setBusy(false);
      if(r.move){play({from:r.move.slice(0,2),to:r.move.slice(2,4),promotion:r.move[4]});
        if(r.depth)setNote(`Engine: depth ${r.depth}`+(r.score?`, eval ${r.score.type==='mate'?'mate in '+Math.abs(r.score.v):((turn==='w'?r.score.v:-r.score.v)/100).toFixed(2)} (White's view)`:''))}
    }).catch(e=>{if(dead)return;setEngine('error');setBusy(false);setMsg('The engine could not be loaded ('+e.message+'). You can still play 2 players.')});
    return()=>{dead=true;sf.current&&sf.current.cancel();setBusy(false)};
  },[hist,startFen,ai,human,lv,over,view]);
  useEffect(()=>{const el=histRef.current;if(el&&view===null)el.scrollTop=el.scrollHeight},[n,view]);
  useEffect(()=>{const h=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowLeft'){e.preventDefault();goto(cur-1)}else if(e.key==='ArrowRight'){e.preventDefault();goto(cur+1)}};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)});
  const goto=k=>{k=Math.max(0,Math.min(n,k));setView(k===n?null:k);setSel(null);setPromo(null)};
  const click=sq=>{
    if(view!==null){setNote('Reviewing an earlier position. Press "Back to game" to continue.');return}
    if(over)return;
    if(online){if(online.spectator){setNote('You are watching this game.');return}if(!online.both){setNote('Waiting for your opponent to join.');return}if(!online.canMove||turn!==(online.seat===0?'w':'b')){setNote(online.result!==null?'The game is over.':'Wait for your opponent to move.');return}}
    if(busy){setNote('The engine is thinking… tap again once it has moved.');return}
    if(ai&&turn!==human)return;
    const mv=legal.filter(m=>m.to===sq);
    if(mv.length){if(mv[0].promotion){setPromo({from:sel,to:sq});return}return play({from:sel,to:sq})}
    const p=game.get(sq);if(p&&p.color===turn){setSel(sq);setNote(game.moves({square:sq}).length?'':'This piece has no legal moves.')}else{setSel(null);setNote('')}};
  const undo=()=>{if(!n)return;const k=ai&&turn===human?2:1;sf.current&&sf.current.cancel();setHist(h=>h.slice(0,Math.max(0,h.length-k)));setSel(null);setView(null);setNote('')};
  const playFrom=()=>{if(view===null)return;setHist(h=>h.slice(0,view));setView(null)};
  const loadFen=()=>{try{const c=new Chess(fenIn.trim());reset(c.fen())}catch(e){setMsg('Invalid FEN')}};
  const [impOpen,setImpOpen]=useState(false),[impText,setImpText]=useState('');
  const importPgn=txt=>{try{const c=new Chess();c.loadPgn(String(txt||'').trim());const h=c.history();if(!h.length)throw new Error('empty');const hd=c.header(),st=hd&&hd.FEN&&hd.SetUp!=='0'?hd.FEN:START_FEN;
    reset(st);setVs('two');setHist(h);setView(0);setImpOpen(false);setMsg(`${h.length} ${t('moves')} ${t('loaded.')}`)}catch(e){setMsg('Could not read this PGN.')}};
  const pgn=()=>{const c=new Chess(startFen);hist.forEach(s=>c.move(s));return c.pgn()};
  const copy=async()=>{try{await navigator.clipboard.writeText(pgn());setMsg('PGN copied.')}catch(e){setMsg('Could not copy; use Download instead.')}};
  const download=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([pgn()],{type:'text/plain'}));a.download='chess-game.pgn';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
  const name=c=>c==='w'?'White':'Black',who=c=>!ai?name(c):c===human?`You (${name(c)})`:`Engine (${name(c)})`;
  let status;
  if(game.isCheckmate())status=`Checkmate! ${name(turn==='w'?'b':'w')} wins`;
  else if(game.isStalemate())status='Draw: stalemate';else if(game.isThreefoldRepetition())status='Draw: the same position occurred 3 times';
  else if(game.isInsufficientMaterial())status='Draw: insufficient material';else if(game.isDraw())status='Draw: 50 moves without a capture or pawn move';
  else if(online&&online.result!==null)status='Game over';
  else status=`${who(turn)} to move`+(busy?(engine==='loading'?' (loading engine…)':' (thinking…)'):'');
  const kingSq=inChk?(()=>{for(const row of board)for(const p of row)if(p&&p.type==='k'&&p.color===shown.turn())return p.square})():null;
  const caps=useMemo(()=>{const cnt={w:{p:8,n:2,b:2,r:2,q:1},b:{p:8,n:2,b:2,r:2,q:1}};for(const row of shown.board())for(const p of row)if(p&&p.type!=='k')cnt[p.color][p.type]--;return cnt},[shown]);
  const lost=c=>Object.entries(caps[c]).flatMap(([t,k])=>k>0?Array(k).fill(GLYPH[t]):[]).join('');
  const sq=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++){const f=fl?7-c:c,rk=fl?7-r:r,name=FILES[f]+(8-rk);sq.push({name,x:c*50,y:r*50,dark:(f+rk)%2===1})}
  const mvRows=[];for(let i=0;i<hist.length;i+=2)mvRows.push([i,hist[i],hist[i+1]]);
  const startTurn=new Chess(startFen).turn()==='b'?1:0;   // black to move in a loaded FEN: first SAN belongs to Black
  const getSave=()=>({title:`${t('Chess')} · ${hist.length} ${t('moves')}`,data:{startFen,hist,vs:vsRaw,lv,human}});
  useAutoSave({game:'chess',n:hist.length,over:over,online:online,getSave});
  return <div className="wrap"><div className="boardbox sq">
    <svg className="board" viewBox="0 0 400 400" style={{background:'#a07040'}}><ChessDefs/>
      {sq.map(s=><rect key={s.name} x={s.x} y={s.y} width="50" height="50" fill={s.dark?SQ_DARK:SQ_LIGHT} onClick={()=>click(s.name)}/>)}
      <BoardShade/>
      {lastMove&&[lastMove.from,lastMove.to].map(q=>{const[x,y]=sqXY(q,fl);return <rect key={'l'+q} x={x-25} y={y-25} width="50" height="50" fill="rgba(255,214,0,.45)" pointerEvents="none"/>})}
      {kingSq&&(()=>{const[x,y]=sqXY(kingSq,fl);return <circle cx={x} cy={y} r="24" fill="rgba(229,57,53,.5)" stroke="#e53935" strokeWidth="3" pointerEvents="none"><animate attributeName="r" values="21;26;21" dur="0.9s" repeatCount="indefinite"/></circle>})()}
      {sel&&view===null&&(()=>{const[x,y]=sqXY(sel,fl);return <rect x={x-25} y={y-25} width="50" height="50" fill="rgba(40,170,110,.45)" pointerEvents="none"/>})()}
      {board.flat().filter(Boolean).map(p=>{const[x,y]=sqXY(p.square,fl);return <g key={p.square} transform={`translate(${x} ${y}) scale(.9)`} pointerEvents="none"><Piece type={p.type} color={p.color} lift={sel===p.square&&view===null?4:0}/></g>})}
      {legal.map(m=>{const[x,y]=sqXY(m.to,fl),cap=!!game.get(m.to)||m.flags.includes('e');return cap?<circle key={m.to} cx={x} cy={y} r="22" fill="none" stroke="rgba(40,170,110,.8)" strokeWidth="4" pointerEvents="none"/>:<circle key={m.to} cx={x} cy={y} r="8" fill="rgba(40,170,110,.75)" pointerEvents="none"/>})}
      {[0,1,2,3,4,5,6,7].map(i=><g key={i} fontSize="10" fontWeight="700" pointerEvents="none"><text x="2" y={i*50+11} fill={(i+(fl?1:0))%2===0?'#b58863':'#f0d9b5'}>{fl?i+1:8-i}</text><text x={i*50+41} y="397" fill={(i+(fl?0:1))%2===0?'#b58863':'#f0d9b5'}>{FILES[fl?7-i:i]}</text></g>)}
      {promo&&<g><rect width="400" height="400" fill="rgba(0,0,0,.5)"/><rect x="60" y="150" width="280" height="100" rx="10" fill="#2d2924" stroke="#a33" strokeWidth="2"/>
        {['q','r','b','n'].map((t,i)=><g key={t} onClick={()=>play({from:promo.from,to:promo.to,promotion:t})} style={{cursor:'pointer'}}><rect x={70+i*65} y={165} width="60" height="70" rx="8" fill="#3d372f"/>
          <g transform={`translate(${100+i*65} 200) scale(1.35)`}><Piece type={t} color={turn}/></g></g>)}</g>}
    </svg></div>
    <div className="panel">
      <div className="row"><button onClick={onHome}>{t('← All games')}</button></div>
      <h2 style={{margin:0}}>{t('Chess')}</h2><div className="msg">{t(status)}</div>
      {online&&online.bar}
      {view!==null&&<div className="note">{t('Reviewing move ')}{view}{t(' of ')}{n}{t('. Arrow keys ◀ ▶ step through the game.')}</div>}
      {inChk&&!game.isCheckmate()&&<div className="warn">⚠ {name(shown.turn())}{t(' king is in check!')}</div>}
      {note&&<div className="note">{t(note)}</div>}{msg&&<div className="msg">{t(msg)}</div>}
      {startFen===START_FEN&&<div className="note" style={{color:'#bbb'}}>{t('Captured by Black: ')}{lost('w')||'–'}{t(' · by White: ')}{lost('b')||'–'}</div>}
      {!online&&<div className="row seg"><button className={ai&&!showOn?'on':''} onClick={()=>{setShowOn(false);setVs('ai');sv('vs','ai');reset(startFen)}}>{t('vs Engine')}</button><button className={!ai&&!showOn?'on':''} onClick={()=>{setShowOn(false);setVs('two');sv('vs','two');reset(startFen)}}>{t('2 players')}</button><button className={showOn?'on':''} onClick={()=>setShowOn(true)}>{t('Online')}</button></div>}
      {!online&&showOn&&<OnlineSetup game="chess" onGo={(id,g)=>{location.hash='#/room/'+(g||'x')+'/'+id}}/>}
      {ai&&!showOn&&<div className="row"><select value={lv} onChange={e=>{setLv(+e.target.value);sv('lv',+e.target.value)}}>{CHESS_LEVELS.map((l,i)=><option key={i} value={i}>{t(l.name)}</option>)}</select>
        <select value={human} onChange={e=>{setHuman(e.target.value);reset(startFen)}}><option value="w">{t('You: White')}</option><option value="b">{t('You: Black')}</option></select></div>}
      <div className="row">{!online&&<button onClick={undo} disabled={!n}>{t('Undo')}</button>}<button onClick={()=>setFlip(f=>!f)}>{t('Flip board')}</button>{!online&&<button onClick={()=>reset()}>{t('New game')}</button>}{!online&&<><SaveButton game="chess" slot={L&&L.id} getSave={getSave}/><ShareButton game="chess" getSave={getSave}/></>}</div>
      {showMv&&<div className="hist" ref={histRef}>{!n&&<span className="note">{t('No moves yet')}</span>}
        {mvRows.map(([i,a,b])=><span key={i}><span className="no">{Math.floor((i+startTurn)/2)+1}{startTurn&&i===0?'…':'.'}</span><button className={'mv'+(cur===i+1?' cur':'')} onClick={()=>goto(i+1)}>{a}</button>{b&&<button className={'mv'+(cur===i+2?' cur':'')} onClick={()=>goto(i+2)}>{b}</button>}</span>)}</div>}
      <div className="row"><button onClick={()=>goto(0)}>⏮</button><button onClick={()=>goto(cur-1)}>◀</button><button onClick={()=>goto(cur+1)}>▶</button><button onClick={()=>goto(n)}>⏭</button><button className={showMv?'on':''} onClick={toggleMv}>{t(showMv?'Hide moves':'Show moves')}</button>{view!==null&&<button onClick={()=>setView(null)}>{t('Back to game')}</button>}</div>
      {view!==null&&!online&&<div className="row"><button onClick={playFrom}>{t('Play from this position')}</button></div>}
      <div className="row"><button onClick={copy} disabled={!n}>{t('Copy PGN')}</button><button onClick={download} disabled={!n}>{t('Download PGN')}</button>{!online&&<button className={impOpen?'on':''} onClick={()=>setImpOpen(x=>!x)}>{t('Import PGN')}</button>}</div>
      {!online&&impOpen&&<div className="fixbox"><div className="note">{t('Paste a PGN game record or choose a file.')}</div>
        <textarea value={impText} onChange={e=>setImpText(e.target.value)} rows={6} placeholder={'1. e4 e5 2. Nf3 Nc6 3. Bb5 a6'} style={{width:'100%',boxSizing:'border-box',background:'#17130f',color:'#eee',border:'1px solid #352e25',borderRadius:12,padding:8}}/>
        <div className="row"><input type="file" accept=".pgn,.txt,text/plain" onChange={async e=>{const f=e.target.files[0];e.target.value='';if(f)try{setImpText(await f.text())}catch(x){setMsg('Could not read the file.')}}}/><button className="on" onClick={()=>importPgn(impText)}>{t('Load')}</button></div></div>}
      {!online&&<div className="row"><input value={fenIn} onChange={e=>setFenIn(e.target.value)} placeholder={t('FEN')}/><button onClick={loadFen}>{t('Load')}</button><button onClick={()=>setFenIn(game.fen())}>{t('Get')}</button></div>}
    </div></div>}
