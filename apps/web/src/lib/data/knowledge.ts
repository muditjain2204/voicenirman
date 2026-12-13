import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { KnowledgeBaseEntry, PitchTemplateSeed } from "@nirman/sales-knowledge";
import type { ShopCategory } from "@nirman/shared";

export interface AgentSettingsPublicView {
  ai_provider: "gemini_live" | "openai_realtime";
  gemini_model: string;
  voice_name: string;
  language_preference: string;
  speaking_speed: "slow" | "medium" | "fast";
  greeting_text: string;
  max_call_duration_seconds: number;
  system_instructions: string;
  exotel_account_sid: string;
  exotel_exophone: string;
  has_gemini_api_key: boolean;
  has_exotel_api_key: boolean;
  has_exotel_api_token: boolean;
  env_gemini_configured: boolean;
  encryption_ready: boolean;
}

export function isEncryptionKeyReady(): boolean {
  const key = process.env.ENCRYPTION_MASTER_KEY?.trim() ?? "";
  return /^[0-9a-fA-F]{64}$/.test(key);
}

export function isEnvGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim() ?? "";
  return Boolean(key && !key.toLowerCase().includes("your_gemini"));
}

export async function fetchKnowledgeEntries(
  businessId: string
): Promise<KnowledgeBaseEntry[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("knowledge_base")
    .select("*")
    .eq("business_id", businessId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  return (data ?? []) as KnowledgeBaseEntry[];
}

export interface PitchTemplateRow extends PitchTemplateSeed {
  id: string;
}

export async function fetchPitchTemplates(
  businessId: string
): Promise<PitchTemplateRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("pitch_templates")
    .select("*")
    .eq("business_id", businessId)
    .order("shop_category", { ascending: true });

  if (!data) return [];

  return data.map((row) => ({
    id: row.id as string,
    shop_category: row.shop_category as ShopCategory,
    title: row.title as string,
    opening_hook: row.opening_hook as string,
    key_benefits: Array.isArray(row.key_benefits)
      ? (row.key_benefits as string[])
      : [],
    sample_pitch: row.sample_pitch as string,
    objection_tips: (row.objection_tips as string | null) ?? "",
    is_active: Boolean(row.is_active),
  }));
}

export async function fetchAgentSettingsPublic(
  businessId: string
): Promise<AgentSettingsPublicView> {
  const fallback: AgentSettingsPublicView = {
    ai_provider: "gemini_live",
    gemini_model: "gemini-2.5-flash-native-audio-preview",
    voice_name: "Aoede",
    language_preference: "hinglish_hindi_english",
    speaking_speed: "medium",
    greeting_text:
      "Namaste ji! Main Nirman Studio ki AI assistant bol rahi hoon. Kya main shop ke owner ya manager se baat kar sakti hoon?",
    max_call_duration_seconds: 360,
    system_instructions: "",
    exotel_account_sid: "",
    exotel_exophone: "",
    has_gemini_api_key: false,
    has_exotel_api_key: false,
    has_exotel_api_token: false,
    env_gemini_configured: isEnvGeminiConfigured(),
    encryption_ready: isEncryptionKeyReady(),
  };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return fallback;

  const { data } = await supabase
    .from("agent_settings")
    .select(
      "ai_provider, gemini_model, voice_name, language_preference, speaking_speed, greeting_text, max_call_duration_seconds, system_instructions, exotel_account_sid, exotel_exophone, encrypted_gemini_api_key, encrypted_exotel_api_key, encrypted_exotel_api_token"
    )
    .eq("business_id", businessId)
    .maybeSingle();

  if (!data) return fallback;

  return {
    ai_provider: (data.ai_provider as "gemini_live" | "openai_realtime") ?? "gemini_live",
    gemini_model: data.gemini_model ?? fallback.gemini_model,
    voice_name: data.voice_name ?? fallback.voice_name,
    language_preference: data.language_preference ?? fallback.language_preference,
    speaking_speed:
      (data.speaking_speed as "slow" | "medium" | "fast") ?? "medium",
    greeting_text: data.greeting_text ?? fallback.greeting_text,
    max_call_duration_seconds: data.max_call_duration_seconds ?? 360,
    system_instructions: data.system_instructions ?? "",
    exotel_account_sid: data.exotel_account_sid ?? "",
    exotel_exophone: data.exotel_exophone ?? "",
    has_gemini_api_key: Boolean(data.encrypted_gemini_api_key),
    has_exotel_api_key: Boolean(data.encrypted_exotel_api_key),
    has_exotel_api_token: Boolean(data.encrypted_exotel_api_token),
    env_gemini_configured: isEnvGeminiConfigured(),
    encryption_ready: isEncryptionKeyReady(),
  };
}
