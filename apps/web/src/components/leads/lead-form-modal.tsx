"use client";

import * as React from "react";
import {
  CONSENT_STATUSES,
  CONSENT_STATUS_LABELS,
  SHOP_CATEGORIES,
  SHOP_CATEGORY_LABELS,
  type ConsentStatus,
  type ShopCategory,
} from "@nirman/shared";
import type { LeadRow } from "@nirman/database";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editingLead?: LeadRow | null;
}

export function LeadFormModal({
  open,
  onClose,
  onSaved,
  editingLead,
}: LeadFormModalProps) {
  const isEdit = Boolean(editingLead);

  const [shopName, setShopName] = React.useState("");
  const [shopkeeperName, setShopkeeperName] = React.useState("");
  const [phoneRaw, setPhoneRaw] = React.useState("");
  const [shopCategory, setShopCategory] = React.useState<ShopCategory>("saree_shop");
  const [city, setCity] = React.useState("");
  const [shopInfo, setShopInfo] = React.useState("");
  const [currentOnlineStatus, setCurrentOnlineStatus] = React.useState("");
  const [customPitch, setCustomPitch] = React.useState("");
  const [consentStatus, setConsentStatus] = React.useState<ConsentStatus>("pending");
  const [consentSource, setConsentSource] = React.useState("");
  const [consentEvidence, setConsentEvidence] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingLead) {
      setShopName(editingLead.shop_name);
      setShopkeeperName(editingLead.shopkeeper_name ?? "");
      setPhoneRaw(editingLead.phone_e164 || editingLead.phone_raw);
      setShopCategory(editingLead.shop_category);
      setCity(editingLead.city);
      setShopInfo(editingLead.shop_info ?? "");
      setCurrentOnlineStatus(editingLead.current_online_status ?? "");
      setCustomPitch(editingLead.custom_pitch_instructions ?? "");
      setConsentStatus(editingLead.latest_consent?.consent_status ?? "pending");
      setConsentSource(editingLead.latest_consent?.consent_source ?? "");
      setConsentEvidence(editingLead.latest_consent?.consent_evidence ?? "");
    } else {
      setShopName("");
      setShopkeeperName("");
      setPhoneRaw("");
      setShopCategory("saree_shop");
      setCity("");
      setShopInfo("");
      setCurrentOnlineStatus("");
      setCustomPitch("");
      setConsentStatus("pending");
      setConsentSource("inbound_inquiry");
      setConsentEvidence("");
    }
  }, [open, editingLead]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      if (consentStatus === "verified" && !consentEvidence.trim()) {
        throw new Error(
          "Please add supporting consent evidence before marking consent as Verified."
        );
      }

      const payload = {
        shop_name: shopName,
        shopkeeper_name: shopkeeperName || null,
        phone_raw: phoneRaw,
        shop_category: shopCategory,
        city,
        shop_info: shopInfo || null,
        current_online_status: currentOnlineStatus || null,
        custom_pitch_instructions: customPitch || null,
        ...(isEdit
          ? {}
          : {
              consent_status: consentStatus,
              consent_source: consentSource || null,
              consent_evidence: consentEvidence || null,
            }),
      };

      const res = await fetch(
        isEdit ? `/api/leads/${editingLead!.id}` : "/api/leads",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save lead.");
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save lead.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Lead Details" : "Add New Shop Lead"}
      description={
        isEdit
          ? "Update shop metadata, online presence notes, and custom AI pitch instructions."
          : "Add an SMB lead with normalized Indian/E.164 phone and consent evidence."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Shop Name *</label>
            <Input
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Banarasi Heritage Sarees"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Shopkeeper Name (Optional)
            </label>
            <Input
              value={shopkeeperName}
              onChange={(e) => setShopkeeperName(e.target.value)}
              placeholder="e.g. Rajesh Agarwal"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Phone Number *</label>
            <Input
              required
              value={phoneRaw}
              onChange={(e) => setPhoneRaw(e.target.value)}
              placeholder="e.g. 9876543210 or +919876543210"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Category *</label>
            <Select
              value={shopCategory}
              onChange={(e) => setShopCategory(e.target.value as ShopCategory)}
            >
              {SHOP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {SHOP_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">City / Location *</label>
            <Input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Jaipur, Johari Bazaar"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Current Website / Social Status
            </label>
            <Input
              value={currentOnlineStatus}
              onChange={(e) => setCurrentOnlineStatus(e.target.value)}
              placeholder="e.g. No website, inactive Instagram page"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Shop Information</label>
          <Textarea
            value={shopInfo}
            onChange={(e) => setShopInfo(e.target.value)}
            placeholder="Specializes in bridal Banarasi & silk sarees; 20-year local reputation."
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">
            Custom Pitch Instructions
          </label>
          <Textarea
            value={customPitch}
            onChange={(e) => setCustomPitch(e.target.value)}
            placeholder="Focus on bridal saree catalogue + WhatsApp enquiry button for outstation buyers."
          />
        </div>

        {!isEdit ? (
          <div className="space-y-3 rounded-xl border border-slate-800 bg-[#070b14] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#e8c967]">
              Calling Consent Record
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Consent Status</label>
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
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Consent Source</label>
                <Input
                  value={consentSource}
                  onChange={(e) => setConsentSource(e.target.value)}
                  placeholder="e.g. website_form, whatsapp_optin, referral"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                Supporting Consent Evidence
              </label>
              <Input
                value={consentEvidence}
                onChange={(e) => setConsentEvidence(e.target.value)}
                placeholder="e.g. WhatsApp opt-in message on 12 Dec or enquiry form ref #402"
              />
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Update Lead" : "Save Lead"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
