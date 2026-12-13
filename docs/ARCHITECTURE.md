# Nirman Studio — AI Voice Sales Calling Agent Architecture

## 1. System Overview

Nirman Studio's AI Voice Calling Platform is a modular, compliance-first outbound sales calling system designed for Indian SMB outreach (saree shops, tailors, furniture showrooms, restaurants, jewellery, retail, etc.). It pairs a Next.js App Router dashboard with a persistent Node.js Voice Gateway that bridges real-time bidirectional audio between either a browser test client or an Indian telephony provider (Exotel) and Google's Gemini Live API (`BidiGenerateContent`) for native speech-to-speech conversations in natural Hindi, Hinglish, and Indian English.

```mermaid
flowchart LR
  User["Operator (Browser)"] -->|"HTTPS / Auth"| NextApp["Next.js App Router (Vercel)"]
  User -->|"WSS (Browser Test Audio)"| VoiceGW["Node.js Voice Gateway (Persistent Host)"]
  NextApp -->|"Supabase JS / RLS"| Supabase["Supabase (PostgreSQL + Auth + Storage)"]
  NextApp -->|"REST + Signed Token / Internal API"| VoiceGW
  VoiceGW -->|"Service Role / Call State"| Supabase
  VoiceGW <-->|"WSS BidiGenerateContent (16kHz in / 24kHz out)"| Gemini["Google Gemini Live API"]
  Exotel["Exotel Telephony (Voicebot / AgentStream)"] <-->|"WSS Base64 L16 PCM (8kHz/16kHz)"| VoiceGW
  Exotel -->|"HTTPS Webhooks (Status / Hangup)"| NextApp
```

### Core Architectural Principles
1. **Split Compute Topology**: Vercel handles the stateless Next.js frontend, SSR, auth callbacks, and CRUD API routes; a separate persistent Node.js service (`voice-gateway`) handles long-lived WebSockets, audio resampling, VAD/barge-in buffering, and Gemini Live sessions.
2. **Native Speech-to-Speech (No Cascaded STT→LLM→TTS)**: Audio streams directly into Gemini Live and returns directly as audio, preserving Hindi/Hinglish prosody, low turn-taking latency, and interruption (barge-in) handling.
3. **Provider Abstraction**: AI (`AIRealtimeProvider`) and Telephony (`TelephonyProvider`) interfaces isolate vendor specifics so Gemini Live (primary) and OpenAI Realtime (future optional), or Exotel (primary) and Mock Telephony (dev/test), are cleanly swappable.
4. **Compliance & Consent by Design**: No unrestricted bulk dialing. Every outbound call requires manual operator approval, verified `call_consents` evidence, absence from `do_not_call`, and compliant Exotel/TRAI DLT setup. Simulated/browser test calls are strictly isolated from live PSTN calls.

---

## 2. Modular Folder Structure

