// Supabase project used for online rooms. The URL and the publishable (anon) key are PUBLIC by design (they ship in every web app);
// what protects the data is the SQL in supabase/schema.sql. Override with VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY if you move projects.
export const SUPABASE_URL=import.meta.env.VITE_SUPABASE_URL||'https://iixqysnowkldreypqqjz.supabase.co';
export const SUPABASE_KEY=import.meta.env.VITE_SUPABASE_ANON_KEY||'sb_publishable_Ee3yvdl2WDRhYmRZ9GtM3w_zKa8KMlt';
