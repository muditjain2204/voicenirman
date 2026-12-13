import { NextResponse } from "next/server";
import { z } from "zod";
import { encryptSecret } from "@nirman/shared/crypto";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";
import {
  fetchAgentSettingsPublic,
  isEncryptionKeyReady,
} from "@/lib/data/knowledge";

const updateSettingsSchema = z.object({
  ai_provider: z.enum(["gemini_live", "openai_realtime"]).optional(),
  gemini_model: z.string().trim().min(3).max(120).optional(),
  voice_name: z.string().trim().min(2).max(60).optional(),
  language_preference: z.string().trim().min(2).max(80).optional(),
  speaking_speed: z.enum(["slow", "medium", "fast"]).optional(),
  greeting_text: z.string().trim().min(5).max(1000).optional(),
  max_call_duration_seconds: z.number().int().min(60).max(900).optional(),
  system_instructions: z.string().trim().max(4000).optional().nullable(),
  exotel_account_sid: z.string().trim().max(120).optional().nullable(),
  exotel_exophone: z.string().trim().max(32).optional().nullable(),
  // Optional write-only secrets (never returned in GET)
  gemini_api_key: z.string().trim().max(256).optional(),
  exotel_api_key: z.string().trim().max(256).optional(),
  exotel_api_token: z.string().trim().max(256).optional(),
  clear_gemini_api_key: z.boolean().optional(),
  clear_exotel_credentials: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const settings = await fetchAgentSettingsPublic(auth.businessId);
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings payload" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const fields: Record<string, unknown> = {};

  if (data.ai_provider !== undefined) fields.ai_provider = data.ai_provider;
  if (data.gemini_model !== undefined) fields.gemini_model = data.gemini_model;
  if (data.voice_name !== undefined) fields.voice_name = data.voice_name;
  if (data.language_preference !== undefined) {
    fields.language_preference = data.language_preference;
  }
  if (data.speaking_speed !== undefined) fields.speaking_speed = data.speaking_speed;
  if (data.greeting_text !== undefined) fields.greeting_text = data.greeting_text;
  if (data.max_call_duration_seconds !== undefined) {
    fields.max_call_duration_seconds = data.max_call_duration_seconds;
  }
  if (data.system_instructions !== undefined) {
    fields.system_instructions = data.system_instructions || null;
  }
  if (data.exotel_account_sid !== undefined) {
    fields.exotel_account_sid = data.exotel_account_sid || null;
  }
  if (data.exotel_exophone !== undefined) {
    fields.exotel_exophone = data.exotel_exophone || null;
  }

  const hasSecretUpdates = Boolean(
    data.gemini_api_key || data.exotel_api_key || data.exotel_api_token
  );

  if (hasSecretUpdates) {
    if (!isEncryptionKeyReady()) {
      return NextResponse.json(
        {
          error:
            "ENCRYPTION_MASTER_KEY (64 hex characters) must be configured in apps/web/.env.local before saving encrypted API keys.",
        },
        { status: 400 }
      );
    }
    const masterKey = process.env.ENCRYPTION_MASTER_KEY!.trim();
    if (data.gemini_api_key) {
      fields.encrypted_gemini_api_key = encryptSecret(data.gemini_api_key, masterKey);
    }
    if (data.exotel_api_key) {
      fields.encrypted_exotel_api_key = encryptSecret(data.exotel_api_key, masterKey);
    }
    if (data.exotel_api_token) {
      fields.encrypted_exotel_api_token = encryptSecret(data.exotel_api_token, masterKey);
    }
  }

  if (data.clear_gemini_api_key) {
    fields.encrypted_gemini_api_key = null;
  }
  if (data.clear_exotel_credentials) {
    fields.encrypted_exotel_api_key = null;
    fields.encrypted_exotel_api_token = null;
  }

  const { error } = await auth.supabase
    .from("agent_settings")
    .upsert(
      {
        business_id: auth.businessId,
        ...fields,
      },
      { onConflict: "business_id" }
    );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await auth.supabase.from("audit_logs").insert({
    business_id: auth.businessId,
    actor_user_id: auth.userId,
    action: "agent_settings.updated",
    entity_type: "agent_settings",
    metadata: {
      updated_keys: Object.keys(fields).map((k) =>
        k.startsWith("encrypted_") ? `${k} (encrypted)` : k
      ),
    },
  });

  const updated = await fetchAgentSettingsPublic(auth.businessId);
  return NextResponse.json({ settings: updated });
}