```text
voicenirman/
├── docs/
│   ├── ARCHITECTURE.md                  # System architecture, security, audio & hosting specs
│   └── IMPLEMENTATION.md                # Phased delivery plan & verification gates
├── apps/
│   ├── web/                             # Next.js App Router (deployed to Vercel)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (auth)/              # Login / callback routes
│   │   │   │   ├── (dashboard)/         # Protected SaaS dashboard pages
│   │   │   │   │   ├── page.tsx         # A. Overview (KPIs, pipeline metrics)
│   │   │   │   │   ├── leads/           # B. Leads Management + CSV import + consent
│   │   │   │   │   ├── calling-center/  # C. Calling Center (manual approval, live transcript, test mode)
│   │   │   │   │   ├── calls/           # D. Call History (transcripts, summaries, recordings)
│   │   │   │   │   ├── knowledge-base/  # E. Knowledge Base & Category Pitch Templates
│   │   │   │   │   └── settings/        # F. AI & Telephony Settings (masked/encrypted secrets)
│   │   │   │   └── api/
│   │   │   │       ├── health/          # Health check
│   │   │   │       ├── leads/           # Lead CRUD, CSV import, DNC opt-out
│   │   │   │       ├── calls/           # Manual call approval, token minting, hangup
│   │   │   │       ├── knowledge/       # Knowledge base & pitch template APIs
│   │   │   │       ├── settings/        # Encrypted server-side settings management
│   │   │   │       └── webhooks/
│   │   │   │           └── exotel/      # Exotel status callbacks (signed verification)
│   │   │   ├── components/
│   │   │   │   ├── ui/                  # Shadcn UI primitives (dark navy/gold theme)
│   │   │   │   ├── layout/              # Sidebar, topbar, auth guard
│   │   │   │   ├── leads/               # Lead table, CSV mapper, consent drawer
│   │   │   │   ├── calling/             # Browser voice tester, live call monitor, approval modal
│   │   │   │   └── knowledge/           # Pitch editor, objection matrix
│   │   │   └── lib/
│   │   │       ├── supabase/            # Browser, server, and admin Supabase clients
│   │   │       ├── auth/                # Session helpers & role checks
│   │   │       └── api-client/          # Typed client fetchers & Voice Gateway token helper
│   │   └── package.json
│   └── voice-gateway/                   # Persistent Node.js WebSocket server (Railway/Fly.io)
│       ├── src/
│       │   ├── server.ts                # HTTP health + WebSocket upgrade router (/ws/browser, /ws/exotel)
│       │   ├── session/
│       │   │   ├── call-session-manager.ts  # Active call lifecycle, timeouts, cleanup, concurrency caps
│       │   │   ├── conversation-state.ts    # Turn tracking, opt-out detection, transcript accumulator
│       │   │   └── post-call-analyzer.ts    # Structured JSON analytics extraction + Zod validation
│       │   ├── audio/
│       │   │   ├── resampler.ts         # Linear/sinc PCM resampling (8kHz <-> 16kHz <-> 24kHz)
│       │   │   ├── chunker.ts           # Exotel 320-byte alignment & 3.2KB–100KB frame pacing
│       │   │   └── browser-codec.ts     # Browser AudioWorklet PCM16 framing
│       │   └── security/
│       │       ├── ws-auth.ts           # HMAC/JWT session token verification for /ws/browser
│       │       └── telephony-auth.ts    # Exotel webhook/WS Basic Auth & IP allowlist checks
│       └── package.json
├── packages/
│   ├── ai-provider/                     # Swappable real-time AI voice & analytics abstractions
│   │   └── src/
│   │       ├── types.ts                 # AIRealtimeProvider, RealtimeSession, AudioChunk, Events
│   │       ├── providers/
│   │       │   ├── gemini-live.ts       # Google Gemini Live (@google/genai) implementation
│   │       │   └── openai-realtime.ts   # Stub/interface for future Phase 2+ optional provider
│   │       └── analytics/
│   │           └── call-summary.ts      # Post-call structured extraction schema & runner
│   ├── telephony-provider/              # Swappable telephony adapters
│   │   └── src/
│   │       ├── types.ts                 # TelephonyProvider, OutboundCallRequest, StreamFrame
│   │       ├── compliance-gate.ts       # Pre-dial consent, DNC, approval & rate-limit enforcement
│   │       └── adapters/
│   │           ├── mock-telephony.ts    # Explicit simulated testing adapter (never poses as real)
│   │           └── exotel.ts            # Exotel Connect API + Voicebot/AgentStream adapter
│   ├── sales-knowledge/                 # Prompt builder, Nirman Studio knowledge & category scripts
│   │   └── src/
│   │       ├── system-prompt.ts         # Base AI sales assistant rules + Hindi/Hinglish directives
│   │       ├── categories.ts            # Default templates (Saree, Tailor, Furniture, Restaurant, etc.)
│   │       ├── objections.ts            # Structured objection-handling matrix
│   │       └── prompt-assembler.ts      # Combines DB knowledge + lead context + custom pitch
│   ├── database/                        # Supabase migrations, types, repositories & RLS policies
│   │   ├── migrations/                  # Ordered SQL migrations for all 12 tables + RLS
│   │   └── src/
│   │       ├── schema.ts                # Zod schemas (leads, call analytics, consents, settings)
│   │       ├── types.ts                 # Generated Supabase TypeScript types
│   │       └── repositories/            # Typed data-access layer
│   └── shared/                          # Shared logger, crypto helpers (AES-256-GCM), config validation
│       └── src/
│           ├── env.ts                   # Zod env parser
│           ├── crypto.ts                # Server-side secret encryption/decryption
│           └── logger.ts                # Redacting structured logger (never logs keys/PII raw)
├── .env.example
├── package.json                         # Workspace root (npm/pnpm workspaces)
└── tsconfig.base.json
```

