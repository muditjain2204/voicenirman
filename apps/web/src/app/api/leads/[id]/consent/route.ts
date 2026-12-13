import { NextResponse } from "next/server";
import { z } from "zod";
import { CONSENT_STATUSES } from "@nirman/shared";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";

const consentPayloadSchema = z.object({
  consent_status: z.enum(CONSENT_STATUSES),
  consent_source: z.string().trim().max(240).optional().nullable(),
  consent_evidence: z.string().trim().max(1000).optional().nullable(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = consentPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid consent data" },
      { status: 400 }
    );
  }

  if (
    parsed.data.consent_status === "verified" &&
    !parsed.data.consent_evidence?.trim()
  ) {
    return NextResponse.json(
      { error: "Supporting consent evidence is required to mark consent as verified." },
      { status: 400 }
    );
  }

  const { data: lead } = await auth.supabase
    .from("leads")
    .select("id")
    .eq("business_id", auth.businessId)
    .eq("id", id)
    .maybeSingle();

  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  const { data: consent, error } = await auth.supabase
    .from("call_consents")
    .insert({
      business_id: auth.businessId,
      lead_id: id,
      consent_status: parsed.data.consent_status,
      consent_source: parsed.data.consent_source || "manual_verification",
      consent_evidence: parsed.data.consent_evidence || null,
      captured_by: auth.userId,
      revoked_at: parsed.data.consent_status === "revoked" ? new Date().toISOString() : null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await auth.supabase.from("audit_logs").insert({
    business_id: auth.businessId,
    actor_user_id: auth.userId,
    action: "lead.consent_updated",
    entity_type: "lead",
    entity_id: id,
    metadata: { consent_status: parsed.data.consent_status },
  });

  return NextResponse.json({ consent }, { status: 201 });
}
