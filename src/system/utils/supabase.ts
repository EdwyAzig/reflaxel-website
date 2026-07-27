import { createClient } from '@supabase/supabase-js';

let envUrl = import.meta.env.VITE_SUPABASE_URL || '';
if (envUrl.startsWith('postgresql://')) {
  try {
    const parsed = new URL(envUrl);
    // host is like db.xyz.supabase.co
    // we want https://xyz.supabase.co
    let host = parsed.hostname;
    if (host.startsWith('db.')) host = host.substring(3);
    envUrl = `https://${host}`;
  } catch (e) {
    // fallback
  }
}
const supabaseUrl = envUrl;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseKey);
