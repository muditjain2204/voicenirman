import { NextResponse } from "next/server";
import { validateAndNormalizeLead } from "@nirman/database";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";
import { fetchLeads } from "@/lib/data/workspace";

export async function GET(request: Request) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const leads = await fetchLeads(auth.businessId, {
    category: searchParams.get("category") ?? undefined,
    city: searchParams.get("city") ?? undefined,
    search: searchParams.get("search") ?? undefined,
  });

  return NextResponse.json({ leads });
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = validateAndNormalizeLead(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { supabase, businessId, userId } = auth;
  const leadData = parsed.data;

  // Check Do-Not-Call suppression list before inserting
  const { data: dncMatch } = await supabase
    .from("do_not_call")
    .select("id, reason")
    .eq("business_id", businessId)
    .eq("phone_e164", leadData.phone_e164)
    .maybeSingle();

  const isSuppressed = Boolean(dncMatch);

  const { data: insertedLead, error: insertError } = await supabase
    .from("leads")
    .insert({
      business_id: businessId,
      owner_user_id: userId,
      shopkeeper_name: leadData.shopkeeper_name,
      phone_raw: leadData.phone_raw,
      phone_e164: leadData.phone_e164,
      shop_name: leadData.shop_name,
      shop_category: leadData.shop_category,
      city: leadData.city,
      shop_info: leadData.shop_info,
      current_online_status: leadData.current_online_status,
      custom_pitch_instructions: leadData.custom_pitch_instructions,
      lead_status: isSuppressed ? "opted_out" : "new",
      opted_out: isSuppressed,
      opted_out_at: isSuppressed ? new Date().toISOString() : null,
    })
    .select("*")
    .single();

  if (insertError) {
    const isDuplicate = insertError.code === "23505";
    return NextResponse.json(
      {
        error: isDuplicate
          ? `A lead with phone ${leadData.phone_e164} already exists.`
          : insertError.message,
      },
      { status: isDuplicate ? 409 : 400 }
    );
  }

  await supabase.from("call_consents").insert({
    business_id: businessId,
    lead_id: insertedLead.id,
    consent_status: isSuppressed ? "revoked" : leadData.consent_status,
    consent_source: leadData.consent_source ?? "manual_entry",
    consent_evidence: leadData.consent_evidence,
    captured_by: userId,
  });

  await supabase.from("audit_logs").insert({
    business_id: businessId,
    actor_user_id: userId,
    action: "lead.created",
    entity_type: "lead",
    entity_id: insertedLead.id,
    metadata: {
      shop_category: leadData.shop_category,
      consent_status: isSuppressed ? "revoked" : leadData.consent_status,
      dnc_suppressed: isSuppressed,
    },
  });

  return NextResponse.json({ lead: insertedLead }, { status: 201 });
}
