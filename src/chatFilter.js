// Word filter for chat text: Vietnamese, English and Chinese. Pure functions (no DOM) so it can be unit-tested with node.
// Honest limits: no filter catches everything. It runs in the browser (reject before sending, and mask again when showing),
// so a modified client could skip it; the owner's mute / kick / delete controls remain the real protection.
// Word lists are plain data below: add words here, no other code changes needed.
const EN=['fuck','fucker','fucking','shit','bitch','asshole','bastard','cunt','slut','whore','nigger','nigga','faggot','retard','motherfucker','wtf','stfu','kys','fuk','fck'];
// Vietnamese entries keep their accents (stripping accents would turn common words like "lớn" or "các" into false hits).
const VI=['đm','đmm','đcm','đkm','vcl','vkl','clm','địt','đụ','lồn','cặc','buồi','đĩ','đồ ngu','thằng ngu','con chó','óc chó','mẹ mày','đồ chó','súc vật','chó chết','khốn nạn','con đĩ','thằng khốn','đồ khốn','ngu như','bố mày'];
// Only unambiguous words are also matched without accents / with spacing tricks.
const VI_PLAIN=['dmm','dcm','dkm','vcl','vkl','clm','ditme','dit me','dume','du ma','dit con me','thang khon','khon nan','con di'];
const ZH=['傻逼','傻屄','傻比','煞笔','操你','草泥马','妈的','他妈的','去死','狗东西','贱人','婊子','王八蛋','混蛋','滚蛋','白痴','废物','你妈','尼玛','脑残','死全家','肏','幹你','幹您娘','媽的','他媽的','賤人','白癡','廢物','你媽','腦殘'];
const ZH_TOKENS=['sb','cnm','nmsl','wdnmd','tmd','nmb','mdzz'];
const LEET={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s','!':'i'};
const flat=s=>s.normalize('NFKC').toLowerCase();
const strip=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d');
const squash=w=>w.replace(/(.)\1{2,}/g,'$1$1').replace(/(.)\1+/g,'$1');         // fuuuck -> fuck ; also collapses double letters (compare both ways)
const leet=w=>w.replace(/[013457@$!]/g,c=>LEET[c]);
const enSet=new Set(EN.flatMap(w=>[w,squash(w)])),viSet=new Set(VI.filter(w=>!w.includes(' '))),viPlain=new Set(VI_PLAIN),zhTok=new Set(ZH_TOKENS);
const ZH_RE=new RegExp(ZH.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
const VI_PHRASES=[...VI.filter(w=>w.includes(' ')),...VI_PLAIN.filter(w=>w.includes(' '))];
function badWord(w){
  const f=flat(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');if(!f)return false;
  if(viSet.has(f)||viPlain.has(strip(f))||zhTok.has(f))return true;
  const e=leet(strip(f));return enSet.has(e)||enSet.has(squash(e))}
// Replace bad words with ***. Returns the cleaned text.
export function mask(text){
  let out=String(text==null?'':text);
  out=out.replace(ZH_RE,m=>'*'.repeat(m.length));
  const low=()=>out.toLowerCase();
  for(const ph of VI_PHRASES){const needle=ph;let i,guard=0;while((i=low().indexOf(needle))>=0&&guard++<20)out=out.slice(0,i)+'*'.repeat(needle.length)+out.slice(i+needle.length);
    const plain=strip(out.toLowerCase());if(plain.length===out.length){let j,g=0;while((j=plain.indexOf(strip(needle)))>=0&&g++<20&&!/\*/.test(out.slice(j,j+needle.length)))out=out.slice(0,j)+'*'.repeat(needle.length)+out.slice(j+needle.length)}}
  const parts=out.split(/(\s+)/);
  // join runs of 3+ single letters ("f u c k") into one word before checking
  for(let i=0;i<parts.length;i++){if(/\s/.test(parts[i])||parts[i].length!==1||!/[\p{L}\p{N}@$!]/u.test(parts[i]))continue;
    let j=i,joined='';while(j<parts.length&&(/^\s$/.test(parts[j])||(parts[j].length===1&&/[\p{L}\p{N}@$!]/u.test(parts[j])))){if(!/\s/.test(parts[j]))joined+=parts[j];j+=1}
    if(joined.length>=3&&badWord(joined)){for(let k=i;k<j;k++)if(!/\s/.test(parts[k]))parts[k]='*';i=j}}
  const fixTok=p=>{if(/\s/.test(p)||p.includes('*'))return p;
    const m=p.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/su);const core=m[2];if(!core)return p;
    const inner=/[^\p{L}\p{N}]/u.test(core)?core.replace(/[^\p{L}\p{N}]/gu,''):'';
    return badWord(core)||(inner.length>=3&&badWord(inner))?m[1]+'***'+m[3]:p};
  return parts.map(fixTok).join('')}
export const isClean=text=>mask(text)===String(text==null?'':text);
// Guests may not post links or contact details.
export const hasLinkOrContact=text=>/(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|io|vn|cn|me|gg|ly|co|tv|xyz)\b|\d[\d\s.-]{7,}\d|@[a-z0-9_]{3,}|\b(zalo|telegram|wechat|whatsapp|facebook|fb|line)\b)/i.test(String(text||'').normalize('NFKC'));
export const cleanInput=text=>String(text||'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,200);
