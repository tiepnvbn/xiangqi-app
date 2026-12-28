import {useEffect,useRef,useState} from 'react';
import {t,useLang} from '../i18n.js';
import {GAMES} from '../games.js';
import {auth,saves,GOOGLE,openAccount,closeAccount,useAccount,openSaved} from './store.js';
import {encodeShare,shareUrl} from '../share.js';
import {useHistory,summarize,clearHistory} from './history.js';
const gameName=id=>{const g=GAMES.find(x=>x.id===id);return g?t(g.title):id};
const when=s=>{try{return new Date(s).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}catch(e){return''}};

// Small button in the bottom-right dock
export function AccountButton(){useLang();const a=useAccount();
  return <button className="acctbtn" onClick={()=>openAccount()} title={t('Account')}>{a.user?(a.user.name||a.user.email.split('@')[0]).slice(0,12):t('Sign in')}</button>}

// "Save" button inside a game. getSave() -> {title,data}. `slot` = id of the save this game was loaded from (saving again overwrites it).
export function SaveButton({game,getSave,slot}){useLang();const a=useAccount();const [s,setS]=useState(''),id=useRef(slot||null),timer=useRef();
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const click=async()=>{if(!a.user){openAccount('signin','Sign in to save this game.');return}
    setS('…');try{const {title,data}=getSave();const r=await saves.save({id:id.current,game,title,data});id.current=r.id;setS('Saved ✓')}catch(e){setS(String(e.message||e).slice(0,60))}
    clearTimeout(timer.current);timer.current=setTimeout(()=>setS(''),3000)};
  return <button onClick={click} title={t('Save this game to your account')}>{s?t(s):t('Save game')}</button>}

const OUT={win:'Won',lose:'Lost',draw:'Draw'};
function Stats(){useLang();const h=useHistory(),S=summarize(h),[ask,setAsk]=useState(false);
  return <div><h3>{t('Stats & history')}</h3><div className="note">{t('Results of games vs the computer and online games are kept on this device.')}</div>
    {!h.length&&<div className="note">{t('No finished games yet.')}</div>}
    {GAMES.filter(g=>S[g.id]).map(g=>{const s=S[g.id],f=m=>`${m.win}-${m.lose}-${m.draw}`;return <div key={g.id} className="saverow"><div className="st"><b>{t(g.title)}</b><div className="note">{t('vs AI')} {f(s.ai)} · {t('online')} {f(s.online)}</div></div></div>})}
    {!!h.length&&<div className="note" style={{marginTop:6}}>{t('Won-Lost-Draw')}</div>}
    {h.slice(0,25).map((x,i)=><div key={i} className="saverow"><div className="st"><b><span className={'oc '+x.outcome}>{t(OUT[x.outcome])}</span> · {gameName(x.game)}</b><div className="note">{t(x.mode==='ai'?'vs AI':'online')}{x.opp?' · '+x.opp:''} · {x.moves} {t('moves')} · {when(x.ts)}</div></div>{x.id&&<a className="btn" href={'#/room/'+x.game+'/'+x.id} onClick={closeAccount}>{t('Open room')}</a>}</div>)}
    {!!h.length&&<div className="row" style={{marginTop:8}}>{ask?<button className="danger" onClick={()=>{clearHistory();setAsk(false)}}>{t('Really delete?')}</button>:<button onClick={()=>setAsk(true)}>{t('Clear history')}</button>}</div>}</div>}

// "Share" button: puts the current game/position in a link and copies it (or opens the phone's share sheet)
export function ShareButton({game,getSave}){useLang();const [s,setS]=useState(''),timer=useRef();
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const click=async()=>{try{let {data}=getSave();if(data.hist&&(game==='xiangqi'||game==='jieqi'))data={...data,hist:[]};   // positions only: keeps the link short
      const url=shareUrl(await encodeShare(game,data));
      if(navigator.share){try{await navigator.share({title:'Board Games',url});setS('');return}catch(e){if(e&&e.name==='AbortError')return}}
      await navigator.clipboard.writeText(url);setS('Link copied ✓')}catch(e){setS('Could not copy the link')}
    clearTimeout(timer.current);timer.current=setTimeout(()=>setS(''),3000)};
  return <button onClick={click} title={t('Share this position as a link')}>{s?t(s):t('Share')}</button>}

function Saves(){const [rows,setRows]=useState(null),[err,setErr]=useState(''),[ask,setAsk]=useState(null);
  const load=()=>saves.list().then(setRows).catch(e=>{setErr(e.message);setRows([])});
  useEffect(()=>{load()},[]);
  const open=async r=>{try{await openSaved(r)}catch(e){setErr(e.message)}};
  const del=async r=>{try{await saves.del(r.id);setAsk(null);load()}catch(e){setErr(e.message)}};
  return <div><h3>{t('Saved games')}</h3>{err&&<div className="note err">{t(err)}</div>}
    {rows===null&&<div className="note">…</div>}
    {rows&&!rows.length&&<div className="note">{t('Nothing saved yet. Press "Save game" while you play.')}</div>}
    {rows&&rows.map(r=><div key={r.id} className="saverow"><div className="st"><b>{r.title}</b><div className="note">{gameName(r.game)} · {when(r.updated_at)}</div></div>
      <button onClick={()=>open(r)}>{t('Open')}</button>
      {ask===r.id?<button className="danger" onClick={()=>del(r)}>{t('Really delete?')}</button>:<button onClick={()=>setAsk(r.id)}>{t('Delete')}</button>}</div>)}</div>}

