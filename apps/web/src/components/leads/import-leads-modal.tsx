"use client";

import * as React from "react";
import Papa from "papaparse";
import readXlsxFile from "read-excel-file";
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle2 } from "lucide-react";
import { parseLeadImportRows, type ParsedImportRowResult, type RawImportRow } from "@nirman/database";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ImportLeadsModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

export function ImportLeadsModal({
  open,
  onClose,
  onImported,
}: ImportLeadsModalProps) {
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [rawRows, setRawRows] = React.useState<RawImportRow[]>([]);
  const [preview, setPreview] = React.useState<ParsedImportRowResult[]>([]);
  const [importing, setImporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [summary, setSummary] = React.useState<{
    importedCount: number;
    skippedDuplicates: number;
    invalidCount: number;
  } | null>(null);

  React.useEffect(() => {
    if (!open) {
      setFileName(null);
      setRawRows([]);
      setPreview([]);
      setError(null);
      setSummary(null);
    }
  }, [open]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setSummary(null);
    setFileName(file.name);

    try {
      let rows: RawImportRow[] = [];

      if (file.name.toLowerCase().endsWith(".csv")) {
        const text = await file.text();
        const parsed = Papa.parse<RawImportRow>(text, {
          header: true,
          skipEmptyLines: true,
        });
        rows = parsed.data;
      } else if (file.name.toLowerCase().endsWith(".xlsx")) {
        const matrix = await readXlsxFile(file);
        if (matrix.length < 2) {
          throw new Error("Excel sheet must contain a header row and at least one lead row.");
        }
        const headers = matrix[0]!.map((cell) => String(cell ?? "").trim());
        rows = matrix.slice(1).map((row) => {
          const obj: RawImportRow = {};
          headers.forEach((header, idx) => {
            if (header) obj[header] = row[idx] ?? "";
          });
          return obj;
        });
      } else {
        throw new Error("Unsupported file format. Upload a .csv or .xlsx file.");
      }

      if (rows.length === 0) {
        throw new Error("No rows found in the uploaded file.");
      }
      if (rows.length > 500) {
        throw new Error("Please split imports into batches of 500 rows or fewer.");
      }

      setRawRows(rows);
      setPreview(parseLeadImportRows(rows));
    } catch (err) {
      setRawRows([]);
      setPreview([]);
      setError(err instanceof Error ? err.message : "Could not parse uploaded file.");
    }
  }

  async function handleImport() {
    if (rawRows.length === 0) return;
    setImporting(true);
    setError(null);

    try {
      const res = await fetch("/api/leads/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: rawRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Import failed.");
      }
      setSummary({
        importedCount: data.importedCount,
        skippedDuplicates: data.skippedDuplicates,
        invalidCount: (data.invalidRows ?? []).length,
      });
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setImporting(false);
    }
  }

  const validCount = preview.filter((r) => r.valid).length;
  const invalidCount = preview.length - validCount;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import Leads (CSV / Excel)"
      description="Expected columns: shop_name, phone, shop_category, city, shopkeeper_name, shop_info, current_online_status, custom_pitch_instructions."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Compliance Rule: No Auto-Dialing
          </div>
          <p className="mt-1 text-amber-100/80">
            Imported rows never trigger automated calls. Any row without explicit{" "}
            <code className="text-amber-200">consent_evidence</code> defaults to{" "}
            <strong>Pending Verification</strong>.
          </p>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#070b14] p-6 text-center transition-colors hover:border-[#d4af37]/50">
          <Upload className="mb-2 h-6 w-6 text-[#d4af37]" />
          <span className="text-sm font-medium text-slate-200">
            {fileName ? fileName : "Choose a .csv or .xlsx file"}
          </span>
          <span className="mt-1 text-xs text-slate-500">
            Up to 500 leads per batch • Indian 10-digit numbers normalize to +91
          </span>
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {preview.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="default">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                {preview.length} rows parsed
              </Badge>
              <Badge variant="success">{validCount} valid</Badge>
              {invalidCount > 0 ? <Badge variant="danger">{invalidCount} invalid</Badge> : null}
            </div>

            <div className="max-h-60 overflow-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#10182b] text-slate-400">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Shop</th>
                    <th className="px-3 py-2">Phone</th>
                    <th className="px-3 py-2">City</th>
                    <th className="px-3 py-2">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {preview.slice(0, 50).map((row) => (
                    <tr key={row.rowNumber} className="bg-[#070b14]">
                      <td className="px-3 py-2 text-slate-500">{row.rowNumber}</td>
                      <td className="px-3 py-2 text-slate-200">
                        {row.lead?.shop_name ?? String(row.raw.shop_name ?? "—")}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-300">
                        {row.lead?.phone_e164 ?? String(row.raw.phone ?? "—")}
                      </td>
                      <td className="px-3 py-2 text-slate-400">
                        {row.lead?.city ?? String(row.raw.city ?? "—")}
                      </td>
                      <td className="px-3 py-2">
                        {row.valid ? (
                          <span className="text-emerald-300">Ready</span>
                        ) : (
                          <span className="text-red-300">{row.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        ) : null}

        {summary ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              Imported <strong>{summary.importedCount}</strong> leads. Skipped{" "}
              <strong>{summary.skippedDuplicates}</strong> duplicates and{" "}
              <strong>{summary.invalidCount}</strong> invalid rows.
            </span>
          </div>
        ) : null}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            onClick={handleImport}
            disabled={importing || validCount === 0}
          >
            {importing ? "Importing..." : `Import ${validCount} Valid Leads`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
