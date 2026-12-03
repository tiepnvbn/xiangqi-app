import {supabaseTransport} from './supabaseTransport.js';
import {mockTransport} from './mockTransport.js';
// ?mock=1 in the address (or localStorage online_mock=1) switches to the in-browser fake server for development and tests.
const useMock=(()=>{try{if(/[?&]mock=1/.test(location.search))localStorage.setItem('online_mock','1');if(/[?&]mock=0/.test(location.search))localStorage.removeItem('online_mock');return localStorage.getItem('online_mock')==='1'}catch(e){return false}})();
export const transport=useMock?mockTransport:supabaseTransport;
export const isMock=useMock;
