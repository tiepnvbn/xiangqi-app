// Go AI: Monte-Carlo tree search (UCT) with random "light" playouts (no filling own eyes, simple ko, area scoring).
// Honest strength: fine for beginners and casual play on 9x9; weaker on 13x13 and 19x19 (not enough playouts in a browser).
import {nbrs,tryMove,areaScore,key,group} from './go.js';
// tac = chance of taking an obvious tactical move (safe capture / saving a stone in atari) before searching
export const GO_LEVELS=[
  {name:'Beginner',sims:0,ms:300,tac:0.5},
  {name:'Easy',sims:300,ms:1500,tac:0.6},
  {name:'Medium',sims:3000,ms:4000,tac:0.85},
  {name:'Hard',sims:12000,ms:7000,tac:0.95},
  {name:'Expert (~10s)',sims:60000,ms:10000,tac:0.97}];
let seed=123456789;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
export const setSeed=s=>{seed=s|0||1};

class Fast{                                   // minimal board for playouts
  constructor(b,N){this.N=N;this.b=Int8Array.from(b);this.nb=nbrs(N);this.ko=-1;this.mark=new Int32Array(N*N);this.stamp=0;this.stack=new Int32Array(N*N)}
  libsAny(i){const {b,nb,mark,stack}=this,p=b[i],s=++this.stamp;let sp=0;stack[sp++]=i;mark[i]=s;
    while(sp){const x=stack[--sp];for(const y of nb[x]){const v=b[y];if(v===0)return true;if(v===p&&mark[y]!==s){mark[y]=s;stack[sp++]=y}}}return false}
  removeGroup(i){const {b,nb,stack}=this,p=b[i];let sp=0,n=0;stack[sp++]=i;b[i]=0;n++;
    while(sp){const x=stack[--sp];for(const y of nb[x])if(b[y]===p){b[y]=0;n++;stack[sp++]=y}}return n}
  isEye(i,p){const {b,nb,N}=this;for(const y of nb[i])if(b[y]!==p)return false;
    const r=(i/N)|0,c=i%N;let bad=0,edge=r===0||c===0||r===N-1||c===N-1;
    for(const[dr,dc]of[[-1,-1],[-1,1],[1,-1],[1,1]]){const R=r+dr,C=c+dc;if(R<0||C<0||R>=N||C>=N)continue;const v=b[R*N+C];if(v!==p)bad++}
    return edge?bad===0:bad<=1}
  // play p at i; returns -1 when illegal (occupied, ko, suicide), otherwise the number of stones captured
  play(i,p){const {b,nb}=this;if(b[i]||i===this.ko)return -1;b[i]=p;let caps=0,capAt=-1;
    for(const y of nb[i])if(b[y]===3-p&&!this.libsAny(y)){const n=this.removeGroup(y);caps+=n;capAt=y}
    if(!caps&&!this.libsAny(i)){b[i]=0;return -1}
    this.ko=-1;if(caps===1){let own=0,libs=0;for(const y of nb[i]){if(b[y]===p)own++;else if(b[y]===0)libs++}if(own===0&&libs===1)this.ko=capAt}
    return caps}
  // pick a random legal move that does not fill an own eye; -1 = pass
  randomMove(p){const n=this.N*this.N,b=this.b,s=(rnd()*n)|0;
    // 1) prefer capturing / escaping atari around the last move area is skipped for speed; plain random with eye check
    for(let k=0;k<n;k++){const i=(s+k)%n;if(b[i]||i===this.ko)continue;if(this.isEye(i,p))continue;
      const save=Int8Array.from(b),ko=this.ko;if(this.play(i,p)>=0)return i;b.set(save);this.ko=ko}
    return -1}
}
function playout(f,toMove,komi,maxMoves){let p=toMove,passes=0;
  for(let m=0;m<maxMoves&&passes<2;m++){const mv=f.randomMove(p);if(mv<0)passes++;else passes=0;p=3-p}
  const s=areaScore(f.b,f.N,null,komi);return s.winner}                  // 1 or 2
function legalRoot(b,N,p,hist){const out=[],nb=nbrs(N),f=new Fast(b,N);
  for(let i=0;i<N*N;i++){if(b[i])continue;const r=tryMove(b,N,i,p,hist);if(!r)continue;if(f.isEye(i,p)&&r.caps===0)continue;out.push(i)}return out}
