// Search-engine basics: description tag, robots.txt, sitemap.xml. node src/test.seo.js
import {readFileSync,existsSync} from 'node:fs';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const read=p=>{const u=new URL('../'+p,import.meta.url);return existsSync(u)?readFileSync(u,'utf8'):''};
const SITE='https://xiangqi-app-plum.vercel.app';
const desc=(read('index.html').match(/<meta name="description" content="([^"]*)"/)||[])[1]||'';
ok('index.html has a description of 50-160 characters',desc.length>=50&&desc.length<=160,desc.length+' characters');
const robots=read('public/robots.txt');
ok('robots.txt lets crawlers in',/^User-agent: \*$/m.test(robots)&&!/^Disallow: \/\s*$/m.test(robots));
ok('robots.txt points to the sitemap',robots.includes(`Sitemap: ${SITE}/sitemap.xml`));
const sitemap=read('public/sitemap.xml'),urls=[...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m=>m[1]);
ok('sitemap.xml is a urlset that lists the home page',sitemap.includes('<urlset')&&urls.includes(SITE+'/'));
// Games use hash routes, which search engines ignore, so only real paths (the home page and vercel.json rewrites) belong here.
const paths=['/',...JSON.parse(read('vercel.json')).rewrites.map(r=>r.source)];
ok('sitemap.xml lists exactly the real pages',urls.slice().sort().join()===paths.map(p=>SITE+p).sort().join(),urls.join(' '));
// Without this the offline service worker answers /robots.txt and /sitemap.xml with the app itself.
const deny=(read('vite.config.js').match(/navigateFallbackDenylist:\[(.*?)\],/)||[])[1]||'';
ok('service worker leaves robots.txt and sitemap.xml alone',deny.includes('robots\\.txt')&&deny.includes('sitemap\\.xml'),deny);
if(bad){console.log(bad+' failed');process.exit(1)}
