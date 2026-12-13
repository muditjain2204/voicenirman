-- =============================================================================
-- Nirman Studio AI Voice Calling Platform — Migration 0001: Core Schema
-- Covers all 12 core tables + audit_logs, triggers, constraints, and indexes.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. users (operator profiles linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'operator' CHECK (role IN ('admin', 'operator')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. businesses (agency / workspace profile, e.g., Nirman Studio)
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Nirman Studio',
  website_url TEXT NOT NULL DEFAULT 'https://nirmanstudio.app',
  country TEXT NOT NULL DEFAULT 'India',
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_businesses_owner ON public.businesses(owner_user_id);

CREATE TRIGGER trg_businesses_updated_at
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. leads (shopkeeper & SMB prospects)
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  shopkeeper_name TEXT,
  phone_raw TEXT NOT NULL,
  phone_e164 TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  shop_category TEXT NOT NULL CHECK (
    shop_category IN (
      'saree_shop',
      'tailor_shop',
      'furniture_showroom',
      'readymade_clothing',
      'crockery_shop',
      'gift_shop',
      'restaurant',
      'bike_rental',
      'jewellery_shop',
      'local_retailer',
      'other'
    )
  ),
  city TEXT NOT NULL,
  shop_info TEXT,
  current_online_status TEXT,
  custom_pitch_instructions TEXT,
  lead_status TEXT NOT NULL DEFAULT 'new' CHECK (
    lead_status IN (
      'new',
      'contacted',
      'interested',
      'follow_up',
      'callback_requested',
      'not_interested',
      'wrong_number',
      'no_answer',
      'opted_out'
    )
  ),
  opted_out BOOLEAN NOT NULL DEFAULT FALSE,
  opted_out_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_leads_business_phone UNIQUE (business_id, phone_e164)
);

CREATE INDEX IF NOT EXISTS idx_leads_business_category ON public.leads(business_id, shop_category);
CREATE INDEX IF NOT EXISTS idx_leads_business_city ON public.leads(business_id, city);
CREATE INDEX IF NOT EXISTS idx_leads_business_status ON public.leads(business_id, lead_status);
CREATE INDEX IF NOT EXISTS idx_leads_phone_e164 ON public.leads(phone_e164);

CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. call_consents (consent tracking & evidence per lead)
CREATE TABLE IF NOT EXISTS public.call_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  consent_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    consent_status IN ('pending', 'verified', 'denied', 'revoked')
  ),
  consent_source TEXT,
  consent_evidence TEXT,
  captured_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_call_consents_lead ON public.call_consents(lead_id, captured_at DESC);

CREATE TRIGGER trg_call_consents_updated_at
  BEFORE UPDATE ON public.call_consents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. do_not_call (suppression list)
CREATE TABLE IF NOT EXISTS public.do_not_call (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  phone_e164 TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT 'Requested no further calls',
  source TEXT NOT NULL DEFAULT 'manual' CHECK (
    source IN ('manual', 'verbal_opt_out', 'dnd_scrub', 'compliance_admin')
  ),
  added_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_dnc_business_phone UNIQUE (business_id, phone_e164)
);

CREATE INDEX IF NOT EXISTS idx_dnc_phone ON public.do_not_call(phone_e164);

-- Sync opt-out changes from leads -> do_not_call automatically
CREATE OR REPLACE FUNCTION public.sync_lead_opt_out_to_dnc()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.opted_out = TRUE AND (OLD.opted_out IS DISTINCT FROM TRUE) THEN
    NEW.lead_status = 'opted_out';
    NEW.opted_out_at = COALESCE(NEW.opted_out_at, NOW());

    INSERT INTO public.do_not_call (business_id, lead_id, phone_e164, reason, source, added_by)
    VALUES (NEW.business_id, NEW.id, NEW.phone_e164, 'Lead marked opted out', 'manual', NEW.owner_user_id)
    ON CONFLICT (business_id, phone_e164) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_leads_opt_out_sync
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.sync_lead_opt_out_to_dnc();

