"use client";

import * as React from "react";
import { ShieldBan, CheckCircle2, Clock } from "lucide-react";
import {
  CONSENT_STATUSES,
  CONSENT_STATUS_LABELS,
  SHOP_CATEGORY_LABELS,
  type ConsentStatus,
} from "@nirman/shared";
import type { CallConsentRow, LeadRow, LeadTimelineEvent } from "@nirman/database";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";

interface LeadHistoryModalProps {
  leadId: string | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function LeadHistoryModal({
  leadId,
  onClose,
  onUpdated,
}: LeadHistoryModalProps) {
  const [loading, setLoading] = React.useState(false);
  const [lead, setLead] = React.useState<LeadRow | null>(null);
  const [consents, setConsents] = React.useState<CallConsentRow[]>([]);
  const [inDoNotCall, setInDoNotCall] = React.useState(false);
  const [timeline, setTimeline] = React.useState<LeadTimelineEvent[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const [consentStatus, setConsentStatus] = React.useState<ConsentStatus>("verified");
  const [consentSource, setConsentSource] = React.useState("manual_verification");
  const [consentEvidence, setConsentEvidence] = React.useState("");
  const [optOutReason, setOptOutReason] = React.useState("Shopkeeper requested no calls");
  const [submitting, setSubmitting] = React.useState(false);

  const loadHistory = React.useCallback(async () => {
    if (!leadId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${leadId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load lead history");
      setLead(data.lead);
      setConsents(data.consents ?? []);
      setInDoNotCall(Boolean(data.inDoNotCall));
      setTimeline(data.timeline ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load history");
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  React.useEffect(() => {
    if (leadId) {
      loadHistory();
    }
  }, [leadId, loadHistory]);

  async function handleSaveConsent(e: React.FormEvent) {
    e.preventDefault();
    if (!leadId) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${leadId}/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consent_status: consentStatus,
          consent_source: consentSource,
          consent_evidence: consentEvidence,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record consent");
      setConsentEvidence("");
      await loadHistory();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save consent");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOptOut() {
    if (!leadId) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${leadId}/opt-out`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: optOutReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to opt out lead");
      await loadHistory();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to opt out lead");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={Boolean(leadId)}
      onClose={onClose}
      title={lead ? `${lead.shop_name} — History & Compliance` : "Lead History"}
      description={
        lead
          ? `${SHOP_CATEGORY_LABELS[lead.shop_category]} • ${lead.city} • ${lead.phone_e164}`
          : undefined
      }
      maxWidthClass="max-w-3xl"
    >
      {loading ? (
        <p className="py-8 text-center text-sm text-slate-400">Loading lead record...</p>
      ) : lead ? (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-xl border border-slate-800 bg-[#070b14] p-4 text-xs sm:grid-cols-2">
            <div>
              <span className="text-slate-500">Shopkeeper</span>
              <p className="mt-0.5 font-medium text-slate-200">
                {lead.shopkeeper_name || "Not provided"}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Current Website / Social</span>
              <p className="mt-0.5 font-medium text-slate-200">
                {lead.current_online_status || "Not specified"}
              </p>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Custom Pitch Instructions</span>
              <p className="mt-0.5 text-slate-300">
                {lead.custom_pitch_instructions || "Using category default pitch"}
              </p>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Badge variant={lead.opted_out || inDoNotCall ? "danger" : "success"}>
                {lead.opted_out || inDoNotCall ? "Do-Not-Call Active" : "Not on DNC List"}
              </Badge>
              <Badge variant="default">
                Latest Consent:{" "}
                {consents[0]
                  ? CONSENT_STATUS_LABELS[consents[0].consent_status]
                  : "Pending"}
              </Badge>
            </div>
          </div>

          {/* Record Consent */}
          <form
            onSubmit={handleSaveConsent}
            className="space-y-3 rounded-xl border border-slate-800 bg-[#070b14] p-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e8c967]">
              <CheckCircle2 className="h-4 w-4" />
              Update Calling Consent Evidence
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                value={consentStatus}
                onChange={(e) => setConsentStatus(e.target.value as ConsentStatus)}
              >
                {CONSENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {CONSENT_STATUS_LABELS[st]}
                  </option>
                ))}
              </Select>
              <Input
                value={consentSource}
                onChange={(e) => setConsentSource(e.target.value)}
                placeholder="Consent source"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={consentEvidence}
                onChange={(e) => setConsentEvidence(e.target.value)}
                placeholder="Evidence note (required for Verified consent)"
              />
              <Button type="submit" disabled={submitting} className="shrink-0">
                Save Consent
              </Button>
            </div>
          </form>

          {/* Opt-Out Action */}
          {!lead.opted_out ? (
            <div className="flex flex-col gap-2 rounded-xl border border-red-500/25 bg-red-500/5 p-4 sm:flex-row sm:items-center">
              <Input
                value={optOutReason}
                onChange={(e) => setOptOutReason(e.target.value)}
                placeholder="Opt-out / DNC reason"
              />
              <Button
                type="button"
                variant="destructive"
                disabled={submitting}
                onClick={handleOptOut}
                className="shrink-0"
              >
                <ShieldBan className="h-4 w-4" />
                Mark Opted Out (DNC)
              </Button>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          ) : null}

          {/* Timeline */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Lead Activity Timeline
            </h3>
            {timeline.length === 0 ? (
              <p className="text-xs text-slate-500">No events recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {timeline.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-800/80 bg-[#070b14] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4af37]" />
                      <div>
                        <p className="font-medium text-slate-200">{ev.title}</p>
                        {ev.details ? (
                          <p className="mt-0.5 text-slate-400">{ev.details}</p>
                        ) : null}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-500">
                      {new Date(ev.timestamp).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="py-8 text-center text-sm text-red-300">
          {error ?? "Lead record could not be loaded."}
        </p>
      )}
    </Modal>
  );
}
