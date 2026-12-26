import 'server-only';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');

// Without a limit, a database that does not answer would keep every visitor waiting. Images may take longer.
const withTimeout = (input, init = {}) => {
  const limit = AbortSignal.timeout(String(input?.url || input).includes('/storage/') ? 25000 : 8000);
  return fetch(input, { ...init, signal: init.signal ? AbortSignal.any([init.signal, limit]) : limit });
};

// The only database connection in the app. It has full access, so every route must check
// who is asking before using it. Browser code must never import anything from server/.
export const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: withTimeout } });
