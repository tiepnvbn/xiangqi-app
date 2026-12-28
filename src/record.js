// Game records (kỳ phổ) for Xiangqi: read and write the common formats.
//  Read (auto-detected, mixed text is fine): Chinese notation (炮二平五), Vietnamese (Pháo 2 bình 5 / P2.5), WXF (C2=5, H8+7),
//  coordinates / ICCS / UCI (h2e2, "position fen … moves …"), DhtmlXQ (dpxq.com), PGN-style headers, [FEN] and bare FEN lines.
//  Write: Chinese, Vietnamese, WXF, ICCS/UCI.
import {START,parse,legal,apply,toFen,red} from './xq.js';
const rowOf=i=>(i/9)|0,colOf=i=>i%9,SQ=i=>'abcdefghi'[colOf(i)]+(9-rowOf(i));
const FILE_OF=(c,isRed)=>isRed?9-c:c+1;

// ---------- describe a move the way notations do: type, file (from the mover's right), action + / - / =, argument
function desc(b,m){const p=b[m[0]],r=red(p),T=p.toUpperCase(),fr=rowOf(m[0]),tr=rowOf(m[1]),dr=r?fr-tr:tr-fr,act=dr>0?'+':dr<0?'-':'=';
  const arg='NBA'.includes(T)||act==='='?FILE_OF(colOf(m[1]),r):Math.abs(dr);return{T,r,file:FILE_OF(colOf(m[0]),r),act,arg}}
// pieces of the same kind on the same file as the piece at index i, ordered from the front (most advanced) to the back
function stack(b,i){const p=b[i],r=red(p),c=colOf(i),out=[];for(let k=0;k<90;k++)if(b[k]===p&&colOf(k)===c)out.push(k);
  out.sort((x,y)=>r?rowOf(x)-rowOf(y):rowOf(y)-rowOf(x));return out}
// label for the piece when it shares its file with its own kind: 'f' front, 'm' middle, 'b' back (null = not shared / cannot be named)
function label(b,i){const s=stack(b,i);if(s.length<2)return null;if(s.length>3)return'?';const k=s.indexOf(i);return s.length===2?(k===0?'f':'b'):'fmb'[k]}
// two pairs of the same kind on different files (e.g. doubled pawns on two files) cannot be told apart by front/back alone
function pairClash(b,i){const p=b[i];const files=new Set();for(let k=0;k<90;k++)if(b[k]===p&&stack(b,k).length>1)files.add(colOf(k));return files.size>1}

// ---------- vocabularies
const CN_RED={K:'帥',A:'仕',B:'相',N:'馬',R:'車',C:'炮',P:'兵'},CN_BLK={K:'將',A:'士',B:'象',N:'馬',R:'車',C:'砲',P:'卒'};
const CN_NUM='一二三四五六七八九',CN_ACT={'+':'進','-':'退','=':'平'},CN_PRE={f:'前',m:'中',b:'後'};
const VI_NAME={K:'Tướng',A:'Sĩ',B:'Tượng',N:'Mã',R:'Xe',C:'Pháo',P:'Tốt'},VI_ACT={'+':'tiến','-':'thoái','=':'bình'},VI_PRE={f:'Trước',m:'Giữa',b:'Sau'};
const WXF_LET={K:'K',A:'A',B:'E',N:'H',R:'R',C:'C',P:'P'};

export function moveName(style,b,m){            // null when the notation cannot name this move (rare: 4+ equal pieces on one file)
  const d=desc(b,m),lb=label(b,m[0]);if(lb==='?'||(lb&&d.T==='P'&&pairClash(b,m[0])))return null;
  const num=n=>style==='cn'&&d.r?CN_NUM[n-1]:String(n);
  if(style==='cn'){const pc=(d.r?CN_RED:CN_BLK)[d.T];return lb?CN_PRE[lb]+pc+CN_ACT[d.act]+num(d.arg):pc+num(d.file)+CN_ACT[d.act]+num(d.arg)}
  if(style==='vi'){return(lb?VI_PRE[lb]+' '+VI_NAME[d.T]:VI_NAME[d.T]+' '+d.file)+' '+VI_ACT[d.act]+' '+d.arg}
  if(style==='wxf'){const l=WXF_LET[d.T];return lb?(lb==='f'?'+':lb==='b'?'-':'=')+l+d.act+d.arg:l+d.file+d.act+d.arg}
  return SQ(m[0])+SQ(m[1])}                        // 'iccs'