function Form({a}){const [tab,setTab]=useState(a.tab==='signup'?'signup':a.tab==='forgot'?'forgot':'signin'),[email,setEmail]=useState(''),[pw,setPw]=useState(''),[name,setName]=useState(''),[err,setErr]=useState(''),[info,setInfo]=useState(''),[busy,setBusy]=useState(false);
  const go=async()=>{setErr('');setInfo('');setBusy(true);
    try{if(tab==='signin')await auth.signIn(email,pw);
      else if(tab==='signup'){const r=await auth.signUp(email,pw,name);if(r.needsConfirm){setInfo('We sent you an email. Open the link in it to finish creating your account, then sign in.');setTab('signin')}}
      else{await auth.forgot(email);setInfo('If this email has an account, we sent a link to reset the password.')}
    }catch(e){setErr(e.message)}setBusy(false)};
  const submit=e=>{e.preventDefault();go()};
  return <form onSubmit={submit} className="acctform">
    {a.reason&&<div className="note">{t(a.reason)}</div>}
    <div className="row">{['signin','signup'].map(x=><button type="button" key={x} className={tab===x?'on':''} onClick={()=>{setTab(x);setErr('');setInfo('')}}>{t(x==='signin'?'Sign in':'Create account')}</button>)}</div>
    {tab==='signup'&&<label className="note">{t('Your name')}<div className="row"><input value={name} maxLength={24} autoComplete="nickname" onChange={e=>setName(e.target.value)}/></div></label>}
    <label className="note">{t('Email')}<div className="row"><input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></div></label>
    {tab!=='forgot'&&<label className="note">{t('Password')}<div className="row"><input type="password" required minLength={6} autoComplete={tab==='signup'?'new-password':'current-password'} value={pw} onChange={e=>setPw(e.target.value)}/></div></label>}
    {err&&<div className="note err">{t(err)}</div>}{info&&<div className="note ok">{t(info)}</div>}
    <div className="row"><button className="on" disabled={busy}>{t(tab==='signin'?'Sign in':tab==='signup'?'Create account':'Send reset link')}</button>
      {tab==='signin'&&<button type="button" onClick={()=>{setTab('forgot');setErr('');setInfo('')}}>{t('Forgot password?')}</button>}</div>
    {GOOGLE&&tab!=='forgot'&&<div className="row"><button type="button" onClick={()=>auth.google().catch(e=>setErr(e.message))}>{t('Continue with Google')}</button></div>}
    <div className="note" style={{color:'#999'}}>{t('An account is optional. Without one you can still play everything; with one you can save games and keep your name.')}</div></form>}

function Recover(){const [pw,setPw]=useState(''),[err,setErr]=useState('');
  return <form className="acctform" onSubmit={async e=>{e.preventDefault();try{await auth.setPassword(pw);closeAccount()}catch(x){setErr(x.message)}}}>
    <h3>{t('Choose a new password')}</h3><label className="note">{t('Password')}<div className="row"><input type="password" required minLength={6} autoComplete="new-password" value={pw} onChange={e=>setPw(e.target.value)}/></div></label>
    {err&&<div className="note err">{t(err)}</div>}<div className="row"><button className="on">{t('Save')}</button></div></form>}

function Profile({a}){const [name,setName]=useState(a.user.name),[msg,setMsg]=useState(''),[del,setDel]=useState(false),[err,setErr]=useState('');
  return <div><div className="note">{a.user.email}</div>
    <label className="note">{t('Your name')}<div className="row"><input value={name} maxLength={24} onChange={e=>setName(e.target.value)}/><button onClick={async()=>{try{await auth.setName(name);setMsg('Saved ✓')}catch(e){setErr(e.message)}}}>{t('Save')}</button></div></label>
    {msg&&<div className="note ok">{t(msg)}</div>}{err&&<div className="note err">{t(err)}</div>}
    <div className="row"><button onClick={()=>{auth.signOut();closeAccount()}}>{t('Sign out')}</button>
      {del?<button className="danger" onClick={async()=>{try{await auth.remove();closeAccount()}catch(e){setErr(e.message)}}}>{t('Yes, delete my account and saved games')}</button>:<button onClick={()=>setDel(true)}>{t('Delete account')}</button>}</div></div>}

export function AccountModal(){useLang();const a=useAccount();
  useEffect(()=>{if(!a.open)return;const f=e=>{if(e.key==='Escape')closeAccount()};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[a.open]);
  if(!a.open)return null;
  return <div className="modalbg" onClick={e=>{if(e.target===e.currentTarget)closeAccount()}}><div className="modal" role="dialog" aria-modal="true" aria-label={t('Account')}>
    <div className="mh"><h2>{t('Account')}</h2><button onClick={closeAccount} aria-label={t('Close')}>✕</button></div>
    {!a.recovery&&<div className="row seg" style={{marginBottom:10}}><button className={a.tab!=='stats'?'on':''} onClick={()=>openAccount(a.user?'saves':'signin')}>{t('Account')}</button><button className={a.tab==='stats'?'on':''} onClick={()=>openAccount('stats')}>{t('Stats & history')}</button></div>}
    {a.recovery?<Recover/>:a.tab==='stats'?<Stats/>:a.user?<><Saves/><hr/><Profile a={a}/></>:<Form a={a} key={a.tab+a.reason}/>}</div></div>}
