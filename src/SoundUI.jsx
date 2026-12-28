import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {t,useLang} from './i18n.js';
import {useSound,setSound,play} from './sound.js';
const Spk=({off})=><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/>{off?<path d="M17 9l5 6M22 9l-5 6"/>:<path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>}</svg>;
// Speaker button in the dock; opens the sound settings sheet
export function SoundButton(){useLang();const s=useSound(),[open,setOpen]=useState(false);
  return <><button className={'sndbtn'+(s.on?' on':'')} onClick={()=>setOpen(true)} title={t('Sound')} aria-label={t('Sound')}><Spk off={!s.on}/></button>{open&&createPortal(<SoundSheet onClose={()=>setOpen(false)}/>,document.body)}</>}
const Sw=({v,on})=><button role="switch" aria-checked={v} className={'sw'+(v?' on':'')} onClick={()=>on(!v)}/>;
function SoundSheet({onClose}){useLang();const s=useSound();
  useEffect(()=>{const f=e=>{if(e.key==='Escape')onClose()};addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[]);
  const row=(l,sub,ctl)=><div className="srow"><div className="l">{t(l)}{sub&&<small>{t(sub)}</small>}</div>{ctl}</div>;
  const canVib=typeof navigator!=='undefined'&&!!navigator.vibrate;
  return <div className="modalbg sheetbg" onClick={e=>{if(e.target===e.currentTarget)onClose()}}><div className="sheet" role="dialog" aria-modal="true" aria-label={t('Sound')}>
    <div className="grab"/><div className="mh"><h3>{t('Sound')}</h3><button onClick={onClose} aria-label={t('Close')}>✕</button></div>
    {row('Sound','Master switch for all game sounds',<Sw v={s.on} on={v=>{setSound({on:v});if(v)play('move',true)}}/>)}
    {row('Volume',null,<input type="range" min="0" max="100" value={Math.round(s.vol*100)} onChange={e=>setSound({vol:e.target.value/100})} onPointerUp={()=>play('move',true)} className="vol" aria-label={t('Volume')}/>)}
    {row('Move & capture sounds','Wood click, stone tap',<Sw v={s.moves} on={v=>setSound({moves:v})}/>)}
    {row('Check & game-over jingles','Check, win, lose, draw',<Sw v={s.jingles} on={v=>setSound({jingles:v})}/>)}
    {canVib&&row('Vibration','Phones only',<Sw v={s.vib} on={v=>{setSound({vib:v});if(v&&navigator.vibrate)navigator.vibrate(30)}}/>)}
    <div className="row" style={{marginTop:8}}><button onClick={()=>play('move',true)}>{t('Test move')}</button><button onClick={()=>play('capture',true)}>{t('Test capture')}</button><button onClick={()=>play('win',true)}>{t('Test win')}</button></div></div></div>}
