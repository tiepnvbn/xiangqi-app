// Runs the engine off the main thread (see engineHost.js for the fallback when workers are unavailable).
import {runTask} from './engineTask.js';
onmessage=({data})=>postMessage({id:data.id,...runTask(data)});