---

## 3. Persistent WebSocket Hosting Analysis

Vercel Serverless Functions and Edge Functions enforce strict execution duration limits and **cannot host persistent inbound WebSocket servers** or maintain continuous bidirectional audio streams between Exotel and Gemini Live.

| Component | Hosting Target | Persistent WS Needed? | Why |
| :--- | :--- | :--- | :--- |
| **Next.js Frontend & Dashboard UI** | Vercel | No | Standard SSR, static assets, React client components |
| **Next.js REST API Routes** (`/api/leads`, `/api/knowledge`, `/api/calls/approve`, `/api/webhooks/exotel`) | Vercel | No | Short-lived request/response (<5s); webhooks update DB and notify gateway if needed |
| **Voice Gateway (`apps/voice-gateway`)** | Railway / Fly.io / Render (Node.js container/VM) | **Yes (Critical)** | Maintains two simultaneous stateful WebSockets per active call: `(Browser or Exotel) <-> Voice Gateway <-> Gemini Live API`, plus in-memory audio jitter buffers, 8k↔16k↔24k resampling, VAD/barge-in cancellation, and 10-minute session resumption |
| **Database, Auth & Recordings** | Supabase | No (Managed) | Managed PostgreSQL, GoTrue Auth, optional encrypted/signed Storage for consented recordings |

**WebSocket Keep-Alive & Platform Considerations**:
- Edge proxies on Fly.io/Railway drop silent WebSockets; `voice-gateway` must send WebSocket `ping` frames every **20 seconds**.
- On Railway's free tier, instances sleep after ~5–10 minutes with zero open connections (causing cold-start latency on the first call). A warm-up `/health` ping from the dashboard before initiating a call or upgrading to Fly.io's always-on 256MB VM (within its \$5/mo free allowance) avoids cold-start drops.

---

## 4. Exact Gemini Live API Integration Requirements

Based on the Google Gen AI SDK (`@google/genai`) and Gemini Multimodal Live API (`BidiGenerateContent`):

### 4.1 SDK, Endpoint & Model
- **SDK**: `@google/genai` (official TypeScript/Node.js SDK; uses `v1beta` / `v1alpha` API version for Live sessions).
- **Underlying Protocol**: Stateful WebSocket via `GenerativeService.BidiGenerateContent`.
- **Model Selection**:
  - Primary recommended: `gemini-2.5-flash-native-audio-preview` (latest native audio model supporting affective dialog, proactive audio, multilingual Hindi/Hinglish/English switching, and native barge-in).
  - Fallback / configurable via `agent_settings`: `gemini-2.0-flash-live-001` or newer GA Live model IDs as Google promotes previews.

### 4.2 Audio Specifications & Resampling Pipeline
Gemini Live enforces strict raw PCM formats:
- **Upstream (Caller/Mic -> Gemini Live)**:
  - Format: Raw **16-bit signed linear PCM**, little-endian (`s16le`), **Mono**.
  - Sample Rate: **16,000 Hz** (`mimeType: "audio/pcm;rate=16000"`).
- **Downstream (Gemini Live -> Caller/Speaker)**:
  - Format: Raw **16-bit signed linear PCM**, little-endian (`s16le`), **Mono**.
  - Sample Rate: **24,000 Hz**.
