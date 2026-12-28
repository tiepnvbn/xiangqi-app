import {useEffect,useMemo,useRef,useState} from 'react';
import {t,useLang} from './i18n.js';
import {START,parse,parseLoose,toFen,legal,apply,inCheck,red,pseudo,checkers,kingOf,outcome} from './xq.js';
import {detect,finishCore,recognize,decodeTemplates,corrections,packTemplate,fixCell,loadUserTemplates,addUserTemplates,clearUserTemplates} from './vision.js';
import {notes,gameText,moveText} from './notation.js';
import {makeHost} from './engineHost.js';
import {newGame,legalUp,pseudoUp,applyUp,inCheckUp,checkersUp,kingSq,outcomeUp,unseen,FULL} from './jieqi.js';
import TPL from './templates.json';
import {OnlineSetup} from './NewRoom.jsx';
import {consumeLoad} from './account/store.js';
import {SaveButton,ShareButton} from './account/AccountUI.jsx';
import {useAutoSave} from './account/last.js';
import {useShowMoves} from './showMoves.js';
import {useGameSound} from './sound.js';
import {exportRecord,parseRecord,FORMATS} from './record.js';
// compact save format: board as 90 chars ('.' = empty), face-down flags as 90 x 0/1
const encB=(b,h)=>({b:b.map(c=>c||'.').join(''),h:h?h.map(x=>x?1:0).join(''):''});
const decB=o=>{if(!o||typeof o.b!=='string'||o.b.length!==90)return null;return{b:o.b.split('').map(c=>c==='.'?'':c),hid:typeof o.h==='string'&&o.h.length===90?o.h.split('').map(c=>c==='1'):Array(90).fill(false)}};
const TP=decodeTemplates(TPL);
const GR={r:'車',n:'馬',b:'相',a:'仕',k:'帥',c:'炮',p:'兵'},GB={r:'車',n:'馬',b:'象',a:'士',k:'將',c:'砲',p:'卒'};
const glyph=p=>(red(p)?GR:GB)[p.toLowerCase()];
const LEVELS=['Beginner','Easy','Medium','Hard','Expert (~4s)','Master (~10s)'];
const NAME={R:'Rook',N:'Horse',B:'Elephant',A:'Advisor',C:'Cannon',P:'Soldier',K:'General'},NO_HID=Array(90).fill(false);
const sqName=i=>String.fromCharCode(97+i%9)+(9-((i/9)|0));
const X=c=>30+c*50,Y=r=>30+r*50,PIECES='KABNRCPkabnrcp'.split('');
// the little corner marks printed at the cannon and soldier points of a real board
const MARKS=[[2,1],[2,7],[7,1],[7,7],...[3,6].flatMap(r=>[0,2,4,6,8].map(c=>[r,c]))];
const markPath=(r,c)=>{const x=X(c),y=Y(r),g=5,l=10;let d='';for(const sx of[-1,1])for(const sy of[-1,1]){if((c===0&&sx<0)||(c===8&&sx>0))continue;d+=`M${x+sx*(g+l)},${y+sy*g}H${x+sx*g}V${y+sy*(g+l)}`}return d};
const keyUpS=x=>x.b.map((p,i)=>p?(x.hid[i]?'?':p):'.').join('')+x.turn;
// move list for cờ úp: "?b9-c7=N" = a face-down piece moved from b9 to c7 and turned out to be a Horse; "x" = capture, "+" = check
function upNotes(states){return states.slice(1).map((s,k)=>{const a=states[k],m=s.last;if(!m)return'';const hidden=a.hid[m[0]];
  return(hidden?'?':'')+sqName(m[0])+(s.cap?'x':'-')+sqName(m[1])+(hidden?'='+s.b[m[1]].toUpperCase():'')+(inCheckUp(s.b,s.hid,s.turn)?'+':'')})}
function upGameText(mv,res){let o='[Variant "Co up (jieqi)"]\n[Result "'+res+'"]\n\n';mv.forEach((t,i)=>{o+=(i%2===0?(i/2+1)+'. ':'')+t+' '});return o.trim()+'\n\nNotation: files a-i left to right and ranks 0-9 from Red\'s side (Red starts on ranks 9-6). "?" = face-down piece moved, "=X" = what it turned out to be, x = capture, + = check.\n'}
function UpInfo({b,hid}){
  const row=side=>{const lost=FULL.slice(),extra={};for(let i=0;i<90;i++){const p=b[i];if(!p||(p===p.toUpperCase())!==(side==='w')||p.toUpperCase()==='K')continue;const k=p.toUpperCase(),j=lost.indexOf(k);if(j>=0)lost.splice(j,1)}
    const un=unseen(b,hid,side),face=Object.entries(un).map(([k,n])=>n+'× '+NAME[k]).join(', ');
    return <div key={side} className="note"><b>{t(side==='w'?'Red':'Black')}</b>{t(' · face-down pieces left: ')}{Object.values(un).reduce((a,x)=>a+x,0)}{face?` (${face})`:''}{lost.length?` · captured: ${lost.map(k=>glyph(side==='w'?k:k.toLowerCase())).join(' ')}`:''}</div>};
  return <div className="fixbox"><div className="note">{t('Every piece except the generals starts face-down (shown as ?). A face-down piece moves like the piece that normally starts on that point, then turns over and moves as what it really is. Nobody knows what a face-down piece is until it moves or is captured.')}</div>{row('w')}{row('b')}</div>}
