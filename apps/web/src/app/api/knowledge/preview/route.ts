import { NextResponse } from "next/server";
import { z } from "zod";
import { SHOP_CATEGORIES } from "@nirman/shared";
import { assembleSalesPrompt } from "@nirman/sales-knowledge";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";
import {
  fetchAgentSettingsPublic,
  fetchKnowledgeEntries,
  fetchPitchTemplates,
} from "@/lib/data/knowledge";

const previewSchema = z.object({
  leadId: z.string().uuid().optional(),
  shopCategory: z.enum(SHOP_CATEGORIES).optional(),
  shopName: z.string().trim().max(160).optional(),
  city: z.string().trim().max(120).optional(),
  customPitchInstructions: z.string().trim().max(2000).optional(),
});

export async function POST(request: Request) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const parsed = previewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid preview request" }, { status: 400 });
  }

  const [knowledgeEntries, pitchTemplates, settings] = await Promise.all([
    fetchKnowledgeEntries(auth.businessId),
    fetchPitchTemplates(auth.businessId),
    fetchAgentSettingsPublic(auth.businessId),
  ]);

  let leadContext = {
    shopkeeperName: "Rajesh Ji" as string | null,
    shopName: parsed.data.shopName || "Sample Local Shop",
    shopCategory: parsed.data.shopCategory ?? ("saree_shop" as const),
    city: parsed.data.city || "Jaipur",
    shopInfo: null as string | null,
    currentOnlineStatus: "No website yet" as string | null,
    customPitchInstructions: parsed.data.customPitchInstructions || null,
  };

  if (parsed.data.leadId) {
    const { data: leadRow } = await auth.supabase
      .from("leads")
      .select("*")
      .eq("business_id", auth.businessId)
      .eq("id", parsed.data.leadId)
      .maybeSingle();

    if (leadRow) {
      leadContext = {
        shopkeeperName: leadRow.shopkeeper_name,
        shopName: leadRow.shop_name,
        shopCategory: leadRow.shop_category,
        city: leadRow.city,
        shopInfo: leadRow.shop_info,
        currentOnlineStatus: leadRow.current_online_status,
        customPitchInstructions: leadRow.custom_pitch_instructions,
      };
    }
  }

  const matchingPitch =
    pitchTemplates.find((p) => p.shop_category === leadContext.shopCategory && p.is_active) ??
    null;

  const prompt = assembleSalesPrompt({
    lead: leadContext,
    agentConfig: {
      voiceName: settings.voice_name,
      languagePreference: settings.language_preference,
      speakingSpeed: settings.speaking_speed,
      greetingText: settings.greeting_text,
      maxCallDurationSeconds: settings.max_call_duration_seconds,
      extraSystemInstructions: settings.system_instructions,
    },
    knowledgeEntries,
    pitchTemplate: matchingPitch,
  });

  return NextResponse.json({ prompt });
}
