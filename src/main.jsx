import {createRoot} from 'react-dom/client';import Hub from './Hub.jsx';import LangSwitch from './LangSwitch.jsx';import {AccountModal} from './account/AccountUI.jsx';import {auth} from './account/store.js';import './styles.css';
import {registerSW} from 'virtual:pwa-register';
// If something breaks on a phone, show the error on screen instead of failing silently (tap the red bar to hide it).
const showErr=m=>{try{let d=document.getElementById('errbar');if(!d){d=document.createElement('div');d.id='errbar';d.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#a33;color:#fff;font:12px/1.4 system-ui;padding:8px 12px;white-space:pre-wrap;max-height:30vh;overflow:auto';d.onclick=()=>d.remove();document.body.appendChild(d)}d.textContent='Error (tap to hide): '+m}catch(e){}};
addEventListener('error',e=>showErr(e.message+(e.filename?' @'+String(e.filename).split('/').pop()+':'+e.lineno:'')));
addEventListener('unhandledrejection',e=>showErr(String(e.reason&&e.reason.message||e.reason)));
createRoot(document.getElementById('root')).render(<><LangSwitch/><AccountModal/><Hub/></>);auth.init();
registerSW({immediate:true});   // offline support: caches the app, the engines and the recognition data
