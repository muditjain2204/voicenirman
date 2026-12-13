import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireAuthenticatedBusiness() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Supabase is not configured. Fill .env.local first." },
        { status: 503 }
      ),
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const { data: business, error: bizError } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (bizError || !business) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Workspace profile not found. Re-run SQL migrations or re-authenticate." },
        { status: 404 }
      ),
    };
  }

  return {
    ok: true as const,
    supabase,
    userId: user.id,
    businessId: business.id as string,
  };
}
