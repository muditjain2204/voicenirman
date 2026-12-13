import { NextResponse } from "next/server";
import { z } from "zod";
import { parseLeadImportRows, type RawImportRow } from "@nirman/database";
import { requireAuthenticatedBusiness } from "@/lib/data/api-auth";

const importRequestSchema = z.object({
  rows: z.array(z.record(z.unknown())).min(1).max(500),
});

export async function POST(request: Request) {
  const auth = await requireAuthenticatedBusiness();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsedBody = importRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "Provide between 1 and 500 lead rows to import." },
      { status: 400 }
    );
  }

  const parsedRows = parseLeadImportRows(parsedBody.data.rows as RawImportRow[]);
  const validRows = parsedRows.filter((r) => r.valid && r.lead);
  const invalidRows = parsedRows.filter((r) => !r.valid);

  const { supabase, businessId, userId } = auth;
  let importedCount = 0;
  let skippedDuplicates = 0;
  const insertErrors: Array<{ rowNumber: number; error: string }> = [];

  if (validRows.length > 0) {
    const phones = validRows.map((r) => r.lead!.phone_e164);

    const [{ data: existingLeads }, { data: dncRows }] = await Promise.all([
      supabase
        .from("leads")
        .select("phone_e164")
        .eq("business_id", businessId)
        .in("phone_e164", phones),
      supabase
        .from("do_not_call")
        .select("phone_e164")
        .eq("business_id", businessId)
        .in("phone_e164", phones),
    ]);

    const existingSet = new Set((existingLeads ?? []).map((x) => x.phone_e164 as string));
    const dncSet = new Set((dncRows ?? []).map((x) => x.phone_e164 as string));

    for (const row of validRows) {
      const lead = row.lead!;
      if (existingSet.has(lead.phone_e164)) {
        skippedDuplicates += 1;
        continue;
      }

      const suppressed = dncSet.has(lead.phone_e164);
      const { data: inserted, error } = await supabase
        .from("leads")
        .insert({
          business_id: businessId,
          owner_user_id: userId,
          shopkeeper_name: lead.shopkeeper_name,
          phone_raw: lead.phone_raw,
          phone_e164: lead.phone_e164,
          shop_name: lead.shop_name,
          shop_category: lead.shop_category,
          city: lead.city,
          shop_info: lead.shop_info,
          current_online_status: lead.current_online_status,
          custom_pitch_instructions: lead.custom_pitch_instructions,
          lead_status: suppressed ? "opted_out" : "new",
          opted_out: suppressed,
          opted_out_at: suppressed ? new Date().toISOString() : null,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        insertErrors.push({ rowNumber: row.rowNumber, error: error?.message ?? "Insert failed" });
        continue;
      }

      await supabase.from("call_consents").insert({
        business_id: businessId,
        lead_id: inserted.id,
        consent_status: suppressed ? "revoked" : lead.consent_status,
        consent_source: lead.consent_source ?? "csv_excel_import",
        consent_evidence: lead.consent_evidence,
        captured_by: userId,
      });

      importedCount += 1;
      existingSet.add(lead.phone_e164);
    }
  }

  await supabase.from("audit_logs").insert({
    business_id: businessId,
    actor_user_id: userId,
    action: "leads.imported",
    entity_type: "lead",
    metadata: {
      total_rows: parsedRows.length,
      imported_count: importedCount,
      skipped_duplicates: skippedDuplicates,
      invalid_count: invalidRows.length,
    },
  });

  return NextResponse.json({
    totalRows: parsedRows.length,
    importedCount,
    skippedDuplicates,
    invalidRows: [
      ...invalidRows.map((r) => ({ rowNumber: r.rowNumber, error: r.error ?? "Invalid row" })),
      ...insertErrors,
    ],
  });
}
