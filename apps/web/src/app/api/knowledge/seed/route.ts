import { NextResponse } from "next/server";
import {
  DEFAULT_KNOWLEDGE_ENTRIES,
  DEFAULT_PITCH_TEMPLATES,
} from "@nirman/sales-knowledge";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";

/**
 * Idempotently seeds Nirman Studio default knowledge entries and all
 * category pitch templates for the authenticated workspace.
 */
export async function POST() {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { supabase, businessId } = auth;

  const { data: existingKb } = await supabase
    .from("knowledge_base")
    .select("title")
    .eq("business_id", businessId);

  const existingTitles = new Set((existingKb ?? []).map((r) => r.title as string));
  const kbToInsert = DEFAULT_KNOWLEDGE_ENTRIES.filter(
    (entry) => !existingTitles.has(entry.title)
  ).map((entry) => ({
    business_id: businessId,
    entry_type: entry.entry_type,
    title: entry.title,
    content: entry.content,
    url: entry.url ?? null,
    is_active: entry.is_active,
    sort_order: entry.sort_order,
  }));

  if (kbToInsert.length > 0) {
    const { error: kbErr } = await supabase.from("knowledge_base").insert(kbToInsert);
    if (kbErr) {
      return NextResponse.json({ error: kbErr.message }, { status: 400 });
    }
  }

  const { data: existingPitches } = await supabase
    .from("pitch_templates")
    .select("shop_category")
    .eq("business_id", businessId);

  const existingCats = new Set(
    (existingPitches ?? []).map((r) => r.shop_category as string)
  );
  const pitchesToInsert = DEFAULT_PITCH_TEMPLATES.filter(
    (tpl) => !existingCats.has(tpl.shop_category)
  ).map((tpl) => ({
    business_id: businessId,
    shop_category: tpl.shop_category,
    title: tpl.title,
    opening_hook: tpl.opening_hook,
    key_benefits: tpl.key_benefits,
    sample_pitch: tpl.sample_pitch,
    objection_tips: tpl.objection_tips,
    is_active: tpl.is_active,
  }));

  if (pitchesToInsert.length > 0) {
    const { error: pitchErr } = await supabase
      .from("pitch_templates")
      .insert(pitchesToInsert);
    if (pitchErr) {
      return NextResponse.json({ error: pitchErr.message }, { status: 400 });
    }
  }

  return NextResponse.json({
    seededKnowledge: kbToInsert.length,
    seededPitches: pitchesToInsert.length,
  });
}
