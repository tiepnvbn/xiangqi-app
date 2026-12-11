// One Supabase client for the whole app (rooms, realtime and sign-in share it, so the signed-in user's token is used everywhere).
import {SUPABASE_URL,SUPABASE_KEY} from './config.js';
let cl=null;
export async function client(){if(!cl){const {createClient}=await import('@supabase/supabase-js');
  cl=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},realtime:{params:{eventsPerSecond:10}}})}return cl}
