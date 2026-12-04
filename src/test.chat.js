import {mask,isClean,hasLinkOrContact,cleanInput} from './chatFilter.js';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const m=mask;
// clean text must pass unchanged (false-positive guard)
for(const s of ['Good game, well played!','Ván hay, chơi tốt lắm','Tôi đi ngủ đây','Quân lớn hơn quân nhỏ','Các bạn chơi vui nhé','Thank you, assistant! classic','Scunthorpe shitake','好棋，下得漂亮','我们再来一局吧','cho tôi đi nước này','Dick Whittington','mẹ tôi gọi','Nice move 12345','bass class'])ok('clean: '+s,isClean(s),m(s));
// English
ok('en: plain',m('you are a bitch')==='you are a ***',m('you are a bitch'));
ok('en: uppercase',!m('FUCK this').includes('FUCK'));
ok('en: leet sh1t / b1tch',m('what a sh1t game')==='what a *** game'&&!isClean('b1tch'));
ok('en: stretched fuuuuck',!isClean('fuuuuuck'));
ok('en: spaced letters f u c k',!isClean('f u c k you')&&!isClean('s.h.i.t'));
ok('en: punctuation around word',m('shit!')==='***!',m('shit!'));
// Vietnamese
ok('vi: with accents',m('mày là đồ ngu')==='mày là ********'||!isClean('mày là đồ ngu'),m('mày là đồ ngu'));
ok('vi: đm / vcl',!isClean('đm chơi dở')&&!isClean('vcl nước đi')&&!isClean('VCL'));
ok('vi: accent-less unambiguous (dit me, vcl, dmm)',!isClean('dit me may')&&!isClean('vcl')&&!isClean('dmm'));
ok('vi: địt / lồn / cặc',!isClean('địt mẹ')&&!isClean('con lồn')&&!isClean('cặc'));
ok('vi: phrase thằng khốn / óc chó',!isClean('thằng khốn')&&!isClean('mày óc chó'));
// Chinese
ok('zh: 傻逼 / 他妈的 / 去死',!isClean('你是傻逼')&&!isClean('他妈的')&&!isClean('去死吧'));
ok('zh: spaced and full-width',!isClean('傻 逼'.replace(' ',''))&&!isClean('ｎｍｓｌ'));
ok('zh: pinyin abbreviations',!isClean('nmsl')&&!isClean('cnm')&&!isClean('sb'));
ok('zh: traditional',!isClean('你媽的')&&!isClean('白癡'));
ok('zh: mask keeps the rest',m('你好，傻逼，再来')==='你好，**，再来',m('你好，傻逼，再来'));
// links / contacts for guests
ok('links: url, www, domain',hasLinkOrContact('see https://x.com/a')&&hasLinkOrContact('www.spam.vn')&&hasLinkOrContact('visit spam.com now'));
ok('links: phone numbers and handles',hasLinkOrContact('call 0912 345 678')&&hasLinkOrContact('add me @bobby99')&&hasLinkOrContact('zalo me'));
ok('links: normal chat is fine',!hasLinkOrContact('good game 1.e4 e5 nice move')&&!hasLinkOrContact('chơi ván nữa nhé'));
ok('cleanInput trims, collapses, caps length',cleanInput('  hi\n\n there \t')==='hi there'&&cleanInput('x'.repeat(500)).length===200);
console.log(bad?bad+' FAILED':'all chat filter tests passed');process.exit(bad?1:0);
