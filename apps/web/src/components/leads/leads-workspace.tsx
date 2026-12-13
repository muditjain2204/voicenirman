"use client";

import * as React from "react";
import {
  Plus,
  Upload,
  Search,
  Pencil,
  History,
  ShieldBan,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  CONSENT_STATUS_LABELS,
  LEAD_STATUS_LABELS,
  SHOP_CATEGORIES,
  SHOP_CATEGORY_LABELS,
  type ConsentStatus,
  type LeadStatus,
} from "@nirman/shared";
import type { LeadRow } from "@nirman/database";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { LeadFormModal } from "@/components/leads/lead-form-modal";
import { ImportLeadsModal } from "@/components/leads/import-leads-modal";
import { LeadHistoryModal } from "@/components/leads/lead-history-modal";

interface LeadsWorkspaceProps {
  initialLeads: LeadRow[];
  supabaseConfigured: boolean;
}

function getLeadStatusVariant(status: LeadStatus) {
  switch (status) {
    case "interested":
      return "success";
    case "follow_up":
    case "callback_requested":
      return "default";
    case "opted_out":
    case "not_interested":
    case "wrong_number":
      return "danger";
    default:
      return "secondary";
  }
}

function getConsentVariant(status?: ConsentStatus | null) {
  switch (status) {
    case "verified":
      return "success";
    case "denied":
    case "revoked":
      return "danger";
    default:
      return "warning";
  }
}

export function LeadsWorkspace({
  initialLeads,
  supabaseConfigured,
}: LeadsWorkspaceProps) {
  const [leads, setLeads] = React.useState<LeadRow[]>(initialLeads);
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [cityFilter, setCityFilter] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingLead, setEditingLead] = React.useState<LeadRow | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [historyLeadId, setHistoryLeadId] = React.useState<string | null>(null);

  const distinctCities = React.useMemo(() => {
    const cities = new Set<string>();
    for (const l of leads) {
      if (l.city) cities.add(l.city);
    }
    return Array.from(cities).sort((a, b) => a.localeCompare(b));
  }, [leads]);

  const refreshLeads = React.useCallback(
    async (opts?: { category?: string; city?: string; search?: string }) => {
      if (!supabaseConfigured) return;
      setLoading(true);
      try {
        const params = new URLSearchParams();
        const cat = opts?.category ?? categoryFilter;
        const cty = opts?.city ?? cityFilter;
        const q = opts?.search ?? searchQuery;
        if (cat && cat !== "all") params.set("category", cat);
        if (cty && cty !== "all") params.set("city", cty);
        if (q.trim()) params.set("search", q.trim());

        const res = await fetch(`/api/leads?${params.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        setLeads(data.leads ?? []);
      } finally {
        setLoading(false);
      }
    },
    [supabaseConfigured, categoryFilter, cityFilter, searchQuery]
  );

  React.useEffect(() => {
    const timer = setTimeout(() => {
      refreshLeads();
    }, 220);
    return () => clearTimeout(timer);
  }, [categoryFilter, cityFilter, searchQuery, refreshLeads]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Leads Management
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage shopkeeper profiles, custom sales instructions, consent evidence, and DNC suppression.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            onClick={() => setImportOpen(true)}
            disabled={!supabaseConfigured}
          >
            <Upload className="h-4 w-4" />
            Import CSV / Excel
          </Button>
          <Button
            onClick={() => {
              setEditingLead(null);
              setFormOpen(true);
            }}
            disabled={!supabaseConfigured}
          >
            <Plus className="h-4 w-4" />
            Add Lead
          </Button>
        </div>
      </div>

      {!supabaseConfigured ? (
        <Card className="border-amber-500/35 bg-amber-500/5">
          <CardContent className="flex items-center gap-3 p-4 text-xs text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Configure Supabase credentials in <code>apps/web/.env.local</code> to create,
              import, and persist leads.
            </span>
          </CardContent>
        </Card>
      ) : null}

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search phone number, shop name, or owner..."
              className="pl-9"
            />
          </div>

          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {SHOP_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {SHOP_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </Select>

          <Select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by city"
          >
            <option value="all">All Cities</option>
            {distinctCities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800/80 bg-[#0b1120] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Shop & Owner</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Lead Status</th>
                <th className="px-4 py-3">Consent</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading && leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Loading leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No leads match your current filter. Add a shop lead or import a CSV/Excel sheet.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => {
                  const consentStatus = lead.latest_consent?.consent_status ?? "pending";
                  return (
                    <tr
                      key={lead.id}
                      className="transition-colors hover:bg-[#131d33]/60"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{lead.shop_name}</p>
                        <p className="text-xs text-slate-400">
                          {lead.shopkeeper_name || "Owner name not set"}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-200">
                        {lead.phone_e164}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        {SHOP_CATEGORY_LABELS[lead.shop_category]}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">{lead.city}</td>
                      <td className="px-4 py-3">
                        <Badge variant={getLeadStatusVariant(lead.lead_status)}>
                          {lead.opted_out ? (
                            <>
                              <ShieldBan className="h-3 w-3" />
                              Opted Out
                            </>
                          ) : (
                            LEAD_STATUS_LABELS[lead.lead_status]
                          )}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={getConsentVariant(consentStatus)}>
                          {consentStatus === "verified" ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : null}
                          {CONSENT_STATUS_LABELS[consentStatus]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingLead(lead);
                              setFormOpen(true);
                            }}
                            title="Edit shop information"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setHistoryLeadId(lead.id)}
                            title="View history & consent"
                          >
                            <History className="h-3.5 w-3.5" />
                            History
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <LeadFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => refreshLeads()}
        editingLead={editingLead}
      />

      <ImportLeadsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => refreshLeads()}
      />

      <LeadHistoryModal
        leadId={historyLeadId}
        onClose={() => setHistoryLeadId(null)}
        onUpdated={() => refreshLeads()}
      />
    </div>
  );
}
