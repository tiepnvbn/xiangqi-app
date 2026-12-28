// Round trips: random games -> every export format -> parseRecord -> same moves. node src/test.record.js
import {START,parse,legal,apply} from './xq.js';
import {exportRecord,parseRecord,moveName} from './record.js';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
let seed=12345;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
function randomGame(plies,fen=START){const p=parse(fen);let b=p.b,t=p.turn;const mv=[];for(let i=0;i<plies;i++){const L=legal(b,t);if(!L.length)break;const m=L[(rnd()*L.length)|0];mv.push(m);b=apply(b,m);t=t==='w'?'b':'w'}return mv}
const same=(a,b)=>a.length===b.length&&a.every((m,i)=>m[0]===b[i][0]&&m[1]===b[i][1]);
for(const style of ['cn','vi','wxf','iccs']){let fails=0,total=0,plies=0,unnamed=0;
  for(let g=0;g<40;g++){const mv=randomGame(70+(g%5)*10);const txt=exportRecord(style,{moves:mv,result:'*'});const r=parseRecord(txt);total++;plies+=mv.length;
    if(r.error||!same(r.moves,mv)){fails++;if(fails<3)console.log('   ',style,'game',g,r.error||'moves differ',(r.moves||[]).length,'/',mv.length)}}
  ok(`${style}: ${total} random games (${plies} plies) round-trip`,fails===0,fails+' failed')}
// text forms people actually write
const T=(name,txt,n,first)=>{const r=parseRecord(txt);ok(name,!r.error&&r.count>=n,JSON.stringify(r.error)+' count '+r.count)};
T('Chinese, simplified, numbered','1. 炮二平五 马8进7\n2. 马二进三 车9平8\n3. 车一平二 马2进3',6);
T('Chinese without numbers','炮二平五 馬8進7 馬二進三 車9平8',4);
T('Vietnamese words','1. Pháo 2 bình 5 Mã 8 tiến 7\n2. Mã 2 tiến 3 Xe 9 bình 8',4);
T('Vietnamese without accents','1. Phao 2 binh 5 Ma 8 tien 7 2. Ma 2 tien 3 Xe 9 binh 8',4);
T('Vietnamese short (P2.5 M8+7)','1.P2.5 M8+7 2.M2+3 X9.8 3.X1.2 M2+3',6);
T('WXF','1. C2=5 H8+7\n2. H2+3 R9=8\n3. R1=2 C8=9',6);
T('ICCS list','h2e2 h9g7 h0g2 i9h9',4);
T('UCI position line','position fen rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1 moves h2e2 h9g7 h0g2',3);
T('App coordinate format (Ch2-e2)','1. Ch2-e2 Nh9-g7\n2. Nh0-g2',3);
T('PGN headers + comments','[Event "x"]\n[Red "A"]\n[Black "B"]\n[Result "1-0"]\n\n1. 炮二平五 {comment} 馬8進7 2. 馬二進三 車9平8 1-0',4);
{const r=parseRecord('[FEN "4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1"]\n1. 帥五平四');ok('custom FEN start',!r.error&&r.count===1&&r.fen.startsWith('4k4'),JSON.stringify(r))}
{const r=parseRecord('炮二平五 馬8進7 炮五平九');ok('illegal move is reported with its number',r.error&&/move 3/.test(r.error)&&r.count===2,JSON.stringify(r.error))}
{const r=parseRecord('hello world');ok('garbage gives an error, no crash',!!r.error&&r.count===0)}
{const mv=randomGame(40),r=parseRecord(exportRecord('iccs',{moves:mv,fen:'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR b - - 0 1'}));ok('black-to-move start keeps FEN',r.fen.includes(' b'))}
console.log(bad?bad+' FAILED':'all record tests passed');process.exit(bad?1:0);
