# Nirman Studio — Phased Implementation Roadmap

> **Current Gate**: Architecture & Planning Approval.
> No application code, fake working features, or paid telephony integrations will be implemented until you review and approve the architecture, folder structure, dependencies, credentials, blockers, and cost plan.

---

## 1. Environment Inspection Summary

Verified local workspace (`/home/mudit/voicenirman`) and toolchain:
- **Node.js**: `v22.22.3` (native `fetch`, WebCrypto, ESM/TypeScript support)
- **Package Managers**: `npm 10.9.8`, `pnpm 11.4.0`, `bun 1.3.14` (recommended: **npm** or **pnpm** workspaces for deterministic Next.js + Vercel + Node.js Voice Gateway builds)
- **Git**: `2.43.0` (workspace is **not yet initialized** as a git repository — `git init` will be run at the start of Phase 1 implementation)
- **Existing Files**: `prompt.md` and `.waylog/` only.

---

## 2. Core Dependencies Plan

### Frontend & Dashboard (`apps/web`)
- `next` (App Router, latest 15.x)
- `react`, `react-dom`
- `typescript`, `@types/node`, `@types/react`, `@types/react-dom`
- `tailwindcss`, `@tailwindcss/postcss`, `tailwind-merge`, `clsx`, `class-variance-authority`
- Shadcn UI primitives (`@radix-ui/*` via `shadcn` CLI) + `lucide-react`
- `@supabase/supabase-js`, `@supabase/ssr`
- `zod` (request/response & analytics validation)
- `papaparse` + `@types/papaparse` (CSV import parsing) and `xlsx` or `exceljs` (Excel `.xlsx` import, evaluated for security/size at Phase 1)

### Persistent Voice Gateway (`apps/voice-gateway` & `packages/ai-provider`)
- `@google/genai` (official Google Gen AI SDK for Gemini Live `BidiGenerateContent` + post-call analysis)
- `ws`, `@types/ws` (WebSocket server for `/ws/browser` and `/ws/exotel`)
- `tsx` (development runner) / `tsup` or `tsc` (production build)
- `zod`, `@supabase/supabase-js`

### Telephony, Sales Knowledge & Testing
- `vitest` (unit + integration tests across packages)
- `@playwright/test` (end-to-end dashboard & auth smoke tests in Phase 7)

---

## 3. Phased Delivery Plan

### Phase 0 — Architecture, Planning & Repo Setup (Current Phase)
- **Deliverables**:
  - `docs/ARCHITECTURE.md`
  - `docs/IMPLEMENTATION.md`
  - `.env.example`
- **Approval Gate**: User signs off on architecture, stack, costs, and blockers before scaffolding code.

### Phase 1 — Dashboard UI, Auth, Database Schema & Lead Management
- **Scope**:
  - Initialize Git repo, TypeScript monorepo workspaces (`apps/web`, `packages/database`, `packages/shared`), `.gitignore`.
  - Set up Next.js App Router + Tailwind CSS + Shadcn UI with Nirman Studio dark navy/black + white + gold theme.
  - Create Supabase SQL migrations for all 12 tables (`users`, `businesses`, `leads`, `call_consents`, `do_not_call`, `call_sessions`, `call_transcripts`, `call_summaries`, `follow_ups`, `knowledge_base`, `pitch_templates`, `agent_settings`) + `audit_logs` + RLS policies + triggers/indexes.
  - Implement Supabase Auth login/logout & protected dashboard layout.
  - Build **Overview** KPI cards (real DB queries, zero fake numbers) and **Leads Management** (manual add, CSV/Excel import with preview & validation, consent status/evidence capture, DNC opt-out toggle, filter by category/city, phone search, lead detail/history drawer).
- **Tests & Exit Criteria**:
  - Unit tests for phone E.164 normalization, CSV validation, and DNC/consent guards.
  - Auth protection verified (unauthenticated requests blocked; RLS verified).
  - `npm run typecheck && npm run build && npm test` passes.

