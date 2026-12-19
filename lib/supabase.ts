import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const globalForSupabase = globalThis as unknown as { __saroSupabase?: SupabaseClient | null };

/**
 * Optional persistent storage for serverless hosts. Set SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY) to keep chats between deploys.
 * Without these variables Saro keeps using the local SQLite file.
 */
export function supabaseAdmin(): SupabaseClient | null {
  if (globalForSupabase.__saroSupabase !== undefined) return globalForSupabase.__saroSupabase;

  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  globalForSupabase.__saroSupabase =
    url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

  return globalForSupabase.__saroSupabase;
}
