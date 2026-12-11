import {newBoard,tryMove,replay,areaScore,group,coord,key} from './go.js';
import {thinkGo,GO_LEVELS,setSeed} from './goAI.js';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const N=9,at=(r,c)=>r*N+c;
// capture a single stone
{let b=newBoard(N);b[at(4,4)]=2;b[at(3,4)]=1;b[at(4,3)]=1;b[at(5,4)]=1;const r=tryMove(b,N,at(4,5),1,null);ok('capture single stone',r&&r.caps===1&&r.b[at(4,4)]===0);}
// capture a group
{let b=newBoard(N);b[at(0,0)]=2;b[at(0,1)]=2;b[at(1,0)]=1;b[at(1,1)]=1;const r=tryMove(b,N,at(0,2),1,null);ok('capture a 2-stone group in the corner',r&&r.caps===2&&r.b[at(0,0)]===0&&r.b[at(0,1)]===0);}
// suicide illegal, but allowed if it captures
{let b=newBoard(N);b[at(0,1)]=2;b[at(1,0)]=2;ok('suicide is illegal',tryMove(b,N,at(0,0),1,null)===null);
 b[at(0,2)]=1;b[at(1,1)]=1;b[at(0,1)]=2;b[at(1,0)]=2;b[at(2,0)]=1;       // white (0,1) has libs? (0,0),(… make capture-by-filling case
 let c=newBoard(N);c[at(0,1)]=2;c[at(1,0)]=2;c[at(0,2)]=1;c[at(1,1)]=1;c[at(2,0)]=1;
 const r=tryMove(c,N,at(0,0),1,null);ok('a move that captures is not suicide',r&&r.caps===2,JSON.stringify(r&&r.caps));}
// ko: black captures, white may not immediately recapture (superko)
{ // explicit ko position: black at (0,0)? use middle ko
  // row3: . B W .   row4: B W . W   row5: . B W .   (black to capture at (4,2)... build via placement)
  const b=newBoard(N);const S=(r,c,p)=>{b[at(r,c)]=p};
  S(3,3,1);S(3,4,2);S(4,2,1);S(4,3,2);S(4,5,2);S(5,3,1);S(5,4,2);S(4,4,0);
  // black plays (4,4)? that captures white (4,3)?  Instead: white stone (4,3) surrounded by B (3,3),(5,3),(4,2) -> libs (4,4). Black plays (4,4): captures (4,3) and (4,4) has libs? neighbours (3,4)W,(5,4)W,(4,5)W,(4,3)now empty -> 1 liberty => ko
  const hist=new Set();
  const first=tryMove(b,N,at(4,4),1,hist);ok('ko: black captures',first&&first.caps===1);
  hist.add(Array.from(b).join(''));hist.add(first.b.join(''));
  const re=tryMove(first.b,N,at(4,3),2,hist);ok('ko: immediate recapture is illegal (superko)',re===null);
  const other=tryMove(first.b,N,at(8,8),2,hist);ok('ko: playing elsewhere is fine',!!other);
}
// replay, turn order, passes
{const r=replay(N,[at(4,4),at(4,5),'p','p']);ok('replay turn/passes',r.passes===2&&r.ended&&r.turn===1&&r.ply===4);
 ok('replay stops at an illegal move',replay(N,[at(4,4),at(4,4)]).illegalAt===1);
 ok('a stone placed after a pass resets the pass count',replay(N,['p',at(4,4)]).passes===0);}
// area scoring
{const b=newBoard(N);for(let r=0;r<N;r++){b[at(r,3)]=1;b[at(r,4)]=2}
 const s=areaScore(b,N,null,0);
 ok('area score numbers',s.black===27+9&&s.white===9+9*4,`${s.black} ${s.white}`);
 const s2=areaScore(b,N,null,7);ok('komi decides the winner',s2.winner===(s2.black-s2.white-7>0?1:2));
 // dead stone removal: lone white stone inside black area
 const c=newBoard(N);for(let r=0;r<N;r++)c[at(r,4)]=1;c[at(4,1)]=2;
 const alive=areaScore(c,N,null,0),dead=areaScore(c,N,new Set([at(4,1)]),0);
 ok('removing a dead stone gives its area to the surrounder',dead.black>alive.black&&dead.white===0,`${alive.black}->${dead.black}`);}
ok('coordinates skip I',coord(8,19)==='J19'&&coord(0,9)==='A9'&&coord(8,9)==='J9');
{const b=newBoard(N);b[at(4,4)]=1;b[at(4,5)]=1;const g=group(b,N,at(4,4));ok('group + liberties',g.stones.length===2&&g.libs.length===6);}

// ---- AI ----
{setSeed(42);const b=newBoard(N);
 // white stone in atari: black to move should capture it (level Medium)
 const c=newBoard(N);c[at(4,4)]=2;c[at(3,4)]=1;c[at(4,3)]=1;c[at(5,4)]=1;c[at(0,0)]=2;c[at(8,8)]=1;
 const r=thinkGo({board:c,N,player:1,level:2,komi:7,histKeys:[key(c)],prevPass:false});
 ok('AI (Medium) captures a stone in atari',r.move===at(4,5),String(r.move));
 const r0=thinkGo({board:c,N,player:1,level:0,komi:7,histKeys:[key(c)],prevPass:false});
 ok('AI (Beginner) also takes the capture',r0.move===at(4,5),String(r0.move));
 for(let lv=0;lv<4;lv++){const x=thinkGo({board:b,N,player:1,level:lv,komi:7,histKeys:[key(b)],prevPass:false});
   ok('AI level '+lv+' plays a legal opening move',Number.isInteger(x.move)&&!!tryMove(b,N,x.move,1,new Set([key(b)])),String(x.move));}
 // passes when ahead and the opponent just passed
 const w=newBoard(N);for(let r=0;r<N;r++)w[at(r,4)]=2;
 const ps=thinkGo({board:w,N,player:2,level:2,komi:7,histKeys:[key(w)],prevPass:true});
 ok('AI passes when the opponent passed and it is clearly ahead',ps.move==='p',String(ps.move));
 const np=thinkGo({board:w,N,player:1,level:2,komi:7,histKeys:[key(w)],prevPass:true});
 ok('AI keeps playing when behind after an opponent pass',np.move!=='p',String(np.move));
 // never returns an illegal move in a crowded position (random fill-in game)
 let rb=newBoard(N),hist=new Set([key(rb)]),p=1,okAll=true,passes=0;setSeed(7);
 for(let k=0;k<60&&passes<2;k++){const x=thinkGo({board:rb,N,player:p,level:1,komi:7,histKeys:[...hist],prevPass:passes>0});
   if(x.move==='p'){passes++;p=3-p;continue}const t=tryMove(rb,N,x.move,p,hist);if(!t){okAll=false;break}rb=t.b;hist.add(key(rb));passes=0;p=3-p}
 ok('AI self-play produces only legal moves (60 plies, Easy)',okAll);
}
console.log(bad?bad+' FAILED':'all go rules tests passed');process.exit(bad?1:0);