### Phase 2 — Knowledge Base, Pitch Templates & AI Sales Prompt Engine
- **Scope**:
  - Build `packages/sales-knowledge` with Nirman Studio's base persona, conversation rules, 7-step flow, and category templates (Saree Shops, Traditional Tailors, Furniture Showrooms, Restaurants, Readymade Clothing, Jewellery, Gifts, Crockery, Bike Rentals, Other).
  - Build **Knowledge Base** dashboard page (CRUD for company info, services, pricing notes, FAQs, case studies, portfolio URLs, category pitches, and objection responses).
  - Build **AI Settings** dashboard page (model selection, voice selection, language preference, speaking speed, greeting, max call duration, system instructions, and AES-256-GCM encrypted server-side credential inputs).
  - Build `promptAssembler` combining DB knowledge + active template + shop lead details + custom pitch instructions into a live prompt preview.
- **Tests & Exit Criteria**:
  - Unit tests verifying prompt assembly across categories, opt-out rules, and secret masking (keys never serialized to client responses).

### Phase 3 — Gemini Live API Integration & Browser Voice Testing Environment
- **Scope**:
  - Implement `packages/ai-provider` (`AIRealtimeProvider` interface + `GeminiLiveProvider` using `@google/genai`).
  - Implement `apps/voice-gateway` WebSocket server (`/ws/browser`) with short-lived HMAC/JWT token auth, WebSocket ping/pong keepalive, `contextWindowCompression`, `sessionResumption` (`GoAway` handling), barge-in cancellation, and transcript capture (`inputAudioTranscription` / `outputAudioTranscription`).
  - Build Browser **AudioWorklet** capture (16 kHz mono PCM16) and playback (24 kHz mono PCM16) inside **Calling Center -> Test Call Mode** (clearly labeled **"Browser Simulation — Not a PSTN Call"**).
  - Test live Hindi, Hinglish, and Indian English conversations with candidate female voices (`Aoede`, `Kore`, `Leda`, `Zephyr`) to select the best natural Indian female delivery via prompting + voice config.
- **Tests & Exit Criteria**:
  - Integration test for WS token verification, session timeout cleanup, and Gemini Live mock/live handshake.
  - Manual voice test log validating greeting, interruption (barge-in), Hinglish switching, and objection handling.

### Phase 4 — Telephony Provider Adapter & Webhook Architecture (Test/Mock Ready)
- **Scope**:
  - Implement `packages/telephony-provider` (`TelephonyProvider` interface, `MockTelephonyAdapter` for deterministic testing, and `ExotelAdapter` for Exotel Connect API + Voicebot/AgentStream WebSocket protocol).
  - Implement `apps/voice-gateway` `/ws/exotel` endpoint with 8 kHz <-> 16 kHz / 24 kHz PCM resampler and 320-byte-aligned chunker (`3.2 KB – 100 KB`).
  - Implement `/api/webhooks/exotel` with signature/Basic Auth verification and `call_sessions` status updates.
  - **Rule**: Live Exotel dialing stays gated behind `ENABLE_LIVE_TELEPHONY=true` and valid paid Exotel credentials; mock mode is clearly labeled as simulated.
- **Tests & Exit Criteria**:
  - Unit tests for PCM resampler, 320-byte chunk alignment, Exotel event parser (`connected`, `start`, `media`, `stop`, `clear`), and webhook auth rejection on invalid signatures.

### Phase 5 — Authorized Individual Outbound Calling & Call Management
- **Scope**:
  - Build **Calling Center** live call workflow: select lead -> verify consent & DNC status -> review pitch preview -> explicit **Manual Approval** confirmation -> initiate single call (no bulk auto-dial).
  - Real-time Calling Center UI via WebSocket status channel: live call state (`ringing`, `active`, `completed`, `failed`), duration timer, live transcript stream, AI status, and **Stop / End Call** action.
  - Enforce server-side `ComplianceGate` (consent verified, not in `do_not_call`, not `opted_out`, rate limit & max concurrency check, audit log entry).
