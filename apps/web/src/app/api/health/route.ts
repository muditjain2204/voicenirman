import { NextResponse } from "next/server";
import { isLiveTelephonyEnabled, isSupabaseConfigured } from "@nirman/shared";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "nirman-studio-web",
    phase: 1,
    supabaseConfigured: isSupabaseConfigured(),
    liveTelephonyEnabled: isLiveTelephonyEnabled(),
    timestamp: new Date().toISOString(),
  });
}
