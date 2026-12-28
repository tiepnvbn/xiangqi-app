// Accounts and saved games. Optional: the app works without signing in.
// Real mode = Supabase Auth + the saved_games table (supabase/schema.sql). Mock mode (?mock=1) keeps everything in localStorage for tests.
import {useSyncExternalStore} from 'react';
import {isMock} from '../online/transport.js';
import {setPlayerName} from '../online/useRoom.js';
export const GOOGLE=import.meta.env.VITE_AUTH_GOOGLE==='1';
const GAME_ROUTE={xiangqi:'xiangqi',jieqi:'jieqi',chess:'chess',caro:'caro',go:'go'};
export const GAME_IDS=Object.keys(GAME_ROUTE);

// ---- tiny store: {user, ready, recovery, open, tab, reason}
let st={user:null,ready:false,recovery:false,open:false,tab:'signin',reason:''};const subs=new Set();
const set=p=>{st={...st,...p};subs.forEach(f=>f())};
export const useAccount=()=>useSyncExternalStore(f=>{subs.add(f);return()=>subs.delete(f)},()=>st,()=>st);
export const openAccount=(tab,reason='')=>set({open:true,tab:tab||(st.user?'saves':'signin'),reason});
export const closeAccount=()=>set({open:false,reason:''});
const toUser=u=>u?{id:u.id,email:u.email||'',name:String((u.user_metadata&&u.user_metadata.name)||'').slice(0,24)}:null;
const applyUser=u=>{const user=toUser(u);set({user,ready:true});if(user&&user.name)setPlayerName(user.name)};
const clean=e=>{const m=String((e&&e.message)||e||'error');
  if(/Invalid login/i.test(m))return'Wrong email or password.';if(/already registered|already been registered/i.test(m))return'This email is already registered. Try signing in.';
  if(/Email not confirmed/i.test(m))return'Please confirm your email first (check your inbox).';if(/Password should be/i.test(m))return'Password must be at least 6 characters.';
  if(/rate limit|too many/i.test(m))return'Too many tries. Please wait a minute.';if(/provider is not enabled|Unsupported provider/i.test(m))return'This sign-in method is not enabled yet.';
  if(/not_signed_in/.test(m))return'Please sign in first.';if(/too_many_saves/.test(m))return'You have 50 saved games. Delete one first.';if(/bad_data/.test(m))return'This game is too large to save.';
  if(/Could not find the function|schema cache|relation .* does not exist/i.test(m))return'Saving is not set up yet: run supabase/schema.sql again.';
  return m};
const fail=e=>{throw new Error(clean(e))};

// ---- mock backend
const MK='mock_accounts',MS='mock_session',MG='mock_saves';
const mj=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},mw=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const uid=()=>Array.from({length:12},()=>'0123456789abcdef'[Math.random()*16|0]).join('');
const mockAuth={
  async init(){const s=mj(MS,null),u=s&&mj(MK,{})[s];applyUser(u?{id:u.id,email:u.email,user_metadata:{name:u.name}}:null)},
  async signUp(email,pw,name){const a=mj(MK,{});if(a[email])fail('already registered');if(pw.length<6)fail('Password should be at least 6');a[email]={id:uid(),email,pw,name:name||''};mw(MK,a);mw(MS,email);await this.init();return{needsConfirm:false}},
  async signIn(email,pw){const a=mj(MK,{});if(!a[email]||a[email].pw!==pw)fail('Invalid login');mw(MS,email);await this.init()},
  async signOut(){localStorage.removeItem(MS);await this.init()},
  async forgot(){}, async setPassword(pw){const e=mj(MS,null),a=mj(MK,{});if(e&&a[e]){a[e].pw=pw;mw(MK,a)}},
  async setName(name){const e=mj(MS,null),a=mj(MK,{});if(e&&a[e]){a[e].name=name;mw(MK,a)}await this.init()},
  async remove(){const e=mj(MS,null),a=mj(MK,{});if(e&&a[e]){const id=a[e].id;delete a[e];mw(MK,a);const g=mj(MG,[]).filter(x=>x.user_id!==id);mw(MG,g)}localStorage.removeItem(MS);await this.init()},
  async list(){const me=st.user;return mj(MG,[]).filter(x=>me&&x.user_id===me.id).map(({data,...r})=>r).sort((a,b)=>b.updated_at.localeCompare(a.updated_at))},
  async get(id){const me=st.user,r=mj(MG,[]).find(x=>x.id===id&&me&&x.user_id===me.id);if(!r)fail('not found');return r},
  async save({id,game,title,data}){const me=st.user;if(!me)fail('not_signed_in');if(JSON.stringify(data).length>200000)fail('bad_data');const all=mj(MG,[]),now=new Date().toISOString();
    const ex=id&&all.find(x=>x.id===id&&x.user_id===me.id);title=String(title||'Game').slice(0,80);
    if(ex){Object.assign(ex,{game,title,data,updated_at:now});mw(MG,all);const {data:_,...r}=ex;return r}
    if(all.filter(x=>x.user_id===me.id).length>=50)fail('too_many_saves');const r={id:'m'+uid(),user_id:me.id,game,title,data,created_at:now,updated_at:now};all.push(r);mw(MG,all);const {data:_,...o}=r;return o},
  async del(id){const me=st.user;mw(MG,mj(MG,[]).filter(x=>!(x.id===id&&me&&x.user_id===me.id)))}};

