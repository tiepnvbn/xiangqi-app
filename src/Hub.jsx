import {useEffect,useState} from 'react';
import {t,useLang} from './i18n.js';
import {GAMES} from './games.js';
import App from './App.jsx';
import CaroGame from './CaroGame.jsx';
import RoomPage from './RoomPage.jsx';
import NewRoom from './NewRoom.jsx';
import ChessGame from './ChessGame.jsx';
import GoGame from './GoGame.jsx';
import Legal,{legalPage} from './Legal.jsx';
import {getLast,clearLast} from './account/last.js';
import {decodeShare} from './share.js';
import {openData,openAccount} from './account/store.js';
import {useLang as useL} from './i18n.js';
const ago=(ts,lang)=>{try{const s=Math.max(1,Math.round((Date.now()-ts)/1000)),f=new Intl.RelativeTimeFormat(lang,{numeric:'auto'});return s<3600?f.format(-Math.max(1,Math.round(s/60)),'minute'):s<86400?f.format(-Math.round(s/3600),'hour'):f.format(-Math.round(s/86400),'day')}catch(e){return''}};
function SharedGame({code,onHome}){const [bad,setBad]=useState(false);
  useEffect(()=>{let live=true;decodeShare(code).then(r=>{if(!live)return;if(r)openData(r.game,r.data);else setBad(true)});return()=>{live=false}},[code]);
  return <main className="hub"><h1>{bad?t('This link is not valid.'):'…'}</h1>{bad&&<button onClick={onHome}>{t('← All games')}</button>}</main>}
function Continue(){const lang=useL(),[,force]=useState(0),l=getLast(),g=l&&GAMES.find(x=>x.id===l.game);if(!g)return null;
  return <div className="resume"><div className="t"><small>{t('Continue')}</small><b>{l.title}</b><span>{ago(l.ts,lang)}</span></div><button className="on" onClick={()=>openData(l.game,l.data)}>{t('Resume')}</button><button aria-label={t('Dismiss')} onClick={()=>{clearLast();force(n=>n+1)}} className="x">✕</button></div>}
