import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// Browser client for client-side operations
export function createBrowserSupabaseClient() {
  return createBrowserClient(supabaseUrl, supabasePublishableKey);
}

