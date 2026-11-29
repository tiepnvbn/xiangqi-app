// Runs an engine search in a Web Worker. If the worker cannot start or crashes (old browser, blocked, load error) the same search is run on the
// main thread instead, so the game can never get stuck waiting for an answer that will not come.
export function makeHost(workerFactory,loadTask){
  let w=null,broken=false;
  const fall=(data,cb)=>setTimeout(async()=>{try{const task=await loadTask();cb({id:data.id,...task(data),fallback:true})}catch(e){cb({id:data.id,move:null,error:String(e&&e.message||e)})}},30);
  return{
    run(data,cb){
      if(!broken){try{w??=workerFactory();w.onmessage=e=>cb(e.data);w.onerror=()=>{broken=true;try{w.terminate()}catch(e){}w=null;fall(data,cb)};w.postMessage(data);return}catch(e){broken=true;w=null}}
      fall(data,cb)},
    terminate(){if(w)w.terminate();w=null}}}
