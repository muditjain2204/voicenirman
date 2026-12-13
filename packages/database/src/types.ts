import type { ConsentStatus, LeadStatus, ShopCategory } from "@nirman/shared";

export interface LeadRow {
  id: string;
  business_id: string;
  owner_user_id: string;
  shopkeeper_name: string | null;
  phone_raw: string;
  phone_e164: string;
  shop_name: string;
  shop_category: ShopCategory;
  city: string;
  shop_info: string | null;
  current_online_status: string | null;
  custom_pitch_instructions: string | null;
  lead_status: LeadStatus;
  opted_out: boolean;
  opted_out_at: string | null;
  created_at: string;
  updated_at: string;
  latest_consent?: CallConsentRow | null;
}

export interface CallConsentRow {
  id: string;
  lead_id: string;
  consent_status: ConsentStatus;
  consent_source: string | null;
  consent_evidence: string | null;
  captured_by: string | null;
  captured_at: string;
  revoked_at: string | null;
  created_at: string;
}

export interface DoNotCallRow {
  id: string;
  phone_e164: string;
  lead_id: string | null;
  reason: string;
  source: "manual" | "verbal_opt_out" | "dnd_scrub" | "compliance_admin";
  added_by: string | null;
  created_at: string;
}

export interface LeadTimelineEvent {
  id: string;
  type: "lead_created" | "consent_updated" | "opted_out" | "call_session" | "follow_up";
  title: string;
  details: string | null;
  timestamp: string;
}

export interface OverviewMetrics {
  totalLeads: number;
  callsAttempted: number;
  callsCompleted: number;
  interestedLeads: number;
  followUpsRequired: number;
  meetingsRequested: number;
  optedOutLeads: number;
}