const mover=(i,fen)=>0;

// ---------- export
export const FORMATS={vi:'Tiếng Việt (Pháo 2 bình 5)',cn:'中文 (炮二平五)',wxf:'WXF (C2=5)',iccs:'ICCS / UCI (h2e2)'};
export function exportRecord(style,{fen=START,moves,result='*',meta={}}){
  const p=parse(fen)||parse(START);let b=p.b,turn=p.turn;const names=[];
  for(const m of moves){const n=style==='iccs'?SQ(m[0])+SQ(m[1]):moveName(style,b,m)||(SQ(m[0])+SQ(m[1]));names.push(n);b=apply(b,m);turn=turn==='w'?'b':'w'}
  const std=fen.trim().split(/\s+/)[0]===START.split(' ')[0]&&p.turn==='w',head=[];
  const H=(k,v)=>head.push(`[${k} "${String(v).replace(/"/g,"'")}"]`);
  H('Game','Chinese Chess');H('Event',meta.event||'Board Games web app');if(meta.date)H('Date',meta.date);H('Red',meta.red||'Red');H('Black',meta.black||'Black');H('Result',result);
  H('Format',{vi:'Vietnamese',cn:'Chinese',wxf:'WXF',iccs:'ICCS'}[style]);if(!std)H('FEN',toFen(p.b,p.turn)+' - - 0 1');
  if(style==='iccs'&&!std)return head.join('\n')+'\n\nposition fen '+toFen(p.b,p.turn)+' - - 0 1 moves '+names.join(' ')+'\n';
  const lines=[];let no=1,k=0;if(p.turn==='b'){lines.push(`1... ${names[0]||''}`.trim());k=1;no=2}
  for(;k<names.length;k+=2){lines.push(`${no}. ${names[k]}${names[k+1]?'  '+names[k+1]:''}`);no++}
  return head.join('\n')+'\n\n'+lines.join('\n')+'\n'+result+'\n'}

