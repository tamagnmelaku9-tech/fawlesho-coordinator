import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | null | undefined;

/**
 * Browser-safe Supabase client using ONLY public anon credentials (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).
 * Never reads or bundles SUPABASE_SERVICE_ROLE_KEY.
 */
export function getBrowserSupabaseClient(): SupabaseClient | null {
  if (browserClient !== undefined) return browserClient;
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    browserClient = null;
    return null;
  }
  browserClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return browserClient;
}
