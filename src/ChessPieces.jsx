// Chess pieces and board shading drawn as SVG with gradients and soft shadows (a light 3-D look). Each piece is centred on (0,0), about 44 units tall.
const BASE='M-14 21 Q-14 14 -9 13 H9 Q14 14 14 21 Z';
const PATH={
  p:{body:'M-6 -4 Q-3 -1 -9 12 H9 Q3 -1 6 -4 Z',extra:<circle cx="0" cy="-11" r="7.5"/>,collar:'M-8 -4 H8 V-1 H-8 Z'},
  r:{body:'M-8 -11 L-10 13 H10 L8 -11 Z',extra:<path d="M-11 -20 H-6 V-15 H-2.5 V-20 H2.5 V-15 H6 V-20 H11 V-11 H-11 Z"/>,collar:'M-12 -11 H12 V-8 H-12 Z'},
  b:{body:'M-6 -3 Q-3 3 -10 13 H10 Q3 3 6 -3 Z',extra:<><ellipse cx="0" cy="-12" rx="6.5" ry="9.5"/><circle cx="0" cy="-23" r="2.8"/></>,collar:'M-8 -3 H8 V0 H-8 Z',slit:'M-3 -15 L3 -9'},
  n:{body:'M-11 13 Q-10 -3 -1 -9 L-6 -12 L-4 -16 L0 -14 L1 -20 L5 -14 Q15 -9 12 13 Z',extra:null,collar:null,eye:[3,-11]},
  q:{body:'M-5 -6 L-9 13 H9 L5 -6 Z',extra:<><ellipse cx="0" cy="-10" rx="6" ry="5.5"/>{[-10,-5,0,5,10].map(x=><circle key={x} cx={x} cy={x===0?-21:Math.abs(x)===5?-19:-16} r="2.4"/>)}</>,collar:'M-8 -6 H8 V-3 H-8 Z'},
  k:{body:'M-5 -6 L-9 13 H9 L5 -6 Z',extra:<><ellipse cx="0" cy="-10" rx="6.5" ry="5.5"/><path d="M-1.6 -26 H1.6 V-22 H5 V-19 H1.6 V-15 H-1.6 V-19 H-5 V-22 H-1.6 Z"/></>,collar:'M-8 -6 H8 V-3 H-8 Z'}};
export const ChessDefs=()=><defs>
  <radialGradient id="cp-w" cx=".32" cy=".28" r=".95"><stop offset="0" stopColor="#ffffff"/><stop offset=".55" stopColor="#e9e1d1"/><stop offset="1" stopColor="#a99d87"/></radialGradient>
  <radialGradient id="cp-b" cx=".32" cy=".28" r=".95"><stop offset="0" stopColor="#7a7a84"/><stop offset=".5" stopColor="#2c2c33"/><stop offset="1" stopColor="#0a0a0d"/></radialGradient>
  <linearGradient id="cp-gloss" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".55"/><stop offset=".45" stopColor="#fff" stopOpacity="0"/></linearGradient>
  <linearGradient id="cp-ls" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f8e6c2"/><stop offset="1" stopColor="#e3c895"/></linearGradient>
  <linearGradient id="cp-ds" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c99a66"/><stop offset="1" stopColor="#a07040"/></linearGradient>
  <linearGradient id="cp-st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".45"/><stop offset="1" stopColor="#000" stopOpacity="0"/></linearGradient>
  <linearGradient id="cp-sl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".4"/><stop offset="1" stopColor="#000" stopOpacity="0"/></linearGradient>
  <filter id="cp-blur" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>;
// light/dark square fills and the "recessed board" edge shading
export const SQ_LIGHT='url(#cp-ls)',SQ_DARK='url(#cp-ds)';
export const BoardShade=()=><g pointerEvents="none"><rect x="0" y="0" width="400" height="16" fill="url(#cp-st)"/><rect x="0" y="0" width="16" height="400" fill="url(#cp-sl)"/></g>;
export function Piece({type,color,lift=0}){const w=color==='w',P=PATH[type],fill=w?'url(#cp-w)':'url(#cp-b)',ink=w?'#5a5144':'#000',sw=1.15;
  return <g>
    <ellipse cx={3} cy={20.5} rx={lift?17:15} ry={lift?4.6:3.6} fill="#000" opacity={lift?.28:.4} filter="url(#cp-blur)"/>
    <g transform={`translate(0 ${-lift})`} stroke={ink} strokeWidth={sw} strokeLinejoin="round" fill={fill}>
      <path d={P.body}/>{P.collar&&<path d={P.collar}/>}{P.extra}
      <path d={BASE}/>
      <g fill="url(#cp-gloss)" stroke="none"><path d={P.body}/>{P.extra}<path d={BASE}/></g>
      {P.slit&&<path d={P.slit} fill="none" stroke={w?'#7a6f5c':'#999'} strokeWidth="1.2" strokeLinecap="round"/>}
      {P.eye&&<circle cx={P.eye[0]} cy={P.eye[1]} r="1.5" fill={w?'#222':'#ddd'} stroke="none"/>}
      <ellipse cx="0" cy="14" rx="12" ry="1.3" fill="none" stroke={w?'#fff':'#777'} strokeOpacity=".5" strokeWidth=".8"/></g></g>}
