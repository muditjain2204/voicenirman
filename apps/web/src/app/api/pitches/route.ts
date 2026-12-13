import { NextResponse } from "next/server";
import { z } from "zod";
import { SHOP_CATEGORIES } from "@nirman/shared";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";
import { fetchPitchTemplates } from "@/lib/data/knowledge";

const upsertPitchSchema = z.object({
  shop_category: z.enum(SHOP_CATEGORIES),
  title: z.string().trim().min(2).max(160),
  opening_hook: z.string().trim().min(4).max(1000),
  key_benefits: z.array(z.string().trim().min(1)).min(1).max(12),
  sample_pitch: z.string().trim().min(10).max(4000),
  objection_tips: z.string().trim().max(1500).optional().nullable(),
  is_active: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const templates = await fetchPitchTemplates(auth.businessId);
  return NextResponse.json({ templates });
}

export async function PUT(request: Request) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = upsertPitchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid pitch template" },
      { status: 400 }
    );
  }

  const { data: template, error } = await auth.supabase
    .from("pitch_templates")
    .upsert(
      {
        business_id: auth.businessId,
        shop_category: parsed.data.shop_category,
        title: parsed.data.title,
        opening_hook: parsed.data.opening_hook,
        key_benefits: parsed.data.key_benefits,
        sample_pitch: parsed.data.sample_pitch,
        objection_tips: parsed.data.objection_tips || null,
        is_active: parsed.data.is_active,
      },
      { onConflict: "business_id,shop_category" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ template });
}
