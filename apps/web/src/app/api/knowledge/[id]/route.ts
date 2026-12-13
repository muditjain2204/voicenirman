import { NextResponse } from "next/server";
import { z } from "zod";
import { KNOWLEDGE_ENTRY_TYPES } from "@nirman/sales-knowledge";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";

const updateKnowledgeSchema = z.object({
  entry_type: z
    .enum(
      KNOWLEDGE_ENTRY_TYPES as [
        "company_info",
        "service",
        "pricing",
        "faq",
        "objection",
        "case_study",
        "portfolio_link",
      ]
    )
    .optional(),
  title: z.string().trim().min(2).max(160).optional(),
  content: z.string().trim().min(4).max(4000).optional(),
  url: z
    .string()
    .trim()
    .url("Must be a valid http(s) URL")
    .optional()
    .nullable()
    .or(z.literal("")),
  is_active: z.boolean().optional(),
  sort_order: z.number().int().min(0).max(1000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateKnowledgeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid knowledge update" },
      { status: 400 }
    );
  }

  const fields: Record<string, unknown> = {};
  if (parsed.data.entry_type !== undefined) fields.entry_type = parsed.data.entry_type;
  if (parsed.data.title !== undefined) fields.title = parsed.data.title;
  if (parsed.data.content !== undefined) fields.content = parsed.data.content;
  if (parsed.data.url !== undefined) fields.url = parsed.data.url || null;
  if (parsed.data.is_active !== undefined) fields.is_active = parsed.data.is_active;
  if (parsed.data.sort_order !== undefined) fields.sort_order = parsed.data.sort_order;

  const { data: entry, error } = await auth.supabase
    .from("knowledge_base")
    .update(fields)
    .eq("business_id", auth.businessId)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!entry) {
    return NextResponse.json({ error: "Knowledge entry not found" }, { status: 404 });
  }

  return NextResponse.json({ entry });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.supabase
    .from("knowledge_base")
    .delete()
    .eq("business_id", auth.businessId)
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
