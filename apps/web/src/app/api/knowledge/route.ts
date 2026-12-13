import { NextResponse } from "next/server";
import { z } from "zod";
import { KNOWLEDGE_ENTRY_TYPES } from "@nirman/sales-knowledge";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";
import { fetchKnowledgeEntries } from "@/lib/data/knowledge";

const createKnowledgeSchema = z.object({
  entry_type: z.enum(
    KNOWLEDGE_ENTRY_TYPES as [
      "company_info",
      "service",
      "pricing",
      "faq",
      "objection",
      "case_study",
      "portfolio_link",
    ]
  ),
  title: z.string().trim().min(2).max(160),
  content: z.string().trim().min(4).max(4000),
  url: z
    .string()
    .trim()
    .url("Must be a valid http(s) URL")
    .optional()
    .nullable()
    .or(z.literal("")),
  is_active: z.boolean().default(true),
  sort_order: z.number().int().min(0).max(1000).default(100),
});

export async function GET() {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const entries = await fetchKnowledgeEntries(auth.businessId);
  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createKnowledgeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid knowledge entry" },
      { status: 400 }
    );
  }

  const { data: entry, error } = await auth.supabase
    .from("knowledge_base")
    .insert({
      business_id: auth.businessId,
      entry_type: parsed.data.entry_type,
      title: parsed.data.title,
      content: parsed.data.content,
      url: parsed.data.url || null,
      is_active: parsed.data.is_active,
      sort_order: parsed.data.sort_order,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ entry }, { status: 201 });
}
