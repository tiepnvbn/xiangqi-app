// Go (weiqi / baduk) rules: captures, no suicide, positional superko, pass, area (Chinese-style) scoring with komi.
// Board = Int8Array(N*N): 0 empty, 1 black, 2 white. Black moves first. A move is a point index or 'p' (pass).
export const SIZES=[9,13,19];
export const defaultKomi=N=>N===9?7:7.5;
const NB={};
export function nbrs(N){if(NB[N])return NB[N];const a=[];for(let i=0;i<N*N;i++){const r=(i/N)|0,c=i%N,l=[];if(r>0)l.push(i-N);if(c>0)l.push(i-1);if(c<N-1)l.push(i+1);if(r<N-1)l.push(i+N);a.push(l)}return NB[N]=a}
export const newBoard=N=>new Int8Array(N*N);
export const key=b=>b.join('');
// the group containing i and its liberties
export function group(b,N,i){const nb=nbrs(N),p=b[i],seen=new Set([i]),st=[i],libs=new Set();
  while(st.length){const x=st.pop();for(const y of nb[x]){if(b[y]===0)libs.add(y);else if(b[y]===p&&!seen.has(y)){seen.add(y);st.push(y)}}}
  return{stones:[...seen],libs:[...libs]}}
// Try to play p at i. hist = Set of earlier board keys (positional superko) or null. Returns {b,caps} or null if illegal.
export function tryMove(b,N,i,p,hist){
  if(!Number.isInteger(i)||i<0||i>=N*N||b[i])return null;
  const nb=nbrs(N),o=3-p,c=Int8Array.from(b);c[i]=p;let caps=0;
  for(const n of nb[i])if(c[n]===o){const g=group(c,N,n);if(g.libs.length===0){for(const s of g.stones)c[s]=0;caps+=g.stones.length}}
  if(group(c,N,i).libs.length===0)return null;                 // suicide
  if(hist&&hist.has(key(c)))return null;                       // superko: may not recreate an earlier position
  return{b:c,caps}}
// Replay a move list. Returns the position plus validity info. Illegal/unknown moves stop the replay (illegalAt).
export function replay(N,moves){
  let b=newBoard(N);const hist=new Set([key(b)]),caps=[0,0];let passes=0,last=null,illegalAt=-1,ply=0;
  for(let k=0;k<moves.length;k++){const m=moves[k],p=k%2===0?1:2;
    if(m==='p'||m==='pass'){passes++;last={p,pass:true};ply++;continue}
    const r=tryMove(b,N,+m,p,hist);if(!r){illegalAt=k;break}
    b=r.b;caps[p-1]+=r.caps;hist.add(key(b));passes=0;last={p,i:+m};ply++}
  return{b,hist,caps,passes,last,turn:ply%2===0?1:2,ply,illegalAt,ended:passes>=2}}
// Area scoring: stones + empty regions that touch only one colour. dead = Set of point indexes removed first (local scoring phase).
export function areaScore(b0,N,dead,komi=defaultKomi(N)){
  const b=Int8Array.from(b0);if(dead)for(const i of dead)b[i]=0;
  const nb=nbrs(N),owner=new Int8Array(N*N);let black=0,white=0;
  for(let i=0;i<N*N;i++)if(b[i]===1){black++;owner[i]=1}else if(b[i]===2){white++;owner[i]=2}
  const seen=new Uint8Array(N*N);
  for(let i=0;i<N*N;i++){if(b[i]||seen[i])continue;const reg=[i],st=[i];seen[i]=1;let tb=false,tw=false;
    while(st.length){const x=st.pop();for(const y of nb[x]){if(b[y]===1)tb=true;else if(b[y]===2)tw=true;else if(!seen[y]){seen[y]=1;reg.push(y);st.push(y)}}}
    const o=tb&&!tw?1:tw&&!tb?2:0;if(o===1)black+=reg.length;else if(o===2)white+=reg.length;for(const x of reg)owner[x]=o}
  const diff=black-white-komi;
  return{black,white,komi,owner,diff,winner:diff>0?1:2}}
export const coord=(i,N)=>String.fromCharCode(65+(i%N>=8?i%N+1:i%N))+(N-((i/N)|0));   // Go notation skips the letter I
