// Share a game or position as a link: #/s/<game>.<compressed data>. Everything is inside the link (no server).
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u};
async function pipe(u8,Stream){const s=new Blob([u8]).stream().pipeThrough(new Stream('deflate-raw'));return new Uint8Array(await new Response(s).arrayBuffer())}
export const GAMES_OK=['xiangqi','jieqi','chess','caro','go'];
export async function encodeShare(game,data){
  const raw=new TextEncoder().encode(JSON.stringify(data));let tag='r',body=raw;
  if(typeof CompressionStream!=='undefined'){try{body=await pipe(raw,CompressionStream);tag='z'}catch(e){}}
  return game+'.'+tag+b64(body)}
export async function decodeShare(code){
  const m=/^([a-z]+)\.([rz])([A-Za-z0-9_-]+)$/.exec(code||'');if(!m||!GAMES_OK.includes(m[1]))return null;
  try{let u=unb64(m[3]);if(m[2]==='z')u=await pipe(u,DecompressionStream);const data=JSON.parse(new TextDecoder().decode(u));return data&&typeof data==='object'?{game:m[1],data}:null}catch(e){return null}}
export const shareUrl=code=>location.origin+'/#/s/'+code;
