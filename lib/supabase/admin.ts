import { createClient } from "@supabase/supabase-js";

// Server-only client with service_role key — bypasses RLS. Use for webhook
// handlers that write on behalf of a user without an active session.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}
