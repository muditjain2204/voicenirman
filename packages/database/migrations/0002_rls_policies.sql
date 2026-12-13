-- =============================================================================
-- Nirman Studio AI Voice Calling Platform — Migration 0002: Row Level Security
-- =============================================================================

-- Helper function checking if current user owns the business
CREATE OR REPLACE FUNCTION public.user_owns_business(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.businesses b
    WHERE b.id = target_business_id
      AND b.owner_user_id = auth.uid()
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.do_not_call ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_transcripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pitch_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. users
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- 2. businesses
CREATE POLICY "businesses_all_own" ON public.businesses
  FOR ALL USING (auth.uid() = owner_user_id) WITH CHECK (auth.uid() = owner_user_id);

-- 3. leads
CREATE POLICY "leads_all_own_business" ON public.leads
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id) AND owner_user_id = auth.uid());

-- 4. call_consents
CREATE POLICY "call_consents_all_own_business" ON public.call_consents
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 5. do_not_call
CREATE POLICY "do_not_call_all_own_business" ON public.do_not_call
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 6. call_sessions
CREATE POLICY "call_sessions_all_own_business" ON public.call_sessions
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 7. call_transcripts
CREATE POLICY "call_transcripts_all_own_business" ON public.call_transcripts
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 8. call_summaries
CREATE POLICY "call_summaries_all_own_business" ON public.call_summaries
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 9. follow_ups
CREATE POLICY "follow_ups_all_own_business" ON public.follow_ups
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 10. knowledge_base
CREATE POLICY "knowledge_base_all_own_business" ON public.knowledge_base
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 11. pitch_templates
CREATE POLICY "pitch_templates_all_own_business" ON public.pitch_templates
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 12. agent_settings
CREATE POLICY "agent_settings_all_own_business" ON public.agent_settings
  FOR ALL
  USING (public.user_owns_business(business_id))
  WITH CHECK (public.user_owns_business(business_id));

-- 13. audit_logs (append-only for owner; no client deletes/updates)
CREATE POLICY "audit_logs_select_own_business" ON public.audit_logs
  FOR SELECT USING (public.user_owns_business(business_id));
CREATE POLICY "audit_logs_insert_own_business" ON public.audit_logs
  FOR INSERT WITH CHECK (public.user_owns_business(business_id));