- **Tests & Exit Criteria**:
  - Automated tests verifying opted-out leads, missing consent, and DNC numbers are hard-blocked at the API and gateway layers.

### Phase 6 — Transcripts, Call Summaries, Lead Qualification & Follow-Ups
- **Scope**:
  - Implement post-call structured analytics extraction (`call-summary.ts`) using Gemini structured JSON output + strict Zod schema validation matching Section 10 of `prompt.md`.
  - Automatically persist `call_transcripts`, `call_summaries`, update `leads.lead_status`, insert into `do_not_call` if verbal opt-out detected, and create `follow_ups` when callback/meeting is requested.
  - Build **Call History** page (filters, full transcript viewer, AI summary, follow-up scheduler, consented-only recording playback).
- **Tests & Exit Criteria**:
  - Schema validation tests for malformed/partial AI JSON outputs, automatic DNC opt-out propagation, and lead status updates.

### Phase 7 — End-to-End Verification, Latency Tuning, Security Hardening & Deployment
- **Scope**:
  - End-to-end test suite (auth, CSV import, consent block, browser simulation, webhook flow, analytics).
  - Latency profiling (audio chunk pacing, Gemini VAD tuning, barge-in buffer flush time).
  - Security audit (RLS verification, secret scanning, CORS/Origin enforcement, rate limits, data deletion control).
  - Deployment guides & configs for **Vercel** (`apps/web`), **Fly.io / Railway** (`apps/voice-gateway`), and **Supabase**.

---

## 4. Required Credentials & Setup Checklist

| Credential / Account | Needed From | Purpose |
| :--- | :--- | :--- |
| **Supabase Project** (`URL`, `ANON_KEY`, `SERVICE_ROLE_KEY`) | Phase 1 | PostgreSQL database, Row Level Security, operator authentication |
| **Encryption & Gateway Secrets** (`ENCRYPTION_MASTER_KEY`, `GATEWAY_SHARED_SECRET`) | Phase 2 / 3 | Server-side AES-256-GCM encryption for settings & signed WebSocket tokens |
| **Google Gemini API Key** (`GEMINI_API_KEY`) | Phase 3 | Gemini Live speech-to-speech & post-call structured summary |
| **Persistent Node.js Host** (Railway or Fly.io account) | Phase 3 / 7 | Always-on WebSocket Voice Gateway hosting |
| **Vercel Account** | Phase 7 (or Phase 1 preview) | Hosting Next.js dashboard |
| **Exotel India Account** (`API_KEY`, `API_TOKEN`, `ACCOUNT_SID`, `EXOPHONE`, `APP_ID`) | Phase 4 / 5 (Live PSTN only) | Indian PSTN outbound calling + AgentStream bidirectional audio |
| **TRAI DLT Registration** (Entity ID, Headers, Approved Templates) | Before any live Indian PSTN campaign | Mandatory Indian telecom regulatory compliance |

---

## 5. Potential Technical Blockers & Mitigations

1. **Indian Female Voice Accent & Natural Hinglish Prosody**:
   - *Risk*: Gemini Live prebuilt voices (`Aoede`, `Kore`, `Leda`, `Zephyr`) are multilingual neural voices, not specifically labeled "Indian English/Hindi" SKUs. Without careful prompting, pronunciation of Hindi/Hinglish can drift toward Western intonation.
   - *Mitigation*: Test all candidate female voices in Phase 3 Browser Simulation with explicit persona/phonetic system instructions ("Speak with a warm, natural North/urban Indian female cadence..."). If voice accent still falls short in evaluation, the `AIRealtimeProvider` abstraction allows plugging in a specialized Indian TTS/voice stack later without rewriting the app.
2. **Exotel AgentStream / Voicebot Availability & Plan Gating**:
   - *Risk*: Exotel's bidirectional WebSocket streaming (`AgentStream` / Voicebot Applet) is an add-on not included by default on entry plans and requires account-manager enablement + KYC.
   - *Mitigation*: Keep `MockTelephonyAdapter` and Browser Simulation fully decoupled in Phases 3–4; build the Exotel adapter to Exotel's documented spec (`s16le` PCM, 320-byte multiples) and verify against a sandbox Exotel account before going live.
