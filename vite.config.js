import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';import {VitePWA} from 'vite-plugin-pwa';
const h={'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'credentialless'};
export default defineConfig({
  define:{__BUILD__:JSON.stringify(new Date().toISOString().slice(0,16).replace('T',' ')+' UTC')},
  plugins:[react(),VitePWA({
    registerType:'autoUpdate',
    manifest:{name:'Board Games: Cờ tướng, Cờ úp, Cờ caro, Cờ vua',short_name:'Board Games',description:'Xiangqi, hidden-piece xiangqi (cờ úp) caro/gomoku and chess against an engine or a friend. Works offline.',
      start_url:'/',scope:'/',display:'standalone',background_color:'#1d1a16',theme_color:'#1d1a16',
      icons:[{src:'pwa-192.png',sizes:'192x192',type:'image/png'},{src:'pwa-512.png',sizes:'512x512',type:'image/png'},{src:'pwa-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},
    workbox:{globPatterns:['**/*.{js,css,html,png,svg,webmanifest,wasm}'],maximumFileSizeToCacheInBytes:6*1024*1024,navigateFallback:'/index.html',navigateFallbackDenylist:[/^\/api\//,/^\/robots\.txt$/,/^\/sitemap\.xml$/],cleanupOutdatedCaches:true}
  })],
  worker:{format:'es'},server:{headers:h},preview:{headers:h}});