- **Bridging to Exotel Telephony**:
  - Exotel Voicebot/AgentStream streams **16-bit signed linear PCM (`s16le`)**, Base64-encoded inside JSON `media` events, defaulting to **8,000 Hz** (or 16,000 Hz if requested via `?sample-rate=16000` on supported plans).
  - Outbound chunks sent to Exotel **must be multiples of 320 bytes** and between **3.2 KB (~100 ms) and 100 KB** to avoid audio stutter or buffer stalls.
  - Therefore `voice-gateway` must:
    1. Upsample Exotel `8 kHz -> 16 kHz` (if 8 kHz stream) before sending to Gemini Live.
    2. Downsample Gemini `24 kHz -> 8 kHz` (or `16 kHz`), frame into 320-byte-aligned buffers (`>= 3,200 bytes` per flush or ~100ms frames), Base64-encode, and send to Exotel.
    3. In **Browser Test Mode**, the browser `AudioWorklet` captures `16 kHz PCM16` and plays `24 kHz PCM16` directly, avoiding PSTN downsampling during prompt/voice tuning.

### 4.3 Voice, Language & Session Configuration
- **Voice Selection**: `config.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName`
  - Female voice profiles to test during Phase 3 for warmth and Hindi/Hinglish naturalness: **`Aoede`**, **`Kore`**, **`Leda`**, **`Zephyr`**.
  - Combine with `systemInstruction` explicitly specifying Indian female persona, polite Hindi/Hinglish opening, medium speaking speed, natural pauses, and AI identity disclosure.
- **Response Modalities**: `["AUDIO"]` with `inputAudioTranscription` and `outputAudioTranscription` enabled in session setup so live transcripts are captured natively without running a separate STT model.
- **Barge-in / Interruption Handling**:
  - Gemini Live emits `serverContent.interrupted = true` when the shopkeeper starts speaking mid-response.
  - `voice-gateway` must immediately clear its local outbound audio queue and send an Exotel `clear` event (or browser playback flush) so the AI stops talking instantaneously.

