import { isSupabaseConfigured } from "@nirman/shared";
import type {
  CallConsentRow,
  LeadRow,
  LeadTimelineEvent,
  OverviewMetrics,
} from "@nirman/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface WorkspaceContext {
  configured: boolean;
  user: { id: string; email: string } | null;
  business: { id: string; name: string; website_url: string } | null;
}

export async function getWorkspaceContext(): Promise<WorkspaceContext> {
  if (!isSupabaseConfigured()) {
    return { configured: false, user: null, business: null };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { configured: false, user: null, business: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { configured: true, user: null, business: null };
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id, name, website_url")
    .eq("owner_user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return {
    configured: true,
    user: { id: user.id, email: user.email ?? "" },
    business: business ?? null,
  };
}

export async function fetchOverviewMetrics(businessId: string): Promise<OverviewMetrics> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      totalLeads: 0,
      callsAttempted: 0,
      callsCompleted: 0,
      interestedLeads: 0,
      followUpsRequired: 0,
      meetingsRequested: 0,
      optedOutLeads: 0,
    };
  }

  const [
    totalLeadsRes,
    interestedRes,
    followUpsRes,
    optedOutRes,
    callsAttemptedRes,
    callsCompletedRes,
    meetingsRes,
  ] = await Promise.all([
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId),
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId)
      .eq("lead_status", "interested"),
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId)
      .in("lead_status", ["follow_up", "callback_requested"]),
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId)
      .eq("opted_out", true),
    supabase
      .from("call_sessions")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId)
      .neq("status", "blocked"),
    supabase
      .from("call_sessions")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId)
      .eq("status", "completed"),
    supabase
      .from("call_summaries")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId)
      .eq("meeting_requested", true),
  ]);

  return {
    totalLeads: totalLeadsRes.count ?? 0,
    callsAttempted: callsAttemptedRes.count ?? 0,
    callsCompleted: callsCompletedRes.count ?? 0,
    interestedLeads: interestedRes.count ?? 0,
    followUpsRequired: followUpsRes.count ?? 0,
    meetingsRequested: meetingsRes.count ?? 0,
    optedOutLeads: optedOutRes.count ?? 0,
  };
}

export interface LeadFilters {
  category?: string;
  city?: string;
  search?: string;
}

export async function fetchLeads(
  businessId: string,
  filters: LeadFilters = {}
): Promise<LeadRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  let query = supabase
    .from("leads")
    .select("*")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false });

  if (filters.category && filters.category !== "all") {
    query = query.eq("shop_category", filters.category);
  }
  if (filters.city && filters.city !== "all") {
    query = query.ilike("city", `%${filters.city.trim()}%`);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    query = query.or(
      `phone_e164.ilike.%${q}%,phone_raw.ilike.%${q}%,shop_name.ilike.%${q}%,shopkeeper_name.ilike.%${q}%`
    );
  }

  const { data: leads, error } = await query.limit(250);
  if (error || !leads) return [];

  const leadIds = leads.map((l) => l.id as string);
  const consentByLead = new Map<string, CallConsentRow>();

  if (leadIds.length > 0) {
    const { data: consents } = await supabase
      .from("call_consents")
      .select("*")
      .in("lead_id", leadIds)
      .order("captured_at", { ascending: false });

    if (consents) {
      for (const row of consents as CallConsentRow[]) {
        if (!consentByLead.has(row.lead_id)) {
          consentByLead.set(row.lead_id, row);
        }
      }
    }
  }

  return (leads as LeadRow[]).map((lead) => ({
    ...lead,
    latest_consent: consentByLead.get(lead.id) ?? null,
  }));
}

export async function fetchLeadHistory(
  businessId: string,
  leadId: string
): Promise<{
  lead: LeadRow | null;
  consents: CallConsentRow[];
  inDoNotCall: boolean;
  timeline: LeadTimelineEvent[];
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { lead: null, consents: [], inDoNotCall: false, timeline: [] };
  }

  const { data: lead } = await supabase
    .from("leads")
    .select("*")
    .eq("business_id", businessId)
    .eq("id", leadId)
    .maybeSingle();

  if (!lead) {
    return { lead: null, consents: [], inDoNotCall: false, timeline: [] };
  }

  const [consentsRes, dncRes, callsRes, followUpsRes] = await Promise.all([
    supabase
      .from("call_consents")
      .select("*")
      .eq("lead_id", leadId)
      .order("captured_at", { ascending: false }),
    supabase
      .from("do_not_call")
      .select("id")
      .eq("business_id", businessId)
      .eq("phone_e164", lead.phone_e164)
      .maybeSingle(),
    supabase
      .from("call_sessions")
      .select("id, call_mode, status, duration_seconds, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false }),
    supabase
      .from("follow_ups")
      .select("id, follow_up_type, status, scheduled_for, notes, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false }),
  ]);

  const consents = (consentsRes.data ?? []) as CallConsentRow[];
  const timeline: LeadTimelineEvent[] = [
    {
      id: `created-${lead.id}`,
      type: "lead_created",
      title: "Lead record added",
      details: `${lead.shop_name} (${lead.city})`,
      timestamp: lead.created_at,
    },
  ];

  for (const consent of consents) {
    timeline.push({
      id: `consent-${consent.id}`,
      type: "consent_updated",
      title: `Consent: ${consent.consent_status}`,
      details: consent.consent_evidence ?? consent.consent_source ?? null,
      timestamp: consent.captured_at,
    });
  }

  if (lead.opted_out && lead.opted_out_at) {
    timeline.push({
      id: `optout-${lead.id}`,
      type: "opted_out",
      title: "Lead opted out (DNC)",
      details: "Suppressed from future calling.",
      timestamp: lead.opted_out_at,
    });
  }

  for (const call of callsRes.data ?? []) {
    timeline.push({
      id: `call-${call.id}`,
      type: "call_session",
      title: `Call (${call.call_mode}) — ${call.status}`,
      details: `Duration: ${call.duration_seconds}s`,
      timestamp: call.created_at,
    });
  }

  for (const fu of followUpsRes.data ?? []) {
    timeline.push({
      id: `fu-${fu.id}`,
      type: "follow_up",
      title: `Follow-up (${fu.follow_up_type}) — ${fu.status}`,
      details: fu.notes ?? null,
      timestamp: fu.created_at,
    });
  }

  timeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return {
    lead: {
      ...(lead as LeadRow),
      latest_consent: consents[0] ?? null,
    },
    consents,
    inDoNotCall: Boolean(dncRes.data),
    timeline,
  };
}