const read=()=>(typeof location==='undefined'?'':location.hash.replace(/^#\/?/,''));
// Hand-drawn icons (no external images, no text characters)
const Disc=({cx,cy,r=15,fill,ring,children})=><g><circle cx={cx} cy={cy} r={r} fill={fill} stroke={ring} strokeWidth="3"/><circle cx={cx} cy={cy} r={r-5} fill="none" stroke={ring} strokeWidth="1.5" opacity=".7"/>{children}</g>;
const ICONS={
  xiangqi:()=><svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="18" fill="#e8c98a"/>
    <g stroke="#5a3a1a" strokeWidth="2" fill="none"><path d="M16 22H80M16 38H80M16 58H80M16 74H80M16 22V74M80 22V74M32 22V38M48 22V38M64 22V38M32 58V74M48 58V74M64 58V74M38 22L58 38M58 22L38 38M38 58L58 74M58 58L38 74"/></g>
    <Disc cx={33} cy={48} fill="#f6e3b4" ring="#b22"/><Disc cx={63} cy={48} fill="#f6e3b4" ring="#222"/></svg>,
  jieqi:()=><svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="18" fill="#e8c98a"/>
    <Disc cx={36} cy={36} fill="#b98b52" ring="#222"><text x="36" y="45" textAnchor="middle" fontSize="26" fontWeight="700" fill="#222">?</text></Disc>
    <Disc cx={60} cy={58} r={18} fill="#b98b52" ring="#b22"><text x="60" y="68" textAnchor="middle" fontSize="30" fontWeight="700" fill="#b22">?</text></Disc></svg>,
  chess:()=><svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="18" fill="#f0d9b5"/>
    <g fill="#b58863">{[0,1,2,3,4,5].flatMap(r=>[0,1,2,3,4,5].map(c=>(r+c)%2?<rect key={r+'-'+c} x={6+c*14} y={6+r*14} width="14" height="14"/>:null))}</g>
    <g fill="#fff" stroke="#222" strokeWidth="2.5" strokeLinejoin="round"><circle cx="48" cy="30" r="10"/><path d="M40 42C42 54 36 58 32 72H64C60 58 54 54 56 42Z"/><rect x="26" y="72" width="44" height="9" rx="3"/></g></svg>,
  caro:()=><svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="18" fill="#f1e6c8"/>
    <g stroke="#9a8c6a" strokeWidth="1.5">{[1,2,3,4].map(k=><g key={k}><path d={`M12 ${12+k*14.4}H84`}/><path d={`M${12+k*14.4} 12V84`}/></g>)}</g>
    <g stroke="#d33" strokeWidth="5" strokeLinecap="round">{[0,1,2].map(k=><path key={k} d={`M${18+k*24} ${18+k*24}l10 10m0-10l-10 10`}/>)}</g>
    <g fill="none" stroke="#2e86de" strokeWidth="5"><circle cx="71" cy="25" r="6"/><circle cx="25" cy="71" r="6"/><circle cx="47" cy="71" r="6"/></g></svg>};
ICONS.go=()=><svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="18" fill="#dcb35c"/>
    <g stroke="#6b4e1e" strokeWidth="1.5">{[0,1,2,3,4].map(k=><g key={k}><path d={`M14 ${14+k*17}H82`}/><path d={`M${14+k*17} 14V82`}/></g>)}</g>
    <circle cx="31" cy="31" r="9" fill="#1b1b1b"/><circle cx="48" cy="48" r="9" fill="#f6f4ee" stroke="#777" strokeWidth="1.5"/><circle cx="65" cy="31" r="9" fill="#f6f4ee" stroke="#777" strokeWidth="1.5"/><circle cx="48" cy="65" r="9" fill="#1b1b1b"/><circle cx="65" cy="65" r="9" fill="#1b1b1b"/></svg>;
export default function Hub(){
  useLang();
  const [route,setRoute]=useState(read),[nonce,setNonce]=useState(0);
  useEffect(()=>{const f=()=>setRoute(read());window.addEventListener('hashchange',f);const g=()=>setNonce(n=>n+1);window.addEventListener('xq-load',g);return()=>{window.removeEventListener('hashchange',f);window.removeEventListener('xq-load',g)}},[]);
  const go=r=>{location.hash=r?'#/'+r:'#/'};
  const lp=legalPage();if(lp)return <Legal page={lp} onHome={()=>{go('');setNonce(n=>n+1)}}/>;
  const parts=route.split('/');
  if(parts[0]==='s')return <SharedGame key={parts[1]} code={parts[1]} onHome={()=>go('')}/>;
  if(parts[0]==='room'&&/^[0-9a-f]{8}$/.test(parts[2]||''))return <RoomPage key={parts[2]} id={parts[2]} onHome={()=>go('')} onGo={id=>go('room/x/'+id)}/>;
  if(parts[0]==='new')return <NewRoom key={parts[1]} game={parts[1]} onHome={()=>go('')} onGo={(id,g)=>go('room/'+(g||'x')+'/'+id)}/>;
  if(route==='xiangqi')return <App key={'std'+nonce} game="std" onHome={()=>go('')}/>;
  if(route==='jieqi')return <App key={'up'+nonce} game="up" onHome={()=>go('')}/>;
  if(route==='chess')return <ChessGame key={nonce} onHome={()=>go('')}/>;
  if(route==='caro')return <CaroGame key={nonce} onHome={()=>go('')}/>;
  if(route==='go')return <GoGame key={nonce} onHome={()=>go('')}/>;
  return <main className="hub"><header><h1>{t('Board Games')}</h1><p>{t('Pick a game. Everything runs on your device and works offline.')}</p></header>
    <Continue/>
    <div className="row" style={{marginBottom:14}}><button onClick={()=>openAccount('stats')}>{t('Stats & history')}</button></div>
    <div className="cards">{GAMES.map(g=>{const Icon=ICONS[g.id];return <a key={g.id} className="card" href={'#/'+g.id} style={{'--accent':g.color}}>
      <div className="ico"><Icon/></div><div className="ct"><h2>{t(g.title)}</h2><div className="sub">{t(g.sub)}</div><p>{t(g.desc)}</p>
      <div className="tags">{g.tags.map(x=><span key={x} className={x==='new'?'tag new':'tag'}>{t(x)}</span>)}</div></div></a>})}</div>
    <footer className="ver"><a href="/privacy">{t('Privacy')}</a> · <a href="/terms">{t('Terms')}</a> · {t('Build ')}{__BUILD__}</footer></main>}