// ---------- import
const strip=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const NUMCH={'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
const dig=c=>{if(NUMCH[c])return NUMCH[c];if(/[1-9]/.test(c))return +c;const f=c.charCodeAt(0)-0xFF10;return f>=1&&f<=9?f:0};
const CNPIECE={'帥':'K','帅':'K','將':'K','将':'K','仕':'A','士':'A','相':'B','象':'B','傌':'N','馬':'N','马':'N','俥':'R','車':'R','车':'R','炮':'C','砲':'C','包':'C','兵':'P','卒':'P'};
const CNACT={'進':'+','进':'+','退':'-','平':'='},CNPRE={'前':'f','中':'m','后':'b','後':'b'};
const NUMC='[一二三四五六七八九1-9１-９]';
// every token kind, tried together while scanning the text left to right
const RX=[
  ['cn',new RegExp(`([前中后後])?([帥帅將将仕士相象傌馬马俥車车炮砲包兵卒])(${NUMC})?([進进退平])(${NUMC})`,'y')],
  ['coord',/(?:[KABNRCPkabnrcp])?([a-i])([0-9])\s*[-x×:]?\s*([a-i])([0-9])(?![a-z0-9])/iy],
  ['vi',/(truoc|giua|sau)?\s*(tuong|soai|si|voi|ma|xe|phao|tot|chot|binh)\s*(truoc|giua|sau)?\s*([1-9])?\s*(tien|thoai|lui|binh|tan)\s*([1-9])/y],
  ['sym',/([+\-=])?(tg|tt|[kaebhnrcpmxst])([+\-=]|[1-9])?\s*([+\-=.])\s*([1-9])(?![a-z0-9])/iy]];
const VIPIECE={tuong:'KB',soai:'K',si:'A',voi:'B',ma:'N',xe:'R',phao:'C',tot:'P',chot:'P',binh:'P'},VIACT={tien:'+',tan:'+',thoai:'-',lui:'-',binh:'='},VIPRE={truoc:'f',giua:'m',sau:'b'};

function tokenise(text,conv){
  const toks=[];let s=text;
  // vi / sym tokens use the accent-free lower-case copy; cn / coord use the original: scan both and keep the earliest by position
  const plain=strip(s),len=Math.min(s.length,plain.length)===s.length&&plain.length===s.length?s.length:null;
  const src=plain.length===s.length?plain:s;        // diacritic stripping keeps the length for NFC text; otherwise fall back
  for(let i=0;i<s.length;){
    let hit=null;
    for(const [kind,rx] of RX){rx.lastIndex=i;const m=rx.exec(kind==='cn'?s:src);if(m){hit={kind,m};break}}
    if(!hit){i++;continue}
    const {kind,m}=hit;i+=m[0].length||1;
    if(kind==='cn')toks.push({T:CNPIECE[m[2]],pre:CNPRE[m[1]]||null,file:m[3]?dig(m[3]):null,act:CNACT[m[4]],arg:dig(m[5]),raw:m[0]});
    else if(kind==='coord'){const f=m[1].toLowerCase().charCodeAt(0)-97,r=9-(+m[2]),t=m[3].toLowerCase().charCodeAt(0)-97,r2=9-(+m[4]);toks.push({iccs:[r*9+f,r2*9+t],raw:m[0]})}
    else if(kind==='vi')toks.push({T:VIPIECE[m[2]],pre:VIPRE[m[1]||m[3]]||null,file:m[4]?+m[4]:null,act:VIACT[m[5]],arg:+m[6],raw:m[0]});
    else{const L=m[2].toLowerCase();let T={k:'K',a:'A',e:'B',b:conv==='vn'?'BP':'B',h:'N',n:'N',r:'R',c:conv==='vn'?'CP':'C',p:conv==='vn'?'C':'P',m:'N',x:'R',s:'A',t:'BP',tg:'K',tt:'P'}[L];
      if(!T)continue;let pre=null,file=null;const mid=m[3];
      if(m[1]&&'+-='.includes(m[1])&&!mid)pre=m[1]==='+'?'f':m[1]==='-'?'b':'m';
      else if(mid&&/[+\-=]/.test(mid))pre=mid==='+'?'f':mid==='-'?'b':'m';else if(mid)file=+mid;
      const a=m[4]==='.'?'=':m[4];toks.push({T,pre,file,act:a,arg:+m[5],raw:m[0]})}}
  return toks}

// pick the legal move that a parsed token describes (null = none, 'ambiguous' = several)
function resolve(b,turn,tok){
  const L=legal(b,turn);
  if(tok.iccs){return L.find(m=>m[0]===tok.iccs[0]&&m[1]===tok.iccs[1])||null}
  const ok=[];
  for(const m of L){const d=desc(b,m);if(!tok.T.includes(d.T)||d.act!==tok.act||d.arg!==tok.arg)continue;
    if(tok.pre){const lb=label(b,m[0]);if(lb!==tok.pre&&!(lb===null))continue;if(lb===null)continue;if(tok.file!==null&&d.file!==tok.file)continue}
    else if(tok.file!==null){if(d.file!==tok.file)continue}
    ok.push(m)}
  if(ok.length===1)return ok[0];return ok.length?'ambiguous':null}

// DhtmlXQ: [DhtmlXQ_binit]… [DhtmlXQ_movelist]…  (x = column 0-8, y = row 0-9 from the top, 4 digits per move)
function dhtml(text){const mv=/\[DhtmlXQ_movelist\]\s*([0-9]+)/i.exec(text);if(!mv)return null;const bi=/\[DhtmlXQ_binit\]\s*([0-9]{64})/i.exec(text);
  const ORDER='RNBAKABNRCCPPPPP';let b=parse(START).b,fen=START;
  if(bi){b=Array(90).fill('');const s=bi[1];for(let k=0;k<32;k++){const x=+s[k*2],y=+s[k*2+1];if(s[k*2]==='9'&&s[k*2+1]==='9')continue;const ch=ORDER[k%16];b[y*9+x]=k<16?ch:ch.toLowerCase()}fen=toFen(b,'w')}
  const d=mv[1],moves=[];let cur=b,turn='w';
  for(let i=0;i+3<d.length;i+=4){const f=+d[i+1]*9+ +d[i],t=+d[i+3]*9+ +d[i+2],L=legal(cur,turn);if(!L.some(m=>m[0]===f&&m[1]===t))return{error:`move ${moves.length+1}`,fen,moves};
    moves.push([f,t]);cur=apply(cur,[f,t]);turn=turn==='w'?'b':'w'}
  return{fen,moves,meta:{}}}

function findFen(text){let m=/\[FEN\s+"([^"]+)"\]/i.exec(text)||/position\s+fen\s+((?:\S+\s+){1,5}?)moves/i.exec(text)||/position\s+fen\s+(\S+(?:\s+\S+){0,5})\s*$/im.exec(text);
  if(!m)m=/((?:[rnbakcpRNBAKCP1-9]+\/){9}[rnbakcpRNBAKCP1-9]+(?:\s+[wbr])?)/.exec(text);
  if(!m)return null;const f=m[1].trim().replace(/\s+r(\s|$)/,' w$1');return parse(f)?f:null}

