import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getPublicSupabaseConfig } from "@nirman/shared";

export async function createSupabaseServerClient() {
  const cfg = getPublicSupabaseConfig();
  if (!cfg) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called inside a Server Component where setting cookies is a no-op
        }
      },
    },
  });
}
