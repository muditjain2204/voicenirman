export interface PublicSupabaseConfig {
  url: string;
  anonKey: string;
}

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  const lower = val.trim().toLowerCase();
  return (
    !lower ||
    lower.includes("your-project-ref") ||
    lower.includes("your_supabase") ||
    lower.includes("replace_with")
  );
}

export function getPublicSupabaseConfig(): PublicSupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (isPlaceholder(url) || isPlaceholder(anonKey)) {
    return null;
  }

  return { url: url!, anonKey: anonKey! };
}

export function isSupabaseConfigured(): boolean {
  return getPublicSupabaseConfig() !== null;
}

export function isLiveTelephonyEnabled(): boolean {
  return process.env.ENABLE_LIVE_TELEPHONY === "true";
}