-- 6. call_sessions (browser simulation vs live telephony call records)
CREATE TABLE IF NOT EXISTS public.call_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  initiated_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  call_mode TEXT NOT NULL CHECK (call_mode IN ('browser_simulation', 'exotel_live')),
  telephony_provider TEXT NOT NULL DEFAULT 'mock' CHECK (telephony_provider IN ('mock', 'exotel', 'browser')),
  ai_provider TEXT NOT NULL DEFAULT 'gemini_live' CHECK (ai_provider IN ('gemini_live', 'openai_realtime')),
  provider_call_sid TEXT,
  provider_stream_sid TEXT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'ringing', 'active', 'completed', 'failed', 'cancelled', 'blocked')
  ),
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  recording_consented BOOLEAN NOT NULL DEFAULT FALSE,
  recording_url TEXT,
  failure_reason TEXT,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_call_sessions_business_created ON public.call_sessions(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_sessions_lead ON public.call_sessions(lead_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_sessions_provider_sid ON public.call_sessions(provider_call_sid);

CREATE TRIGGER trg_call_sessions_updated_at
  BEFORE UPDATE ON public.call_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. call_transcripts (turn-by-turn speech transcripts)
CREATE TABLE IF NOT EXISTS public.call_transcripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  call_session_id UUID NOT NULL REFERENCES public.call_sessions(id) ON DELETE CASCADE,
  speaker TEXT NOT NULL CHECK (speaker IN ('agent', 'shopkeeper', 'system')),
  content TEXT NOT NULL,
  language_tag TEXT,
  offset_ms INTEGER NOT NULL DEFAULT 0 CHECK (offset_ms >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_call_transcripts_session ON public.call_transcripts(call_session_id, offset_ms ASC, created_at ASC);

-- 8. call_summaries (validated structured post-call AI analytics)
CREATE TABLE IF NOT EXISTS public.call_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  call_session_id UUID NOT NULL UNIQUE REFERENCES public.call_sessions(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  lead_status TEXT NOT NULL CHECK (
    lead_status IN (
      'interested',
      'not_interested',
      'follow_up',
      'callback_requested',
      'wrong_number',
      'no_answer',
      'opted_out'
    )
  ),
  shop_category TEXT NOT NULL,
  preferred_language TEXT NOT NULL,
  interest_level TEXT NOT NULL CHECK (interest_level IN ('high', 'medium', 'low')),
  main_objection TEXT NOT NULL DEFAULT '',
  services_interested_in JSONB NOT NULL DEFAULT '[]'::jsonb,
  meeting_requested BOOLEAN NOT NULL DEFAULT FALSE,
  callback_requested BOOLEAN NOT NULL DEFAULT FALSE,
  callback_time TIMESTAMPTZ,
  conversation_summary TEXT NOT NULL,
  next_action TEXT NOT NULL,
  raw_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_call_summaries_lead ON public.call_summaries(lead_id, created_at DESC);

CREATE TRIGGER trg_call_summaries_updated_at
  BEFORE UPDATE ON public.call_summaries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. follow_ups (meetings & callbacks)
CREATE TABLE IF NOT EXISTS public.follow_ups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  call_session_id UUID REFERENCES public.call_sessions(id) ON DELETE SET NULL,
  follow_up_type TEXT NOT NULL DEFAULT 'callback' CHECK (follow_up_type IN ('callback', 'meeting', 'whatsapp_info')),
  scheduled_for TIMESTAMPTZ,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'missed', 'cancelled')),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_follow_ups_business_status ON public.follow_ups(business_id, status, scheduled_for);

CREATE TRIGGER trg_follow_ups_updated_at
  BEFORE UPDATE ON public.follow_ups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. knowledge_base (editable Nirman Studio knowledge modules)
CREATE TABLE IF NOT EXISTS public.knowledge_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL CHECK (
    entry_type IN ('company_info', 'service', 'pricing', 'faq', 'objection', 'case_study', 'portfolio_link')
  ),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_base_business_type ON public.knowledge_base(business_id, entry_type, is_active);

CREATE TRIGGER trg_knowledge_base_updated_at
  BEFORE UPDATE ON public.knowledge_base
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. pitch_templates (category-specific sales scripts)
CREATE TABLE IF NOT EXISTS public.pitch_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  shop_category TEXT NOT NULL,
  title TEXT NOT NULL,
  opening_hook TEXT NOT NULL,
  key_benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  sample_pitch TEXT NOT NULL,
  objection_tips TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_pitch_templates_business_category UNIQUE (business_id, shop_category)
);

CREATE TRIGGER trg_pitch_templates_updated_at
  BEFORE UPDATE ON public.pitch_templates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. agent_settings (AI voice config & server-encrypted secret overrides)
CREATE TABLE IF NOT EXISTS public.agent_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL UNIQUE REFERENCES public.businesses(id) ON DELETE CASCADE,
  ai_provider TEXT NOT NULL DEFAULT 'gemini_live' CHECK (ai_provider IN ('gemini_live', 'openai_realtime')),
  gemini_model TEXT NOT NULL DEFAULT 'gemini-2.5-flash-native-audio-preview',
  voice_name TEXT NOT NULL DEFAULT 'Aoede',
  language_preference TEXT NOT NULL DEFAULT 'hinglish_hindi_english',
  speaking_speed TEXT NOT NULL DEFAULT 'medium' CHECK (speaking_speed IN ('slow', 'medium', 'fast')),
  greeting_text TEXT NOT NULL DEFAULT 'Namaste ji! Main Nirman Studio ki AI assistant bol rahi hoon. Kya main shop ke owner ya manager se baat kar sakti hoon?',
  max_call_duration_seconds INTEGER NOT NULL DEFAULT 360 CHECK (max_call_duration_seconds BETWEEN 60 AND 900),
  system_instructions TEXT,
  -- AES-256-GCM encrypted server-side overrides (never exposed to browser)
  encrypted_gemini_api_key TEXT,
  encrypted_exotel_api_key TEXT,
  encrypted_exotel_api_token TEXT,
  exotel_account_sid TEXT,
  exotel_exophone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_agent_settings_updated_at
  BEFORE UPDATE ON public.agent_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 13. audit_logs (compliance & security audit trail)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_business_created ON public.audit_logs(business_id, created_at DESC);

-- Provision public.users + default Nirman Studio workspace on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_business_id UUID;
BEGIN
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    'admin'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.businesses (owner_user_id, name, website_url, country)
  VALUES (NEW.id, 'Nirman Studio', 'https://nirmanstudio.app', 'India')
  RETURNING id INTO v_business_id;

  INSERT INTO public.agent_settings (business_id)
  VALUES (v_business_id)
  ON CONFLICT (business_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
