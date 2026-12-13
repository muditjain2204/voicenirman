import { z } from "zod";
import {
  CONSENT_STATUSES,
  LEAD_STATUSES,
  SHOP_CATEGORIES,
  normalizePhoneToE164,
} from "@nirman/shared";

export const createLeadSchema = z.object({
  shopkeeper_name: z.string().trim().max(120).optional().nullable(),
  phone_raw: z.string().trim().min(7, "Phone number is required").max(32),
  shop_name: z.string().trim().min(2, "Shop name is required").max(160),
  shop_category: z.enum(SHOP_CATEGORIES),
  city: z.string().trim().min(2, "City/location is required").max(120),
  shop_info: z.string().trim().max(2000).optional().nullable(),
  current_online_status: z.string().trim().max(500).optional().nullable(),
  custom_pitch_instructions: z.string().trim().max(2000).optional().nullable(),
  consent_status: z.enum(CONSENT_STATUSES).default("pending"),
  consent_source: z.string().trim().max(240).optional().nullable(),
  consent_evidence: z.string().trim().max(1000).optional().nullable(),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;

export const updateLeadSchema = createLeadSchema
  .partial()
  .extend({
    lead_status: z.enum(LEAD_STATUSES).optional(),
    opted_out: z.boolean().optional(),
    opt_out_reason: z.string().trim().max(500).optional().nullable(),
  });

export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;

export const callSummaryAnalyticsSchema = z.object({
  lead_status: z.enum([
    "interested",
    "not_interested",
    "follow_up",
    "callback_requested",
    "wrong_number",
    "no_answer",
    "opted_out",
  ]),
  shop_category: z.string().trim().min(1),
  preferred_language: z.string().trim().min(1),
  interest_level: z.enum(["high", "medium", "low"]),
  main_objection: z.string().default(""),
  services_interested_in: z.array(z.string()).default([]),
  meeting_requested: z.boolean(),
  callback_requested: z.boolean(),
  callback_time: z.string().datetime().nullable().optional(),
  conversation_summary: z.string().trim().min(1),
  next_action: z.string().trim().min(1),
});

export type CallSummaryAnalytics = z.infer<typeof callSummaryAnalyticsSchema>;

export interface NormalizedLeadRecord {
  shopkeeper_name: string | null;
  phone_raw: string;
  phone_e164: string;
  shop_name: string;
  shop_category: (typeof SHOP_CATEGORIES)[number];
  city: string;
  shop_info: string | null;
  current_online_status: string | null;
  custom_pitch_instructions: string | null;
  consent_status: (typeof CONSENT_STATUSES)[number];
  consent_source: string | null;
  consent_evidence: string | null;
}

export function validateAndNormalizeLead(
  input: unknown
): { ok: true; data: NormalizedLeadRecord } | { ok: false; error: string } {
  const parsed = createLeadSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue ? `${firstIssue.path.join(".") || "lead"}: ${firstIssue.message}` : "Invalid lead data.",
    };
  }

  const phone = normalizePhoneToE164(parsed.data.phone_raw);
  if (!phone.ok) {
    return { ok: false, error: phone.error };
  }

  return {
    ok: true,
    data: {
      shopkeeper_name: parsed.data.shopkeeper_name || null,
      phone_raw: parsed.data.phone_raw,
      phone_e164: phone.e164,
      shop_name: parsed.data.shop_name,
      shop_category: parsed.data.shop_category,
      city: parsed.data.city,
      shop_info: parsed.data.shop_info || null,
      current_online_status: parsed.data.current_online_status || null,
      custom_pitch_instructions: parsed.data.custom_pitch_instructions || null,
      consent_status: parsed.data.consent_status,
      consent_source: parsed.data.consent_source || null,
      consent_evidence: parsed.data.consent_evidence || null,
    },
  };
}