// ---- real backend
const real=(()=>{let c=null;const cl=async()=>{if(!c){const m=await import('../online/client.js');c=await m.client()}return c};
  const ok=r=>{if(r.error)fail(r.error);return r.data};
  return{
    async init(){const c=await cl();const {data}=await c.auth.getSession();applyUser(data.session&&data.session.user);
      c.auth.onAuthStateChange((ev,s)=>{applyUser(s&&s.user);if(ev==='PASSWORD_RECOVERY')set({recovery:true,open:true,tab:'recover'})})},
    async signUp(email,pw,name){const c=await cl();const d=ok(await c.auth.signUp({email,password:pw,options:{data:{name:name||''},emailRedirectTo:location.origin}}));return{needsConfirm:!d.session}},
    async signIn(email,pw){ok(await (await cl()).auth.signInWithPassword({email,password:pw}))},
    async google(){ok(await (await cl()).auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}}))},
    async signOut(){await (await cl()).auth.signOut()},
    async forgot(email){ok(await (await cl()).auth.resetPasswordForEmail(email,{redirectTo:location.origin}))},
    async setPassword(pw){ok(await (await cl()).auth.updateUser({password:pw}))},
    async setName(name){const d=ok(await (await cl()).auth.updateUser({data:{name}}));applyUser(d.user)},
    async remove(){const c=await cl();ok(await c.rpc('delete_my_account'));await c.auth.signOut()},
    async list(){const c=await cl();return ok(await c.from('saved_games').select('id,game,title,created_at,updated_at').order('updated_at',{ascending:false}).limit(60))||[]},
    async get(id){const c=await cl();const r=ok(await c.from('saved_games').select('*').eq('id',id).maybeSingle());if(!r)fail('not found');return r},
    async save({id,game,title,data}){const c=await cl();return ok(await c.rpc('save_game',{p_id:id||null,p_game:game,p_title:title,p_data:data}))},
    async del(id){const c=await cl();ok(await c.rpc('delete_saved_game',{p_id:id}))}}})();
const be=isMock?mockAuth:real;

export const auth={
  init:()=>be.init().catch(()=>set({ready:true})),
  signUp:(e,p,n)=>be.signUp(e.trim(),p,(n||'').trim().slice(0,24)),signIn:(e,p)=>be.signIn(e.trim(),p),google:()=>be.google&&be.google(),
  signOut:()=>be.signOut(),forgot:e=>be.forgot(e.trim()),
  setPassword:async p=>{await be.setPassword(p);set({recovery:false})},setName:n=>{const v=n.trim().slice(0,24);setPlayerName(v);return be.setName(v)},remove:()=>be.remove()};
export const saves={list:()=>be.list(),del:id=>be.del(id),save:o=>be.save(o),get:id=>be.get(id)};

// ---- opening a saved game: remember it, go to the game's page (the game reads it when it starts)
let pending=null;
export const consumeLoad=game=>{if(pending&&pending.game===game){const p=pending;pending=null;return p}return null};
export function openData(game,data,id=null){pending={game,id,data};closeAccount();
  const want='#/'+GAME_ROUTE[game];if(location.hash===want)window.dispatchEvent(new Event('xq-load'));else location.hash=want}
export async function openSaved(row){const full=row.data?row:await saves.get(row.id);openData(full.game,full.data,full.id)}
