import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import WebSocket from 'ws';

dotenv.config();

if (typeof globalThis.WebSocket === 'undefined') {
  globalThis.WebSocket = WebSocket;
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey && supabaseServiceRoleKey);

if (!isSupabaseConfigured) {
  console.warn('⚠️ Supabase environment variables are not fully configured.');
}

// Without configuration no request may leave the process: the data layer reads
// this as "Supabase unavailable" and uses the local user store instead.
const unconfiguredFetch = () => Promise.reject(new TypeError('fetch failed: Supabase is not configured'));

const clientOptions = (headers = {}) => ({
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    headers: { 'x-test': 'true', ...headers },
    ...(isSupabaseConfigured ? {} : { fetch: unconfiguredFetch }),
  },
});

export const supabase = createClient(supabaseUrl || 'https://example.supabase.co', supabaseAnonKey || 'placeholder-key', clientOptions());

export const supabaseAdmin = createClient(supabaseUrl || 'https://example.supabase.co', supabaseServiceRoleKey || 'placeholder-key', clientOptions());
