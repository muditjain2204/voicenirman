import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";

const optOutSchema = z.object({
  reason: z.string().trim().min(2).max(500).default("Operator marked lead as opted out"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = optOutSchema.safeParse(body);
  const reason = parsed.success ? parsed.data.reason : "Operator marked lead as opted out";

  const { data: lead, error: fetchError } = await auth.supabase
    .from("leads")
    .select("id, phone_e164")
    .eq("business_id", auth.businessId)
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { error: updateError } = await auth.supabase
    .from("leads")
    .update({
      opted_out: true,
      opted_out_at: now,
      lead_status: "opted_out",
    })
    .eq("business_id", auth.businessId)
    .eq("id", id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 400 });
  }

  await auth.supabase.from("do_not_call").upsert(
    {
      business_id: auth.businessId,
      lead_id: id,
      phone_e164: lead.phone_e164,
      reason,
      source: "manual",
      added_by: auth.userId,
    },
    { onConflict: "business_id,phone_e164" }
  );

  await auth.supabase.from("call_consents").insert({
    business_id: auth.businessId,
    lead_id: id,
    consent_status: "revoked",
    consent_source: "opt_out_action",
    consent_evidence: reason,
    captured_by: auth.userId,
    revoked_at: now,
  });

  await auth.supabase.from("audit_logs").insert({
    business_id: auth.businessId,
    actor_user_id: auth.userId,
    action: "lead.opted_out",
    entity_type: "lead",
    entity_id: id,
    metadata: { reason },
  });

  return NextResponse.json({ ok: true });
}