3. **TRAI DLT & Promotional Calling Compliance (India)**:
   - *Risk*: Unsolicited promotional cold calls in India face DND scrubbing blocks, DLT penalties, and number suspension.
   - *Mitigation*: Enforce `call_consents`, `do_not_call`, manual single-call approval, and `ENABLE_LIVE_TELEPHONY` gating in code. Restrict initial live rollout to verified inquiry callbacks / consented leads.
4. **Audio Resampling & Latency on 8 kHz PSTN**:
   - *Risk*: PSTN audio at 8 kHz loses high-frequency consonants (`s`, `sh`, `th`), which can degrade ASR/understanding in noisy Indian shop environments, and naive resampling introduces metallic artifacts.
   - *Mitigation*: Request `sample-rate=16000` on Exotel if supported by the enabled Exotel plan; otherwise use a clean anti-aliased PCM resampler (`8 kHz <-> 16 kHz / 24 kHz`) and tune VAD/noise tolerance in Phase 7.
5. **Gemini Live 10-Minute WebSocket Reset & Free-Tier Privacy**:
   - *Risk*: Raw Gemini Live WebSockets drop at ~10 minutes, and free-tier prompts/audio may be logged by Google for product improvement.
   - *Mitigation*: Enable `contextWindowCompression` + `sessionResumption`, enforce `max_call_duration_seconds` (e.g., 5–8 minutes), and switch to Paid Gemini billing before calling real customers.

---

## 6. Estimated Running Costs & Free Tiers

| Component | Free Tier Available? | Free Tier Limits / Caveats | Estimated Small-Budget Monthly Cost (Active Testing / Light Prod) |
| :--- | :--- | :--- | :--- |
| **Vercel (Next.js Dashboard)** | **Yes (Hobby)** | Non-commercial/personal hobby use; 100 GB bandwidth; serverless function timeouts (no WS server) | **\$0/mo** (Hobby) or **\$20/mo** (Pro if commercial team needed) |
| **Supabase (Postgres + Auth)** | **Yes (Free)** | 500 MB DB, 50,000 MAUs, 1 GB storage, **pauses after 7 days of inactivity** | **\$0/mo** during build/light use; **\$25/mo** Pro to prevent inactivity pause |
| **Voice Gateway Host (Fly.io / Railway)** | **Yes (Credits)** | **Fly.io**: \$5/mo free credit (card required; 256MB VM ~\$2–\$3.30/mo 24/7). **Railway**: \$5/mo free credit (sleeps after 5–10m with 0 open sockets) | **\$0–\$5/mo** |
| **Gemini Live API** | **Yes (Free Tier)** | Rate-limited; **free tier inputs/outputs may be used by Google to improve models**. Paid billing protects data privacy: ~\$3/1M audio-in tokens (~\$0.005/min) + ~\$12/1M audio-out tokens (~\$0.018/min) -> **~\$0.02–\$0.03/min** (~₹2–₹2.50/min) | **\$0/mo** (dev testing) / **~\$5–\$15/mo** paid for 200–500 mins of real calls |
| **Exotel Telephony (India)** | **No Free Tier** | Commercial KYC + paid plan required; AgentStream/Voicebot streaming is a paid add-on. Typical bundled plans start around ₹9,999 (5 mo validity, ~₹5,000 credits) + ~₹0.80–₹1.00/min + 18% GST | **Paid only** (allocate only when ready for Phase 5 live PSTN calling) |

**Total Estimated Monthly Cost**:
- **Phases 1–4 (Build + Browser Voice Testing + Mock Telephony)**: **\$0/month** using free tiers (or ~\$1–\$5/month if enabling paid Gemini billing for privacy).
- **Phase 5+ (Live Indian PSTN Calling)**: **~\$5–\$20/month** (infra + Gemini Paid API usage) **plus** Exotel plan/per-minute telephony charges (~₹0.80–₹1.00/min + GST + AgentStream add-on).
