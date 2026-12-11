import { createClient } from '@supabase/supabase-js';
import env from './env.js';

const serverAuthOptions = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false,
  // Email links (invite / recovery) return tokens in the URL fragment, which
  // the frontend posts back to this API. PKCE would need browser storage.
  flowType: 'implicit',
};

// Service-role client: bypasses RLS. Server-side only, never sign in with it.
export const supabaseAdmin = createClient(env.supabase.url, env.supabase.serviceRoleKey, {
  auth: serverAuthOptions,
});

// A fresh anon client per auth call (sign in, refresh, reset email), so no
// session is ever shared between requests.
export const createAuthClient = () =>
  createClient(env.supabase.url, env.supabase.anonKey, { auth: serverAuthOptions });

// A client that acts as the signed-in user, so RLS policies apply.
export const createUserClient = (accessToken) =>
  createClient(env.supabase.url, env.supabase.anonKey, {
    auth: serverAuthOptions,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