function tactics(b,N,p,cands,hist){const nb=nbrs(N);let best=-1,bs=0;
  for(const i of cands){const r=tryMove(b,N,i,p,hist);if(!r)continue;const g=group(r.b,N,i);let sc=0;
    if(g.libs.length>=2){
      if(r.caps>0)sc=10+r.caps;
      for(const n of nb[i])if(b[n]===p){const g0=group(b,N,n);if(g0.libs.length===1&&g0.libs[0]===i)sc=Math.max(sc,6+g0.stones.length)}}
    if(sc>bs){bs=sc;best=i}}
  return best}
export function thinkGo({board,N,player,level=2,komi,histKeys,prevPass,deadline}){
  const lv=GO_LEVELS[Math.max(0,Math.min(GO_LEVELS.length-1,level))],t0=Date.now(),hist=new Set(histKeys||[]);
  const b=Int8Array.from(board),opp=3-player;
  const cands=legalRoot(b,N,player,hist),cur=areaScore(b,N,null,komi);
  const iWin=cur.winner===player;
  // pass when the opponent just passed and we are already ahead on the board (all stones counted alive), or when nothing sensible is left
  if(prevPass&&iWin)return{move:'p',info:{why:'ahead'}};
  if(!cands.length)return{move:'p',info:{why:'no moves'}};
  if(lv.sims===0){                                   // Beginner: prefer captures, then escaping atari, else random
    let best=null,bs=-1;for(const i of cands){const r=tryMove(b,N,i,player,hist);const s=r.caps*10+rnd();if(s>bs){bs=s;best=i}}
    return{move:best,info:{sims:0,ms:Date.now()-t0}}}
  // cheap tactics first: capture safely, or extend a friendly group that is in atari
  const tm=tactics(b,N,player,cands,hist);if(tm>=0&&rnd()<lv.tac)return{move:tm,info:{sims:0,ms:Date.now()-t0,tactic:true}};
  // MCTS
  const maxMoves=N*N*2,end=t0+Math.min(lv.ms,deadline||1e9);
  const root={m:-1,p:opp,w:0,n:0,ch:[],un:cands.slice(),par:null};
  // shuffle untried so expansion order is random, then move capturing moves to the end (they are tried first)
  for(let k=root.un.length-1;k>0;k--){const j=(rnd()*(k+1))|0;[root.un[k],root.un[j]]=[root.un[j],root.un[k]]}
  const capOf=new Map(cands.map(i=>[i,tryMove(b,N,i,player,hist).caps]));root.un.sort((x,y)=>capOf.get(x)-capOf.get(y));
  let sims=0;
  while(sims<lv.sims){
    if((sims&15)===0&&Date.now()>=end)break;
    const f=new Fast(b,N);let node=root,p=player,dead=false;
    // selection: descend while the node is "full enough" (progressive widening: more children as it gets visited)
    for(;;){
      if(node.un.length&&node.ch.length<2+Math.sqrt(node.n)*1.2)break;
      if(!node.ch.length)break;
      let bestc=null,bv=-1e9;const lg=Math.log(node.n+1);
      for(const c of node.ch){const v=c.w/(c.n||1)+0.6*Math.sqrt(lg/(c.n||1));if(v>bv){bv=v;bestc=c}}
      node=bestc;if(f.play(node.m,node.p)<0){dead=true;break}p=3-node.p}
    if(!dead&&node.un&&node.un.length){                          // expansion: first untried move that is legal here
      let m=-1,cp=0;while(node.un.length){m=node.un.pop();cp=f.play(m,p);if(cp>=0)break;m=-1}
      if(m>=0){const c={m,p,w:0,n:0,ch:[],un:null,par:node};if(cp>0){c.n=8;c.w=6}   // prior: captures are usually goodnode.ch.push(c);node=c;p=3-p;
        const un=[];for(let i=0;i<N*N;i++)if(!f.b[i]&&!f.isEye(i,p))un.push(i);
        for(let k=un.length-1;k>0;k--){const j=(rnd()*(k+1))|0;[un[k],un[j]]=[un[j],un[k]]}c.un=un}}
    const winner=playout(f,p,komi,maxMoves);
    for(let c=node;c;c=c.par){c.n++;if(c.m>=0&&winner===c.p)c.w++}
    sims++}
  let best=null,bn=-1;for(const c of root.ch)if(c.n>bn){bn=c.n;best=c}
  const wr=best?best.w/best.n:0;
  if(!best)return{move:cands[(rnd()*cands.length)|0],info:{sims,ms:Date.now()-t0}};
  if(prevPass&&wr>0.9)return{move:'p',info:{why:'winning',sims,wr}};
  return{move:best.m,info:{sims,ms:Date.now()-t0,wr}}}
