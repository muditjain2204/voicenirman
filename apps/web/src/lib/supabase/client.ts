import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseConfig } from "@nirman/shared";

export function createSupabaseBrowserClient() {
  const cfg = getPublicSupabaseConfig();
  if (!cfg) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
    );
  }
  return createBrowserClient(cfg.url, cfg.anonKey);
}