// parseRecord(text) -> {fen, moves:[[from,to]...], meta, error?, count}; on a problem it returns the moves read so far plus error = 'move N: "text"'
export function parseRecord(text){
  text=String(text||'').normalize('NFC');
  if(/\[DhtmlXQ/i.test(text)){const r=dhtml(text);if(r)return{...r,count:r.moves.length,meta:headerMeta(text)}}
  const meta=headerMeta(text);let fen=findFen(text)||START;
  let body=text.replace(/\{[^}]*\}/g,' ').replace(/\[[^\]]*\]/g,' ').replace(/(^|\n)\s*[;%#][^\n]*/g,' ').replace(/position\s+fen\s+(?:\S+\s+){1,5}?moves/ig,' ')
    .replace(/((?:[rnbakcpRNBAKCP1-9]+\/){9}[rnbakcpRNBAKCP1-9]+(?:\s+[wbr])?(?:\s+[-\d]+){0,4})/g,' ')
    .replace(/(^|\s)\d+\s*(\.{1,3}|\)|、|．)\s*/g,'$1 ').replace(/(^|\s)(1-0|0-1|1\/2-1\/2|\*|红胜|黑胜|和棋)(?=\s|$)/g,' ');
  const conv=/(^|[^a-z])[mxs][1-9]\s*[+\-=.]\s*[1-9]/i.test(body)?'vn':'wxf';
  const toks=tokenise(body,conv),p=parse(fen)||parse(START);let b=p.b,turn=p.turn;const moves=[];
  for(const t of toks){const m=resolve(b,turn,t);
    if(!m||m==='ambiguous')return{fen,moves,meta,count:moves.length,error:`move ${moves.length+1}: "${t.raw.trim()}"${m==='ambiguous'?' (ambiguous)':''}`};
    moves.push(m);b=apply(b,m);turn=turn==='w'?'b':'w'}
  return moves.length?{fen,moves,meta,count:moves.length}:{fen,moves,meta,count:0,error:'no moves found'}}
function headerMeta(t){const g=k=>{const m=new RegExp(`\\[${k}\\s+"([^"]*)"\\]`,'i').exec(t);return m?m[1]:''};return{event:g('Event'),red:g('Red')||g('RedPlayer'),black:g('Black')||g('BlackPlayer'),result:g('Result'),date:g('Date')}}
