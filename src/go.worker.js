import {thinkGo} from './goAI.js';
onmessage=({data})=>{const r=thinkGo(data);postMessage({id:data.id,move:r&&r.move,info:r&&r.info})};
