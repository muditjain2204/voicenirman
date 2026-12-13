import { NextResponse } from "next/server";
import { updateLeadSchema } from "@nirman/database";
import { normalizePhoneToE164 } from "@nirman/shared";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";
import { fetchLeadHistory } from "@/lib/data/workspace";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const history = await fetchLeadHistory(auth.businessId, id);
  if (!history.lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  return NextResponse.json(history);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
      { status: 400 }
    );
  }

  const updateFields: Record<string, unknown> = {};
  const data = parsed.data;

  if (data.shopkeeper_name !== undefined) updateFields.shopkeeper_name = data.shopkeeper_name || null;
  if (data.shop_name !== undefined) updateFields.shop_name = data.shop_name;
  if (data.shop_category !== undefined) updateFields.shop_category = data.shop_category;
  if (data.city !== undefined) updateFields.city = data.city;
  if (data.shop_info !== undefined) updateFields.shop_info = data.shop_info || null;
  if (data.current_online_status !== undefined) {
    updateFields.current_online_status = data.current_online_status || null;
  }
  if (data.custom_pitch_instructions !== undefined) {
    updateFields.custom_pitch_instructions = data.custom_pitch_instructions || null;
  }
  if (data.lead_status !== undefined) updateFields.lead_status = data.lead_status;

  if (data.phone_raw !== undefined) {
    const phone = normalizePhoneToE164(data.phone_raw);
    if (!phone.ok) {
      return NextResponse.json({ error: phone.error }, { status: 400 });
    }
    updateFields.phone_raw = data.phone_raw;
    updateFields.phone_e164 = phone.e164;
  }

  const { data: updated, error } = await auth.supabase
    .from("leads")
    .update(updateFields)
    .eq("business_id", auth.businessId)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!updated) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  await auth.supabase.from("audit_logs").insert({
    business_id: auth.businessId,
    actor_user_id: auth.userId,
    action: "lead.updated",
    entity_type: "lead",
    entity_id: id,
    metadata: { updated_keys: Object.keys(updateFields) },
  });

  return NextResponse.json({ lead: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.supabase
    .from("leads")
    .delete()
    .eq("business_id", auth.businessId)
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await auth.supabase.from("audit_logs").insert({
    business_id: auth.businessId,
    actor_user_id: auth.userId,
    action: "lead.deleted",
    entity_type: "lead",
    entity_id: id,
  });

  return NextResponse.json({ ok: true });
}
