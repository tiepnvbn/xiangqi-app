import {useEffect,useRef,useState} from 'react';
import {t,useLang} from '../i18n.js';
import {useChat,PRESETS,presetText} from './useChat.js';
import {mask,isClean,hasLinkOrContact,cleanInput} from '../chatFilter.js';
const ERR={rate_limited:'Slow down a little.',muted:'You have been muted by the room owner.',not_allowed:'The room owner has not allowed guests to chat.',no_links:'Guests cannot post links or contact details.',room_full:'This room has reached its message limit.'};
// Chat drawer: quick reactions for everyone allowed to write; owner controls for guests, the invited player and retention.
export default function ChatPanel({room,getToken,applyRoom,labels}){
  useLang();
  const c=useChat(room.id,room,getToken,true,applyRoom),[open,setOpen]=useState(false),[err,setErr]=useState(''),[txt,setTxt]=useState(''),end=useRef(null);
  const st=c.status,owner=st&&st.role==='owner',other=owner?1-st.seat:-1;
  useEffect(()=>{if(open){c.markSeen();if(end.current)end.current.scrollTop=end.current.scrollHeight}},[open,c.msgs.length]);
  const act=async p=>{setErr('');const r=await p;if(!r.ok)setErr(ERR[r.error]||r.error)};
  const submit=async e=>{e&&e.preventDefault();const v=cleanInput(txt);if(!v)return;setErr('');
    if(!isClean(v)){setErr('Please keep the chat friendly.');return}
    if(st&&st.role==='guest'&&hasLinkOrContact(v)){setErr(ERR.no_links);return}
    const r=await c.sendText(v);if(r.ok)setTxt('');else setErr(ERR[r.error]||r.error)};
  const show=m=>m.kind==='text'?mask(m.body):t(presetText(m.body));
  const who=m=>m.seat>=0?(labels&&labels[m.seat]?t(labels[m.seat]).replace(/\s*\(.*\)/,''):''):t('Guest');
  const badge=c.unread+(owner?c.requests:0);
  return <div className="chat">
    <button className={open?'on':''} onClick={()=>setOpen(o=>!o)}>💬 {t('Chat')}{badge>0&&<span className="badge">{badge}</span>}</button>
    {open&&<div className="chatbox">
      <div className="msgs" ref={end}>{c.msgs.length===0&&<div className="note">{t('Nothing here yet. Say hello!')}</div>}
        {c.msgs.map(m=><div key={m.id} className={'msg1'+(c.mine(m)?' me':'')}><b className={'s'+m.seat}>{m.name}{m.seat<0?' ('+t('Guest')+')':''}</b> {show(m)}{owner&&<button className="x" title={t('Delete')} onClick={()=>act(c.del(m.id))}>✕</button>}</div>)}</div>
      {st&&st.can_write&&<form className="say" onSubmit={submit}><input value={txt} maxLength={200} placeholder={t('Type a message…')} onChange={e=>setTxt(e.target.value)} enterKeyHint="send"/><button type="submit" className="on" disabled={!txt.trim()}>{t('Send')}</button></form>}
      {st&&st.can_write&&<div className="presets">{PRESETS.map(([k,txt])=><button key={k} onClick={()=>act(c.send(k))}>{t(txt)}</button>)}</div>}
      {st&&!st.can_write&&<div className="note">{st.role==='guest'
        ?(st.grant==='muted'||st.grant==='banned'?t('You have been muted by the room owner.'):st.grant==='requested'?t('Request sent. Waiting for the owner.'):<>{t('The room owner has not allowed guests to chat.')} <button onClick={()=>act(c.request())}>{t('Request to chat')}</button></>)
        :t('You have been muted by the room owner.')}</div>}
      {err&&<div className="note" style={{color:'#e66'}}>{t(err)}</div>}
      {owner&&<div className="owner">
        <div className="note">{t('Guests can chat:')}</div>
        <div className="row">{[['off','Off'],['ask','Ask me'],['on','On']].map(([k,l])=><button key={k} className={room.guest_chat===k?'on':''} onClick={()=>act(c.setMode(k))}>{t(l)}</button>)}</div>
        <div className="note">{t('Keep chat for')} <select value={room.chat_keep_days} onChange={e=>act(c.setKeep(+e.target.value))}>{[1,3,7,30].map(d=><option key={d} value={d}>{d===1?t('1 day'):d+' '+t('days')}</option>)}</select></div>
        {room.seated[other]&&<div className="row"><span className="note">{t('Invited player')}: {room.players[other]}</span><button onClick={()=>act(c.muteSeat(other,!room.chat_muted[other]))}>{room.chat_muted[other]?t('Unmute'):t('Mute')}</button></div>}
        <div className="note">{t('Guests')}</div>
        {c.grants.length===0&&<div className="note">{t('No guests yet')}</div>}
        {c.grants.map(g=><div key={g.guest_id} className="row g"><span className={'note'+(g.role==='requested'?' req':'')}>{g.name} · {t({allowed:'Allowed',muted:'Muted',requested:'Wants to chat',banned:'Kicked'}[g.role])}</span>
          <button onClick={()=>act(c.grant(g.guest_id,g.name,'allowed'))} disabled={g.role==='allowed'}>{t('Allow')}</button>
          <button onClick={()=>act(c.grant(g.guest_id,g.name,'muted'))} disabled={g.role==='muted'}>{t('Mute')}</button>
          <button className="danger" onClick={()=>act(c.grant(g.guest_id,g.name,'banned'))} disabled={g.role==='banned'}>{t('Kick')}</button></div>)}
      </div>}
    </div>}
  </div>}