export default function App({game='std',onHome,online:onl}){
  const [showOn,setShowOn]=useState(false);
  const [L]=useState(()=>onl?null:consumeLoad(game==='up'?'jieqi':'xiangqi'));
  const D=useMemo(()=>{const d=L&&L.data&&typeof L.data==='object'?L.data:null,c=d&&decB(d);if(!c)return null;
    const hs=[];for(const h of Array.isArray(d.hist)?d.hist.slice(0,800):[]){const x=decB(h);if(!x)return null;hs.push({b:x.b,hid:x.hid,turn:h.turn==='b'?'b':'w',last:Array.isArray(h.last)?h.last:null,cap:!!h.cap})}
    return{b:c.b,hid:c.hid,turn:d.turn==='b'?'b':'w',hist:hs,last:Array.isArray(d.last)?d.last:null,cap:!!d.cap,vs:d.vs==='two'?'two':d.vs==='ai'?'ai':null,lv:Number.isInteger(d.lv)?Math.min(5,Math.max(0,d.lv)):null,human:d.human==='b'?'b':'w'}},[]);
  const [g0]=useState(()=>game==='up'&&!D?newGame():null);
  const [b,setB]=useState(()=>D?D.b:g0?g0.b:parse(START).b),[turn,setTurn]=useState(()=>D?D.turn:'w'),[hist,setHist]=useState(()=>D?D.hist:[]),[hid,setHid]=useState(()=>D?D.hid:g0?g0.hid:NO_HID);
  const variant=game;
  const up=variant==='up';
  const [vsRaw,setVsRaw]=useState(()=>{if(D&&D.vs)return D.vs;try{return localStorage.getItem('vs_'+game)==='two'?'two':'ai'}catch(e){return'ai'}});
  const vs=onl?'two':vsRaw;
  const setVs=v=>{setVsRaw(v);try{localStorage.setItem('vs_'+game,v)}catch(e){}};
  const [sel,setSel]=useState(null),[mode,setMode]=useState('play'),[lv,setLv]=useState(()=>D&&D.lv!==null?D.lv:3),[human,setHuman]=useState(()=>D?D.human:'w');
  const [flags,setFlags]=useState([]),[fix,setFix]=useState(null),[userT,setUserT]=useState(()=>decodeTemplates(loadUserTemplates(),true)),[hasDet,setHasDet]=useState(false),[view,setView]=useState(null),[flip,setFlip]=useState(false),[online,setOnline]=useState(typeof navigator==='undefined'?true:navigator.onLine),[last,setLast]=useState(()=>D?D.last:null),[cap,setCap]=useState(()=>D?D.cap:false),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[pal,setPal]=useState(null),[learnedCells,setLearnedCells]=useState([]),[fen,setFen]=useState(''),[msg,setMsg]=useState('');
  const wk=useRef(),job=useRef(0),detRef=useRef(null),scanInfo=useRef(null),histRef=useRef(null);
  const ms=useMemo(()=>mode==='play'?(up?legalUp(b,hid,turn):legal(b,turn)):[],[b,hid,turn,mode,up]);
  const states=useMemo(()=>[...hist.map(h=>({b:h.b,hid:h.hid,turn:h.turn,last:h.last,cap:h.cap})),{b,hid,turn,last,cap}],[hist,b,hid,turn,last,cap]),tl=states;
  const res=useMemo(()=>mode==='play'&&ms.length?(up?outcomeUp(tl):outcome(tl)):null,[tl,mode,ms,up]);
  const noMoves=mode==='play'&&!ms.length,over=noMoves||!!res;
  const chk=mode==='play'&&(up?inCheckUp(b,hid,turn):inCheck(b,turn)),atk=chk?(up?checkersUp(b,hid,turn):checkers(b,turn)):[];
  const winnerSide=noMoves?(turn==='w'?'b':'w'):res?res.winner:null,meSide=onl?(onl.seat===0?'w':onl.seat===1?'b':null):(vs==='ai'?human:null);
  useGameSound({n:hist.length,capture:cap,check:chk,outcome:over&&mode==='play'?(winnerSide==='w'||winnerSide==='b'?(meSide&&winnerSide!==meSide?'lose':'win'):'draw'):null,rec:(onl?(meSide?{game:up?'jieqi':'xiangqi',mode:'online',opp:onl.opp,id:onl.id}:null):vs==='ai'?{game:up?'jieqi':'xiangqi',mode:'ai',lv}:null)});
  const moveLocal=m=>{setHist(h=>[...h,{b,hid,turn,last,cap}]);setLast(m);setTurn(turn==='w'?'b':'w');setSel(null);setNote('');
    if(up){const r=applyUp(b,hid,m);setCap(!!r.captured);setB(r.b);setHid(r.hid);return r.revealed?`${turn==='w'?'Red':'Black'} turned over ${'AEIOU'.includes(NAME[r.revealed.toUpperCase()][0])?'an':'a'} ${NAME[r.revealed.toUpperCase()]}. `:''}
    setCap(!!b[m[1]]);setB(apply(b,m));return ''};
  // online: moves travel as "from,to"; the room's move list is replayed from the start position
  const replay=strs=>{let cb=parse(START).b,ct='w',lh=[],ll=null,cc=false;
    for(const sx of strs){const[f,t]=sx.split(',').map(Number);if(!(f>=0&&f<90&&t>=0&&t<90))break;lh.push({b:cb,hid:NO_HID,turn:ct,last:ll,cap:cc});cc=!!cb[t];ll=[f,t];cb=apply(cb,[f,t]);ct=ct==='w'?'b':'w'}
    setHist(lh);setB(cb);setHid(NO_HID);setTurn(ct);setLast(ll);setCap(cc);setSel(null);setNote('');setView(null)};
  const move=m=>{const t=moveLocal(m);if(onl)onl.send(m[0]+','+m[1],hist.length).then(r=>{if(!r.ok&&r.room)replay(r.room.moves)});return t};
  const onMoves=onl?onl.moves.join('|'):'',localStr=states.slice(1).map(x=>x.last?x.last[0]+','+x.last[1]:'').join('|');
  useEffect(()=>{if(onl&&onMoves!==localStr)replay(onl.moves)},[onMoves]);
  useEffect(()=>{if(!onl||onl.spectator||onl.result!==null||mode!=='play'||view!==null||hist.length!==onl.ply)return;
    let r=null;if(noMoves)r=[String(turn==='w'?1:0),'checkmate'];else if(res)r=[res.winner==='w'?'0':res.winner==='b'?'1':'d','rule'];
    if(r)onl.report(r[0],r[1])},[hist,onl&&onl.result,onl&&onl.ply,noMoves,res]);
  useEffect(()=>{
    if(mode!=='play'||over||vs==='two'||turn===human)return;
    wk.current??=makeHost(()=>new Worker(new URL('./engine.worker.js',import.meta.url),{type:'module'}),()=>import('./engineTask.js').then(m=>m.runTask));
    const id=++job.current;setBusy(true);
    const done=d=>{if(d.id!==job.current)return;setBusy(false);if(d.error){setNote('The engine failed: '+d.error);return}
      if(d.move){const t=move(d.move);if(d.info&&d.info.depth)setNote(t+(up?`Engine tried ${d.info.depth} possible deals of the hidden pieces in ${(d.info.ms/1000).toFixed(1)}s`:`Engine searched ${d.info.depth} moves deep in ${(d.info.ms/1000).toFixed(1)}s`));else if(t)setNote(t)}};
    wk.current.run(up?{id,variant:'up',b,hid,turn,keys:tl.slice(0,-1).map(x=>keyUpS(x)),level:lv}:{id,b,turn,timeline:tl.map(x=>({b:x.b,turn:x.turn})),level:lv},done);
    return()=>{job.current++;setBusy(false)};
  },[b,hid,turn,mode,human,lv,over,up,vs]);
  useEffect(()=>()=>{wk.current&&wk.current.terminate()},[]);
  const [ana,setAna]=useState(()=>{try{return localStorage.getItem('ana_v1')==='1'}catch(e){return false}}),[anaRes,setAnaRes]=useState(null),awk=useRef(),ajob=useRef(0);
  const anaOn=ana&&!up&&mode==='play'&&!onl;
  useEffect(()=>{try{localStorage.setItem('ana_v1',ana?'1':'0')}catch(e){}},[ana]);
  useEffect(()=>{
    if(!anaOn){setAnaRes(null);return}
    const k=view??(states.length-1),st=states[k],tlA=states.slice(0,k+1).map(x=>({b:x.b,turn:x.turn})),id=++ajob.current;setAnaRes(r=>r&&{...r,stale:true});
    const tm=setTimeout(()=>{awk.current??=makeHost(()=>new Worker(new URL('./engine.worker.js',import.meta.url),{type:'module'}),()=>import('./engineTask.js').then(m=>m.runTask));
      awk.current.run({id,analyse:true,b:st.b,turn:st.turn,timeline:tlA,ms:1800,depth:14},d=>{if(d.id!==ajob.current)return;setAnaRes(d.analysis?{...d.analysis,b:st.b,turn:st.turn}:null)})},350);
    return()=>{clearTimeout(tm);ajob.current++};
  },[anaOn,view,states.length,b,turn]);
  useEffect(()=>()=>{awk.current&&awk.current.terminate()},[]);
  const [showMv,toggleMv]=useShowMoves();
  const [rev,setRev]=useState(null),rvk=useRef(),rvid=useRef(0);
  useEffect(()=>{setRev(null);rvid.current++},[states[0],hist.length===0]);
  const stopReview=()=>{rvid.current++;setRev(null)};
  const runReview=()=>{
    if(up||onl||mode!=='play'||n<1)return;const id=++rvid.current,N=n,sts=states.slice(),loss=Array(N).fill(null),best=Array(N).fill(null);
    rvk.current??=makeHost(()=>new Worker(new URL('./engine.worker.js',import.meta.url),{type:'module'}),()=>import('./engineTask.js').then(m=>m.runTask));
    setRev({done:0,total:N,loss,best});let k=0;
    const next=()=>{if(id!==rvid.current)return;if(k>=N){setRev(r=>r&&{...r,done:N,fin:true});return}
      const st=sts[k],mv0=sts[k+1].last;
      rvk.current.run({id:k+1,analyse:true,all:true,b:st.b,turn:st.turn,timeline:sts.slice(0,k+1).map(x=>({b:x.b,turn:x.turn})),ms:500,depth:7},d=>{
        if(id!==rvid.current)return;const a=d.analysis;
        if(a&&a.lines.length&&mv0){const top=a.lines[0],pl=a.lines.find(l=>l.move[0]===mv0[0]&&l.move[1]===mv0[1]);
          if(pl){const sg=st.turn==='w'?1:-1;loss[k]=Math.max(0,(top.score-pl.score)*sg);best[k]=top.move}}
        k++;setRev({done:k,total:N,loss:loss.slice(),best:best.slice()});next()})};
    next()};
  const grade=l=>l===null||l===undefined?'':l>=300?'??':l>=150?'?':l>=70?'?!':'';
  const revSum=rev&&rev.loss?[0,1].map(side=>{const c={'??':0,'?':0,'?!':0};rev.loss.forEach((l,i)=>{if((i%2===0?states[0].turn:states[0].turn==='w'?'b':'w')===(side===0?'w':'b')){const g=grade(l);if(g)c[g]++}});return c}):null;
  const click=i=>{
    if(mode==='edit'){
      if(b[i]&&pal!=='x'){setFix(i);return}   // tapping a piece opens a choice panel: nothing is replaced by accident
      if(pal!=='x'&&!pal){setNote('Choose a piece in the palette first, then tap an empty point.');return}
      setFlags(f=>f.filter(x=>x!==i));setLearnedCells(f=>f.filter(x=>x!==i));const n=b.slice();n[i]=pal==='x'?'':pal;setB(n);setFix(null);setNote('');return}
    if(view!==null){setNote('Reviewing an earlier position. Press "Back to game" to continue.');return}
    if(over)return;
    if(onl){if(onl.spectator){setNote('You are watching this game.');return}if(!onl.both){setNote('Waiting for your opponent to join.');return}if(!onl.canMove||turn!==(onl.seat===0?'w':'b')){setNote(onl.result!==null?'The game is over.':'Wait for your opponent to move.');return}}
    if(busy){setNote('The engine is thinking… tap again once it has moved.');return}
    if(vs==='ai'&&turn!==human)return;
    const mine=b[i]&&red(b[i])===(turn==='w');
    if(sel!==null&&ms.some(m=>m[0]===sel&&m[1]===i))return move([sel,i]);
    if(mine){setSel(i);setNote(ms.some(m=>m[0]===i)?'':chk?'This piece cannot get your general out of check.':'This piece has no legal moves (moving it would expose your general, or it is blocked).');return}
    if(sel!==null&&(up?pseudoUp(b,hid,turn):pseudo(b,turn)).some(m=>m[0]===sel&&m[1]===i))setNote(chk?'Your general is in check! You must capture the attacker, block the attack, or move the general.':'Illegal: that move would leave your general under attack (or facing the enemy general).');
    else{setNote('');setSel(null)}
  };
  const load=f=>{const p=parse(f);if(!p)return setMsg('Invalid FEN');setHid(NO_HID);setB(p.b);setTurn(p.turn);setHist([]);setSel(null);setLast(null);setCap(false);setNote('');setView(null);setMsg('')};
  const startVariant=v=>{setMode('play');setFlags([]);setFix(null);setLearnedCells([]);setHist([]);setSel(null);setLast(null);setCap(false);setNote('');setView(null);setMsg('');scanInfo.current=null;
    if(v==='up'){const g=newGame();setB(g.b);setHid(g.hid);setTurn('w')}else{const p=parse(START);setHid(NO_HID);setB(p.b);setTurn('w')}};
  const undo=()=>{if(!hist.length)return;const k=vs==='ai'&&turn===human&&hist.length>1?2:1,h=hist[hist.length-k];setB(h.b);setHid(h.hid||NO_HID);setTurn(h.turn);setLast(h.last);setCap(h.cap);setHist(hist.slice(0,-k));setSel(null);setNote('');setView(null)};
  const play=()=>{setFlags([]);if(!b.includes('K')||!b.includes('k'))return setMsg('Both generals are required.');scanInfo.current=null;setFix(null);setLearnedCells([]);setMsg('');
    setHist([]);setSel(null);setLast(null);setCap(false);setNote('');setView(null);setMode('play')};
  const corr=mode==='edit'&&scanInfo.current?corrections(scanInfo.current,b):[];
  const teach=()=>{const list=corr.map(c=>packTemplate(c.to,c.vec));addUserTemplates(list);setUserT(decodeTemplates(loadUserTemplates(),true));scanInfo.current=null;setMsg(`Saved ${list.length} correction${list.length>1?'s':''} on this device. Use "Forget saved corrections" to undo.`)};
  const applyFix=c=>{if(fix===null)return;setB(fixCell(b,fix,c,pal));setFlags(f=>f.filter(x=>x!==fix));setFix(null)};
  async function scan(file){if(!file)return;setMsg('Detecting pieces…');setFlags([]);setHist([]);setLast(null);setCap(false);setView(null);setSel(null);setNote('');
    const t0=performance.now();let d=null,loc=null;
    scanInfo.current=null;setFix(null);setLearnedCells([]);
    try{d=await detect(file);if(d)loc=recognize(d,[...TP,...userT])}catch(e){}
    detRef.current=d;setHasDet(!!d);const secs=((performance.now()-t0)/1000).toFixed(1);
    if(loc&&loc.bad===0){scanInfo.current=loc.info;const lc=Object.keys(loc.info).filter(k=>loc.info[k].user).map(Number);setLearnedCells(lc);setB(loc.board);setTurn('w');setFlags(loc.unsure);setMode('edit');
      setMsg(`Recognised ${d.P.length} pieces on this device in ${secs}s.`+(loc.unsure.length?' Orange rings = please double-check.':'')+(lc.length?` Purple rings: ${lc.length} piece(s) were read using your saved corrections; if one is wrong, press "Forget saved corrections".`:'')+(loc.flipped?' (Board was rotated; shown with Red at the bottom.)':'')+' Tap a piece to change it, then press Play.');return}
    setMsg(`Could not read the board on this device (${secs}s). Trying AI scan, up to ~30s…`);return fullScan(file)}
  async function aiReread(){const d=detRef.current;if(!d)return;setMsg('Asking Gemini to read the pieces (up to ~30s)…');
    try{const r=await fetch('/api/scan',{method:'POST',signal:AbortSignal.timeout(35000),headers:{'content-type':'application/json'},body:JSON.stringify({image:d.makeSheet(),mode:'tiles',n:d.P.length})});
      const j=await r.json(),f=r.ok&&finishCore(d,j.chars);if(!f)throw new Error(j.error||'could not read the pieces');
      setB(f.board);setTurn('w');setFlags([]);setMsg('Re-read by AI. Check the board, then press Play.'+(f.warn?` ${f.warn} piece(s) could not be read.`:''))
    }catch(e){setMsg('AI re-read failed: '+(e.name==='TimeoutError'?'timed out':e.message))}}
  async function fullScan(file){
    try{const img=await createImageBitmap(file),s=Math.min(1,1024/Math.max(img.width,img.height)),c=document.createElement('canvas');
      c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      const r=await fetch('/api/scan',{method:'POST',signal:AbortSignal.timeout(40000),headers:{'content-type':'application/json'},body:JSON.stringify({image:c.toDataURL('image/jpeg',.85).split(',')[1]})});
      const j=await r.json(),p=j.fen&&parseLoose(j.fen);if(!p)throw new Error(j.error||'no FEN');
      setB(p.b);setTurn(p.turn);setMode('edit');setMsg(p.fixed?'Scanned, but some rows looked wrong and were repaired. Check the board carefully, fix mistakes, then press Play.':'Scanned. Fix any mistakes, then press Play.');
    }catch(e){setMsg('Scan failed: '+(e.name==='TimeoutError'?'timed out, please try again':e.message))}}
  const shift=(dr,dc)=>{const n=Array(90).fill('');for(let i=0;i<90;i++)if(b[i]){const r=(i/9|0)+dr,c=i%9+dc;if(r<0||r>9||c<0||c>8)return setMsg('Cannot shift further');n[r*9+c]=b[i]}setB(n)};
  const n=states.length-1,cur=view??n,goto=k=>{k=Math.max(0,Math.min(n,k));setView(k===n?null:k);setSel(null)};
  const sv=view!==null&&mode==='play'?states[Math.min(view,n)]:null,db=sv?sv.b:b,dHid=sv?sv.hid:hid,dTurn=sv?sv.turn:turn,dLast=mode==='play'?(sv?sv.last:last):null;
  const dchk=mode==='play'&&(up?inCheckUp(db,dHid,dTurn):inCheck(db,dTurn)),datk=dchk?(up?checkersUp(db,dHid,dTurn):checkers(db,dTurn)):[],dKing=dchk?(up?kingSq(db,dTurn):kingOf(db,dTurn)):-1,dWho=dTurn==='w'?'Red':'Black';
  const fl=flip!==((vs==='ai'&&human==='b')||(!!onl&&onl.seat===1)),px=i=>X(fl?8-i%9:i%9),py=i=>Y(fl?9-((i/9)|0):((i/9)|0));
  const mv=useMemo(()=>up?upNotes(states):notes(states),[states,up]);
  const resStr=res?(res.winner==='w'?'1-0':res.winner==='b'?'0-1':'1/2-1/2'):noMoves?(turn==='w'?'0-1':'1-0'):'*';
  const lang=useLang(),[recFmt,setRecFmt]=useState(()=>{try{return localStorage.getItem('rec_fmt')}catch(e){return null}}),fmt=FORMATS[recFmt]?recFmt:lang==='vi'?'vi':lang==='zh'?'cn':'wxf';
  const [imp,setImp]=useState(false),[impText,setImpText]=useState(''),[impMsg,setImpMsg]=useState('');
  const exportText=()=>up?upGameText(mv,resStr):exportRecord(fmt,{fen:toFen(states[0].b,states[0].turn),moves:states.slice(1).map(x=>x.last).filter(Boolean),result:resStr,meta:{date:new Date().toISOString().slice(0,10).replace(/-/g,'.')}});
  // load a game record: shown from the first move so it can be stepped through; "Play from this position" continues it
  const loadRecord=txt=>{const r=parseRecord(txt);if(!r.count){setImpMsg(r.error==='no moves found'?'No moves found in this text.':r.error||'No moves found in this text.');return}
    const p=parse(r.fen);let cb=p.b,ct=p.turn,lh=[],ll=null,cc=false;for(const [f,t2] of r.moves){lh.push({b:cb,hid:NO_HID,turn:ct,last:ll,cap:cc});cc=!!cb[t2];ll=[f,t2];cb=apply(cb,[f,t2]);ct=ct==='w'?'b':'w'}
    setMode('play');setVsRaw('two');setHist(lh);setB(cb);setHid(NO_HID);setTurn(ct);setLast(ll);setCap(cc);setSel(null);setNote('');setView(0);setMsg('');
    setImpMsg(`${r.count} ${t('moves')} ${t('loaded.')}`+(r.error?' '+t('Stopped at')+' '+r.error.replace(/^move (\d+)/,(m0,n)=>t('move')+' '+n):''));setImp(false)};
  const importFile=async f=>{if(!f)return;try{setImpText(await f.text())}catch(e){setImpMsg('Could not read the file.')}};
  const copyMoves=async()=>{try{await navigator.clipboard.writeText(exportText());setMsg('Game copied to the clipboard.')}catch(e){setMsg('Could not copy; use Download game instead.')}};
  const downloadGame=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportText()],{type:'text/plain'}));a.download=up?'co-up-game.txt':'xiangqi-game.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
  const playFrom=()=>{if(view===null)return;const st=states[view];setHist(hist.slice(0,view));setB(st.b);setHid(st.hid||NO_HID);setTurn(st.turn);setLast(st.last);setCap(!!st.cap);setView(null);setSel(null);setNote('')};
  useEffect(()=>{const on=()=>setOnline(true),off=()=>setOnline(false);window.addEventListener('online',on);window.addEventListener('offline',off);return()=>{window.removeEventListener('online',on);window.removeEventListener('offline',off)}},[]);
  useEffect(()=>{const h=e=>{if(mode!=='play'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowLeft'){e.preventDefault();goto(cur-1)}else if(e.key==='ArrowRight'){e.preventDefault();goto(cur+1)}};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)});
  useEffect(()=>{const el=histRef.current;if(el&&view===null)el.scrollTop=el.scrollHeight},[n,view]);
  const targets=sel!==null?ms.filter(m=>m[0]===sel).map(m=>m[1]):[];
  const who=turn==='w'?'Red':'Black',other=turn==='w'?'Black':'Red';
  const status=onl&&onl.result!==null?'Game over':mode==='edit'?'Edit mode':noMoves?(chk?`Checkmate! ${other} wins`:`${who} has no legal moves: ${other} wins`):res?res.text:`${who} to move`+(busy?' (thinking…)':'');
  const lines=[];for(let r=0;r<10;r++)lines.push([X(0),Y(r),X(8),Y(r)]);
  for(let c=0;c<9;c++){if(c===0||c===8)lines.push([X(c),Y(0),X(c),Y(9)]);else lines.push([X(c),Y(0),X(c),Y(4)],[X(c),Y(5),X(c),Y(9)])}
  [[3,0,5,2],[5,0,3,2],[3,7,5,9],[5,7,3,9]].forEach(([a,r,c,s])=>lines.push([X(a),Y(r),X(c),Y(s)]));
  const getSave=()=>({title:`${t(up?'Jieqi':'Xiangqi')} · ${hist.length} ${t('moves')}`,data:{...encB(b,hid),turn,last,cap,vs:vsRaw,lv,human,hist:hist.map(h=>({...encB(h.b,h.hid),turn:h.turn,last:h.last,cap:!!h.cap}))}});
  useAutoSave({game:up?'jieqi':'xiangqi',n:hist.length,over:over&&mode==='play',online:onl,getSave});
  return <div className="wrap"><div className="boardbox">
    <svg className="board" viewBox="0 0 460 510">
      <defs>
        <linearGradient id="xq-bd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0d8a4"/><stop offset=".6" stopColor="#e6c78c"/><stop offset="1" stopColor="#d6b073"/></linearGradient>
        <radialGradient id="xq-top" cx=".35" cy=".3" r=".85"><stop offset="0" stopColor="#fff6dc"/><stop offset=".6" stopColor="#f0d9a3"/><stop offset="1" stopColor="#d4b073"/></radialGradient>
        <radialGradient id="xq-hid" cx=".35" cy=".3" r=".85"><stop offset="0" stopColor="#d9b07a"/><stop offset=".6" stopColor="#b98b52"/><stop offset="1" stopColor="#8f6733"/></radialGradient>
        <linearGradient id="xq-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b88a4e"/><stop offset="1" stopColor="#6e4a22"/></linearGradient>
        <filter id="xq-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.4"/></filter>
      </defs>
      <rect width="460" height="510" fill="url(#xq-bd)"/>
      {lines.map((l,i)=><line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="#5a3a1a" strokeWidth="1.5"/>)}
      {MARKS.map(([r,c])=><path key={'m'+r+c} d={markPath(r,c)} fill="none" stroke="#5a3a1a" strokeWidth="1.5"/>)}
      {dLast&&<><circle cx={px(dLast[0])} cy={py(dLast[0])} r="22" fill="none" stroke="#c9a000" strokeWidth="3" strokeDasharray="5 4"/>
        <circle cx={px(dLast[1])} cy={py(dLast[1])} r="27" fill="rgba(255,214,0,.35)" stroke="#e6b800" strokeWidth="3"/></>}
      {anaOn&&anaRes&&anaRes.lines&&anaRes.lines[0]&&!over&&(()=>{const[f,t2]=anaRes.lines[0].move,x1=px(f),y1=py(f),x2=px(t2),y2=py(t2),a=Math.atan2(y2-y1,x2-x1),sx=x1+Math.cos(a)*14,sy=y1+Math.sin(a)*14,ex=x2-Math.cos(a)*12,ey=y2-Math.sin(a)*12;
        return <g pointerEvents="none" opacity={anaRes.stale?.35:.85}><line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#1e88e5" strokeWidth="6" strokeLinecap="round"/>
          <polygon points={`${x2-Math.cos(a)*4},${y2-Math.sin(a)*4} ${ex-Math.sin(a)*9},${ey+Math.cos(a)*9} ${ex+Math.sin(a)*9},${ey-Math.cos(a)*9}`} fill="#1e88e5"/></g>})()}
      {datk.map(i=><circle key={'a'+i} cx={px(i)} cy={py(i)} r="26" fill="none" stroke="#e53935" strokeWidth="3" strokeDasharray="4 3"/>)}
      {dKing>=0&&<circle cx={px(dKing)} cy={py(dKing)} r="26" fill="rgba(229,57,53,.35)" stroke="#e53935" strokeWidth="4"><animate attributeName="r" values="24;31;24" dur="0.9s" repeatCount="indefinite"/></circle>}
      {!sv&&learnedCells.map(i=><circle key={'l'+i} cx={px(i)} cy={py(i)} r="28" fill="none" stroke="#ab47bc" strokeWidth="3" strokeDasharray="3 3"/>)}
      {fix!==null&&<circle cx={px(fix)} cy={py(fix)} r="28" fill="none" stroke="#1e88e5" strokeWidth="3" strokeDasharray="5 3"/>}
      {db.map((p,i)=>{const cx=px(i),cy=py(i);return <g key={i} onClick={()=>click(i)} style={{cursor:'pointer'}}>
        <circle cx={cx} cy={cy} r="23" fill="transparent"/>
        {p&&(()=>{const lift=sel===i?4:0,col=red(p)?'#b22':'#222',ring=sel===i?'#2a7':!sv&&flags.includes(i)?'#f80':null;return <g pointerEvents="none">
          <ellipse cx={cx+2} cy={cy+(lift?9:6)} rx={lift?21:20} ry={lift?15:14} fill="#000" opacity={lift?.28:.38} filter="url(#xq-blur)"/>
          <g transform={`translate(0 ${-lift})`}>
            <circle cx={cx} cy={cy+3} r="21.5" fill="url(#xq-side)" stroke="#4a3118" strokeWidth="1"/>
            <circle cx={cx} cy={cy-0.5} r="21" fill={dHid[i]?'url(#xq-hid)':'url(#xq-top)'} stroke={ring||'#7c5a2c'} strokeWidth={ring?4:1.3}/>
            <circle cx={cx} cy={cy-0.5} r="16.5" fill="none" stroke={col} strokeWidth="1.4" opacity=".75"/>
            <ellipse cx={cx-6} cy={cy-9} rx="10" ry="5" fill="#fff" opacity=".28" transform={`rotate(-25 ${cx-6} ${cy-9})`}/>
            {dHid[i]?<><text x={cx+.8} y={cy+8.8} textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff" opacity=".35">?</text><text x={cx} y={cy+8} textAnchor="middle" fontSize="22" fontWeight="700" fill={col}>?</text></>
            :<><text x={cx+.8} y={cy+8.6} textAnchor="middle" fontSize="23" fontWeight="700" fill="#fff" opacity=".55">{glyph(p)}</text><text x={cx} y={cy+7.8} textAnchor="middle" fontSize="23" fontWeight="700" fill={col}>{glyph(p)}</text></>}</g></g>})()}
        {!sv&&targets.includes(i)&&<circle cx={cx} cy={cy} r="7" fill="#2a7" opacity=".7" pointerEvents="none"/>}</g>})}
    </svg></div>
    <div className="panel">
      {onHome&&<div className="row"><button onClick={onHome}>{t('← All games')}</button></div>}<h2 style={{margin:0}}>{t(up?'Jieqi (Hidden Xiangqi)':'Xiangqi')}</h2><div className="msg">{t(status)}</div>{onl&&onl.bar}{sv&&<div className="note">{t('Reviewing move ')}{view}{t(' of ')}{n}{t('. Arrow keys ◀ ▶ step through the game.')}</div>}{dchk&&(sv||!noMoves)&&<div className="warn">⚠ {dWho}{t(' general is in check!')}{!sv&&(vs==='two'||turn===human)?' Capture the attacker, block, or move the general.':''}</div>}{!online&&<div className="note">Offline: playing and photo scanning on this device still work; only the AI fallback needs a connection.</div>}{note&&<div className="note">{t(note)}</div>}<div className="msg">{t(msg)}</div>
      {!up&&!onl&&<div className="row"><button className={mode==='play'?'on':''} onClick={play}>{vs==='ai'?t('Play vs engine'):t('Play')}</button>
        <button className={mode==='edit'?'on':''} onClick={()=>{setView(null);setMode('edit')}}>{t('Set up position')}</button></div>}
      {!onl&&<div className="row seg"><button className={vs==='ai'&&!showOn?'on':''} onClick={()=>{setShowOn(false);setVs('ai')}}>{t('vs Engine')}</button><button className={vs==='two'&&!showOn?'on':''} onClick={()=>{setShowOn(false);setVs('two')}}>{t('2 players (same screen)')}</button>{!up&&<button className={showOn?'on':''} onClick={()=>setShowOn(true)}>{t('Online')}</button>}</div>}
      {!onl&&!up&&showOn&&<OnlineSetup game="xiangqi" onGo={(id,g)=>{location.hash='#/room/'+(g||'x')+'/'+id}}/>}
      {vs==='ai'&&!showOn&&<div className="row"><select value={lv} onChange={e=>setLv(+e.target.value)}>{LEVELS.map((l,i)=><option key={i} value={i}>{t(l)}</option>)}</select>
        <select value={human} onChange={e=>setHuman(e.target.value)}><option value="w">{t('You: Red')}</option><option value="b">{t('You: Black')}</option></select></div>}
      <div className="row">{!onl&&<button onClick={undo}>{t('Undo')}</button>}<button onClick={()=>setFlip(f=>!f)}>{t('Flip board')}</button>{!onl&&<button onClick={()=>startVariant(variant)}>{t('New game')}</button>}{!onl&&mode==='play'&&<><SaveButton game={up?'jieqi':'xiangqi'} slot={L&&L.id} getSave={getSave}/><ShareButton game={up?'jieqi':'xiangqi'} getSave={getSave}/></>}</div>
      {!up&&mode==='play'&&!onl&&<div className="row"><button className={ana?'on':''} onClick={()=>setAna(a=>!a)}>{t('Analysis')}</button></div>}
      {anaOn&&<div className="ana">{!anaRes?<span className="note">{t('Analysing…')}</span>:anaRes.lines.length===0?<span className="note">{t('No legal moves')}</span>:(()=>{
        const sc=anaRes.lines[0].score,mate=Math.abs(sc)>25000,pct=mate?(sc>0?100:0):50+50*Math.tanh(sc/450),txt=mate?(sc>0?t('Red wins'):t('Black wins')):(sc>0?'+':'')+(sc/100).toFixed(2);
        return <><div className="evbar" title={txt}><i style={{width:pct+'%'}}/><b>{txt}</b></div>
          <div className="note">{t('Depth')} {anaRes.depth}{anaRes.stale?' …':''}</div>
          <div className="cands">{anaRes.lines.slice(0,3).map((l,i)=><button key={i} className="mv" onClick={()=>{if(view===null&&!over&&(vs==='two'||turn===human)&&!onl)move(l.move)}}>{moveText(anaRes.b,l.move,anaRes.turn)} <span className="note">{(l.score>0?'+':'')+(l.score/100).toFixed(2)}</span></button>)}</div></>})()}</div>}
      {!up&&mode==='play'&&!onl&&n>=1&&<div className="row"><button onClick={rev&&!rev.fin?stopReview:runReview}>{rev&&!rev.fin?t('Stop review')+` ${rev.done}/${rev.total}`:t('Review game')}</button></div>}
      {rev&&revSum&&<div className="ana">{rev.fin&&<div className="note">{[t('Red'),t('Black')].map((nm,i)=>`${nm}: ${revSum[i]['??']} ?? · ${revSum[i]['?']} ? · ${revSum[i]['?!']} ?!`).join('   |   ')}</div>}
        {rev.fin&&<div className="note">{t('??  blunder (-3.0 or worse) · ?  mistake (-1.5) · ?!  inaccuracy (-0.7)')}</div>}
        {cur>=1&&rev.loss[cur-1]!==null&&rev.loss[cur-1]!==undefined&&grade(rev.loss[cur-1])&&rev.best[cur-1]&&<div className="note">{t('Better was')}: <button className="mv" onClick={()=>{}}>{moveText(states[cur-1].b,rev.best[cur-1],states[cur-1].turn)}</button> (−{(rev.loss[cur-1]/100).toFixed(2)})</div>}</div>}
      {up&&<UpInfo b={b} hid={hid}/>}
      {mode==='play'&&<>{(showMv||!!rev)&&<div className="hist" ref={histRef}>{mv.length===0&&<span className="note">{t('No moves yet')}</span>}
        {mv.map((t,i)=>{const first=states[0].turn,mover=i%2===0?first:first==='w'?'b':'w';
          return <span key={i}>{mover==='w'&&<span className="no">{Math.floor((i+(first==='w'?0:1))/2)+1}.</span>}<button className={'mv'+(cur===i+1?' cur':'')} onClick={()=>goto(i+1)}>{t}{rev&&rev.loss&&grade(rev.loss[i])&&<b className={'gr g'+grade(rev.loss[i]).length}>{grade(rev.loss[i])}</b>}</button></span>})}</div>}
        <div className="row"><button onClick={()=>goto(0)}>⏮</button><button onClick={()=>goto(cur-1)}>◀</button><button onClick={()=>goto(cur+1)}>▶</button><button onClick={()=>goto(n)}>⏭</button><button className={showMv?'on':''} onClick={toggleMv}>{t(showMv?'Hide moves':'Show moves')}</button>{sv&&<button onClick={()=>setView(null)}>{t('Back to game')}</button>}</div>
        {sv&&!onl&&<div className="row"><button onClick={playFrom}>{t('Play from this position')}</button></div>}
        <div className="row">{!up&&<select value={fmt} aria-label={t('Notation')} onChange={e=>{setRecFmt(e.target.value);try{localStorage.setItem('rec_fmt',e.target.value)}catch(x){}}}>{Object.entries(FORMATS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>}<button onClick={copyMoves}>{t('Copy moves')}</button><button onClick={downloadGame}>{t('Download game')}</button>{!up&&!onl&&<button className={imp?'on':''} onClick={()=>{setImp(x=>!x);setImpMsg('')}}>{t('Import game')}</button>}</div>
        {!up&&!onl&&imp&&<div className="fixbox"><div className="note">{t('Paste a game record (Chinese, Vietnamese, WXF, ICCS/UCI, PGN, DhtmlXQ) or choose a file.')}</div>
          <textarea value={impText} onChange={e=>setImpText(e.target.value)} rows={6} placeholder={'1. Pháo 2 bình 5   Mã 8 tiến 7\n2. 炮二平五 馬8進7\n3. C2=5 H8+7'} style={{width:'100%',boxSizing:'border-box',background:'#17130f',color:'#eee',border:'1px solid #352e25',borderRadius:12,padding:8}}/>
          <div className="row"><input type="file" accept=".txt,.pgn,.xq,.dhtmlxq,text/plain" onChange={e=>{const f=e.target.files[0];e.target.value='';importFile(f)}}/><button className="on" onClick={()=>loadRecord(impText)}>{t('Load')}</button></div></div>}
        {impMsg&&<div className="note">{t(impMsg)}</div>}</>}
      {mode==='edit'&&<>
        {fix!==null&&b[fix]&&(()=>{const inf=scanInfo.current&&scanInfo.current[fix],isRed=b[fix]===b[fix].toUpperCase(),order=[...new Set([...(inf?[inf.cls,...inf.alts]:[]),...'KABNRCP'])];
          return <div className="fixbox"><div className="note">{t(inf&&flags.includes(fix)?'Unsure piece: what is it?':'Change this piece to:')}</div>
            <div className="row">{order.map(c=><button key={c} className={b[fix].toUpperCase()===c?'on':''} onClick={()=>applyFix(c)}>{glyph(isRed?c:c.toLowerCase())}</button>)}</div>
            <div className="row"><button disabled={!pal||pal==='x'} onClick={()=>applyFix('pal')}>{t('Use palette piece')}</button><button onClick={()=>applyFix('x')}>{t('Remove')}</button><button onClick={()=>setFix(null)}>{t('Cancel')}</button></div></div>})()}
        {corr.length>0&&<div className="fixbox"><div className="note">{t('You changed: ')}{corr.map(c=>glyph(b[c.cell]===b[c.cell].toUpperCase()?c.from:c.from.toLowerCase())+' → '+glyph(b[c.cell])).join('   ')}</div>
          <div className="row"><button onClick={teach}>Teach the app (only if the new piece is right)</button></div></div>}
        <div className="row">{PIECES.map(p=><button key={p} className={pal===p?'on':''} onClick={()=>setPal(p)} style={{color:red(p)?'#f77':'#ddd'}}>{glyph(p)}</button>)}
          <button className={pal==='x'?'on':''} onClick={()=>setPal('x')}>{t('Erase')}</button></div>
        <div className="row"><select value={turn} onChange={e=>setTurn(e.target.value)}><option value="w">{t('Red to move')}</option><option value="b">{t('Black to move')}</option></select>
          <button onClick={()=>setB(Array(90).fill(''))}>{t('Clear')}</button>{hasDet&&<button onClick={aiReread}>{t('Re-read with AI')}</button>}</div>
        {userT.length>0&&<div className="row"><button onClick={()=>{clearUserTemplates();setUserT([]);setMsg('Saved corrections cleared.')}}>{t('Forget saved corrections (')}{userT.length})</button></div>}
        <div className="row">{t('Shift all: ')}<button onClick={()=>shift(0,-1)}>←</button><button onClick={()=>shift(0,1)}>→</button><button onClick={()=>shift(-1,0)}>↑</button><button onClick={()=>shift(1,0)}>↓</button></div></>}
      {!up&&!onl&&<><div className="row"><input value={fen} onChange={e=>setFen(e.target.value)} placeholder={t('FEN')}/>
        <button onClick={()=>load(fen)}>{t('Load')}</button><button onClick={()=>setFen(toFen(b,turn))}>{t('Get')}</button></div>
      <label>{t('Image to position: ')}<input type="file" accept="image/*" onChange={e=>{const f=e.target.files[0];e.target.value='';scan(f)}}/></label></>}
    </div></div>;
}