### 4.4 Session Duration & Resumption Limits
- **Hard Limits**: Uncompressed audio-only Gemini Live sessions cap at **15 minutes**, and individual underlying WebSocket connections reset at roughly **10 minutes** (preceded by a server `GoAway` message).
- **Mitigation**:
  - Enable `contextWindowCompression` (sliding window) so context never overflows.
  - Enable `sessionResumption` and listen for `GoAway` / resumption handles so calls near 10 minutes seamlessly reconnect if needed (while enforcing Nirman Studio's configurable `max_call_duration_seconds`, e.g., 300–480 seconds, to control cost and politeness).

### 4.5 Free Tier vs. Paid Tier Privacy Note
- Gemini API Free Tier includes Live API access within rate limits, **but Google may use free-tier API inputs/outputs to improve products**.
- Before calling real shopkeepers (with names, phone numbers, and business details), switching the Gemini API project to a **Paid Billing tier** is strongly recommended for customer data privacy and higher RPM/concurrent session limits.

---

## 5. Database Design (Supabase PostgreSQL + RLS)

All 12 tables live in PostgreSQL with UUID primary keys, `created_at` / `updated_at` triggers, foreign key constraints, indexes on lookup columns (`phone_e164`, `category`, `city`, `status`, `lead_id`), and **Row Level Security (RLS)** enabled on every table:

1. `users` — Operator profiles linked to `auth.users` (`role`: `admin | operator`).
2. `businesses` — Agency/workspace profile (`Nirman Studio`, website, default branding).
3. `leads` — Shopkeeper name, normalized E.164 phone, shop name, category, city, current web/social status, custom pitch instructions, `lead_status`, `opted_out` boolean.
4. `call_consents` — Consent status (`verified | pending | denied | revoked`), consent source/evidence note, timestamp, captured_by user.
5. `do_not_call` — Immutable suppression list (`phone_e164` unique, reason, source `manual | verbal_opt_out | dnd_scrub`, timestamp). Trigger/constraint blocks dialing any matching number.
6. `call_sessions` — Call mode (`browser_simulation | exotel_live`), approval metadata (`approved_by`, `approved_at`), provider `call_sid` / `stream_sid`, status (`queued | ringing | active | completed | failed | cancelled`), duration, recording URL (only when consented).
7. `call_transcripts` — Turn-by-turn speaker (`agent | shopkeeper | system`), text, language tag, timestamp offset.
8. `call_summaries` — Validated JSON analytics (`lead_status`, `interest_level`, `main_objection`, `services_interested_in`, `meeting_requested`, `callback_requested`, `callback_time`, `conversation_summary`, `next_action`).
9. `follow_ups` — Scheduled callbacks/meetings linked to `lead_id` and `call_session_id`, status (`pending | completed | missed | cancelled`).
10. `knowledge_base` — Editable Nirman Studio company info, services, pricing ranges, FAQs, case studies, portfolio URLs.
11. `pitch_templates` — Editable category-specific pitch scripts & objection responses (`saree_shop`, `tailor_shop`, `furniture_showroom`, `restaurant`, `readymade_clothing`, `jewellery`, `gift_shop`, `crockery`, `bike_rental`, `other`).
12. `agent_settings` — Non-secret AI/telephony preferences (model, voice name, language, speaking speed, greeting, max duration) plus **AES-256-GCM encrypted** optional credential overrides (never returned in plaintext to the browser).

---

## 6. Security & Compliance Requirements

### 6.1 API Key & Secret Protection
- **Zero Frontend Exposure**: `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `EXOTEL_API_KEY`, `EXOTEL_API_TOKEN`, `ENCRYPTION_MASTER_KEY`, and `GATEWAY_SHARED_SECRET` exist **only** in server environments (`apps/web` server routes and `apps/voice-gateway`). Never prefixed with `NEXT_PUBLIC_`.
- **Dashboard Settings Storage**: In **AI Settings**, API keys are write-only / masked (`••••••••abcd`). If stored in `agent_settings` rather than solely in `.env`, they are encrypted server-side using **AES-256-GCM** with `ENCRYPTION_MASTER_KEY` before writing to Postgres and decrypted only inside server memory.
- **No Raw Key Logging**: Structured logger redacts `authorization`, `x-goog-api-key`, `token`, and phone PII in debug logs.

### 6.2 WebSocket & Webhook Security
- **`/ws/browser` Authentication**:
  1. Authenticated operator requests `POST /api/calls/browser-session` on Next.js.
  2. Next.js verifies Supabase JWT + RLS, checks rate limits, and mints a short-lived (**60-second TTL**), single-use **HMAC-SHA256 / JWT session token** containing `userId`, `leadId`, `mode: "browser_simulation"`, and `jti` (nonce).
  3. Browser connects to `wss://<gateway>/ws/browser?token=<jwt>`. `voice-gateway` verifies signature, expiry, and single-use nonce before opening a Gemini Live session.
- **`/ws/exotel` Authentication**:
  - Enforce `wss://` TLS only.
  - Validate per-stream signed query token (`?callSessionId=...&sig=...`) **plus** HTTP Basic Auth credentials (`EXOTEL_WS_USERNAME` / `EXOTEL_WS_PASSWORD`) and optional Exotel egress IP allowlist.
- **Exotel HTTP Webhooks (`/api/webhooks/exotel`)**:
  - Verify Exotel webhook signature / shared secret token and validate `call_sid` exists in `call_sessions` before mutating state.
- **Origin & Rate Controls**:
  - Strict WebSocket `Origin` check against `NEXT_PUBLIC_APP_URL` for browser sockets.
  - Per-user and global concurrent session caps (e.g., max 1–2 concurrent calls on small budget) and per-minute API rate limiting.

### 6.3 Outbound Calling Compliance Gate
Before `telephony-provider` can place a live call:
1. Operator must explicitly click **Approve & Dial** (no auto-dial on CSV import, no unrestricted bulk calling).
2. `leads.opted_out === false` and `phone_e164` is absent from `do_not_call`.
3. `call_consents.status === 'verified'` (or explicitly logged transactional/inquiry callback consent).
4. Active `EXOTEL_*` credentials and DLT/TRAI compliance flag (`ENABLE_LIVE_TELEPHONY=true`) must be configured; otherwise live dialing is hard-blocked with a clear UI error rather than silently faking a call.
5. Every approval, call start, opt-out, recording access, and deletion writes an entry to `audit_logs` (or `call_sessions` audit trail).
