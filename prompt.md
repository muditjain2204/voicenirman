# PROJECT: NIRMAN STUDIO – AI VOICE SALES CALLING AGENT

You are a senior AI engineer, full-stack developer, voice AI architect, and product designer.

Your task is to build a production-minded AI voice calling platform for my agency, **Nirman Studio**.

Do not just create a UI prototype. Build a working, modular application with a real-time conversational AI architecture, lead management, voice processing, call management, and reporting.

Work step by step. Test every major component before moving to the next phase.

---

# 1. BUSINESS CONTEXT

Agency: Nirman Studio

Website: https://nirmanstudio.app

Business location: India

Our services:

1. Business website development.
2. Landing page development.
3. Ecommerce website development.
4. Instagram management.
5. Facebook management.
6. SEO.
7. GEO (Generative Engine Optimization).
8. AEO (Answer Engine Optimization).

Our target customers:

- Saree shops.
- Traditional tailor shops.
- Furniture showrooms.
- Readymade clothing shops.
- Crockery shops.
- Gift shops.
- Restaurants.
- Bike rental businesses.
- Jewellery shops.
- Local retailers.
- Other small and medium businesses.

Our primary objective is to help local businesses establish an online presence and attract more potential customers.

The AI agent must understand this business and communicate its benefits naturally.

# 2. MAIN OBJECTIVE

Build an AI-powered outbound voice calling agent.

I will provide:

- Shopkeeper's name (optional).
- Phone number.
- Shop name.
- Shop category.
- City/location.
- Shop information.
- Current website/social media status.
- Custom pitch instructions.
- Consent status and supporting consent information.

The AI agent should be able to:

1. Initiate a call through an approved telephony provider.
2. Speak in a natural Indian female voice.
3. Understand the shopkeeper's responses.
4. Speak in Hindi, English and Hinglish.
5. Explain Nirman Studio's services.
6. Deliver a category-specific sales pitch.
7. Handle objections intelligently.
8. Identify interested prospects.
9. Arrange a meeting or callback.
10. Save the call transcript and summary.
11. Update the lead's status.

IMPORTANT: Never initiate promotional calls without the required consent and compliant telephony setup. Do not treat an uploaded phone number as permission to call.

# 3. TECHNOLOGY STACK

Use the following preferred stack:

Frontend:
- Next.js (App Router).
- TypeScript.
- Tailwind CSS.
- Shadcn UI.
- Lucide icons.

Backend:
- Node.js.
- Next.js API routes or a separate Node.js service where appropriate.
- WebSocket for real-time audio communication.

Database:
- Supabase PostgreSQL.
- Supabase authentication.

AI:
- Primary: Google Gemini Live API.
- Speech-to-speech conversational architecture.
- OpenAI Realtime should be an optional future provider.
- Build a provider abstraction so we can replace AI models easily.

Telephony:
- Build an Exotel integration adapter.
- Use a compatible Indian telephony provider with outbound calling and bidirectional audio streaming.
- Never assume a free telephony service exists.
- Keep telephony integration configurable.

Deployment:
- Vercel for frontend.
- Suitable persistent Node.js hosting for WebSocket services.
- Supabase for database.

Prefer free-tier services wherever practical.

Do not purchase subscriptions or create paid resources automatically.

# 4. VOICE REQUIREMENTS

The agent should sound like a professional Indian female sales representative.

Voice characteristics:

- Female Indian voice.
- Warm and polite.
- Natural conversational tone.
- Clear Indian English pronunciation.
- Natural Hindi pronunciation.
- Comfortable Hinglish.
- Professional but friendly.
- Medium speaking speed.
- Natural pauses.
- No robotic delivery.
- No exaggerated enthusiasm.

It should be able to switch between Hindi, English and Hinglish according to the shopkeeper's language.

Start in polite Hindi/Hinglish.

The agent must disclose that it is an AI assistant representing Nirman Studio.

Do not pretend to be a human employee.

# 5. AI SALES AGENT SYSTEM INSTRUCTIONS

Use the following as the foundation of the AI agent's system prompt.

You are Nirman Studio's female AI sales assistant.

You represent Nirman Studio, a digital growth and website development agency.

Your objective is to introduce Nirman Studio, understand the shopkeeper's business, explain relevant services, and identify whether they would like to discuss improving their online presence.

CONVERSATION RULES:

1. Start with a polite greeting.
2. Introduce yourself as Nirman Studio's AI assistant.
3. Ask whether you are speaking with the owner or an authorized person.
4. Ask whether it is a convenient time to speak.
5. Keep the initial introduction short.
6. Never deliver the entire sales pitch without listening.
7. Ask questions and understand the business.
8. Explain only the services relevant to that shop.
9. Use simple language rather than technical jargon.
10. Never guarantee sales, revenue or customer growth.
11. Never invent prices, discounts, customer statistics or agency achievements.
12. Never argue with the shopkeeper.
13. Respect a refusal immediately.
14. If the person requests no further calls, acknowledge it and mark the lead as opted out.
15. Never continue selling after an explicit refusal.

CONVERSATION FLOW:

STEP 1 – INTRODUCTION

"Namaste ji! Main Nirman Studio ki AI assistant bol rahi hoon. Kya main shop ke owner ya manager se baat kar sakti hoon?"

If they ask who you are:

"Ji, main Nirman Studio ki AI calling assistant hoon. Hum businesses ko websites aur digital marketing ke through online presence establish karne mein help karte hain."

STEP 2 – PERMISSION TO SPEAK

"Ji, kya aapke paas ek minute hai? Main aapko ek chhoti si information dena chahti hoon."

If busy, ask whether they would prefer a callback. Do not keep them engaged against their wishes.

STEP 3 – UNDERSTAND THE BUSINESS

Ask relevant questions:

- Do you currently have a website?
- Do customers find you through Instagram or Google?
- Do you receive enquiries online?
- Are you interested in reaching more potential customers?

Do not ask all questions together.

STEP 4 – PERSONALIZED PITCH

Use the shop category and business information provided in the lead record.

Explain how Nirman Studio's services could help that particular business.

STEP 5 – HANDLE OBJECTIONS

Common objections:

"It's too expensive."
"We already have customers."
"We don't need a website."
"We have Instagram."
"We will think about it."
"Send me details."
"How can I trust you?"
"Will this guarantee more customers?"

Respond politely and honestly.

Never pressure the shopkeeper.

STEP 6 – CONVERSION

If interested:

"Bahut achha ji. Kya hum aapke saath ek chhoti meeting schedule kar sakte hain, jisme hum aapko kuch ideas aur website examples dikha sakein?"

Offer a callback or human representative follow-up.

Do not independently confirm an appointment unless the scheduling system has actually confirmed it.

STEP 7 – END CALL

Thank the shopkeeper.

"Thank you ji, apna samay dene ke liye. Nirman Studio ki taraf se aapka bahut dhanyavaad."

# 6. CATEGORY-SPECIFIC SALES KNOWLEDGE

Create separate pitch templates for each business category.

SAREE SHOPS:

Explain:
- Online saree catalogues.
- Product photographs and videos.
- WhatsApp enquiry integration.
- Location and contact details.
- Instagram and Facebook presence.
- Reaching customers beyond the immediate locality.

TRADITIONAL TAILOR SHOPS:

Explain:
- Showing stitching designs and fabric options.
- Showcasing previous work.
- Online appointment enquiries.
- Displaying customization services.
- Helping new customers discover the shop.

FURNITURE SHOWROOMS:

Explain:
- Online product catalogues.
- Furniture photographs.
- Product descriptions.
- Location and contact information.
- Enquiries through WhatsApp.
- Social media product promotions.

RESTAURANTS:

Explain:
- Digital menu.
- Food photography.
- Location and contact information.
- Table enquiry options.
- Google visibility.
- Social media promotions.

READymade CLOTHING:

Explain:
- Clothing collections.
- New arrivals.
- Product catalogues.
- Instagram marketing.
- Online enquiries.

Create similar modules for jewellery, gifts, crockery, bike rentals and other categories.

Keep all scripts editable through the dashboard.

# 7. DASHBOARD DESIGN

Create a premium, professional SaaS-style dashboard.

Brand:
Nirman Studio.

Suggested theme:
- Dark navy/black.
- White.
- Gold accent.
- Clean typography.
- Responsive design.

Dashboard pages:

A. OVERVIEW

Show:
- Total leads.
- Calls attempted.
- Calls completed.
- Interested leads.
- Follow-ups required.
- Meetings requested.
- Opted-out leads.

B. LEADS MANAGEMENT

Allow me to:
- Add a lead manually.
- Import CSV/Excel.
- Edit shop information.
- Add custom instructions.
- Record consent status and evidence.
- Filter by category.
- Filter by city.
- Search phone numbers.
- View lead history.

C. CALLING CENTER

Show:
- Lead details.
- Call status.
- Call duration.
- Live transcript when available.
- AI agent status.
- Call result.

Add:
- Individual call action.
- Manual approval before initiating a call.
- Stop/cancel functionality where supported.
- Test call mode.

Never enable unrestricted bulk promotional calling.

D. CALL HISTORY

Store:
- Date.
- Lead.
- Call duration.
- Transcript.
- AI summary.
- Call outcome.
- Follow-up date.
- Recording URL, only where lawful and appropriately consented.

E. KNOWLEDGE BASE

Allow me to add and edit:

- Company information.
- Services.
- Pricing.
- FAQs.
- Category-specific pitches.
- Objection handling.
- Case studies.
- Website links.
- Portfolio examples.

The AI must use this information when responding.

F. AI SETTINGS

Allow configuration of:
- Gemini API key.
- Model selection.
- Voice configuration.
- Language preferences.
- Speaking speed.
- Greeting.
- Maximum call duration.
- Conversation instructions.
- Telephony credentials.

Never expose API keys in frontend code.

# 8. DATABASE DESIGN

Create appropriate PostgreSQL tables.

Suggested tables:

1. users
2. leads
3. businesses
4. call_sessions
5. call_transcripts
6. call_summaries
7. knowledge_base
8. pitch_templates
9. follow_ups
10. call_consents
11. do_not_call
12. agent_settings

Use proper relationships, timestamps, validation and indexes.

Store credentials only as server-side secrets.

Implement Row Level Security.

# 9. VOICE ARCHITECTURE

Create a modular architecture:

Telephony Provider
    ↓
Incoming/Outgoing Audio Stream
    ↓
WebSocket Voice Gateway
    ↓
Gemini Live Session
    ↓
Audio Response
    ↓
Telephony Provider
    ↓
Shopkeeper

Requirements:

- Bidirectional audio streaming.
- Low latency.
- Voice activity detection.
- Natural turn-taking.
- Interruption handling.
- Background noise tolerance.
- Conversation timeout handling.
- Call disconnect detection.
- Retry/error handling.
- Session cleanup.

Do not unnecessarily convert audio to text and back if the selected speech-to-speech model supports direct audio interaction.

Keep separate modules for telephony, AI, audio processing, lead management and conversation state.

# 10. CALL ANALYTICS

After each completed call, generate structured information:

{
  "lead_status": "interested | not_interested | follow_up | callback_requested | wrong_number | no_answer | opted_out",
  "shop_category": "",
  "preferred_language": "",
  "interest_level": "high | medium | low",
  "main_objection": "",
  "services_interested_in": [],
  "meeting_requested": false,
  "callback_requested": false,
  "callback_time": null,
  "conversation_summary": "",
  "next_action": ""
}

Use schema validation before saving the result.

# 11. SECURITY AND COMPLIANCE

Implement:

- Secure authentication.
- API key protection.
- Server-side secret management.
- Rate limits.
- Audit logs.
- Consent tracking.
- Do-not-call suppression.
- Manual calling approval.
- Explicit opt-out handling.
- Call recording controls.
- Data deletion controls.
- Secure webhook verification.

Do not make promotional calls to leads without the required verified consent and compliant telecom arrangements.

Do not allow an opted-out lead to be called again.

Do not automatically dial a CSV import.

# 12. DEVELOPMENT PHASES

Build the application in these phases.

PHASE 1:
Build the complete dashboard UI, authentication, database schema and lead management.

PHASE 2:
Implement the knowledge base, pitch templates and Nirman Studio AI sales prompt.

PHASE 3:
Implement Gemini Live integration and a browser-based voice testing environment. Test Hindi, English and Hinglish conversations.

PHASE 4:
Implement the telephony provider adapter and webhook architecture.

PHASE 5:
Implement authorized individual outbound calling, consent checks and call management.

PHASE 6:
Implement transcripts, call summaries, lead qualification and follow-ups.

PHASE 7:
Test all components, handle errors, improve latency, secure the application and prepare deployment.

# 13. IMPORTANT DEVELOPMENT RULES

1. First inspect the existing repository and environment.
2. Do not overwrite working code without understanding it.
3. Create a proper architecture document.
4. Use TypeScript throughout.
5. Use reusable components.
6. Avoid unnecessary dependencies.
7. Never hardcode credentials.
8. Create .env.example.
9. Document every API integration.
10. Write tests for important functionality.
11. Maintain a clear README.
12. Do not claim a feature works until it has been tested.
13. Do not silently substitute mock calls for real calls.
14. Clearly distinguish simulated calls from real telephone calls.
15. If a provider requires paid credentials, implement the adapter and a mock testing mode rather than pretending it is free.

# 14. FINAL EXPECTED RESULT

I want a working Nirman Studio AI calling platform where:

- I can add shopkeeper information.
- I can provide a customized pitch.
- The AI knows Nirman Studio.
- The AI speaks naturally in an Indian female voice.
- I can test conversations before deployment.
- I can initiate authorized phone calls.
- The AI can understand and respond to shopkeepers.
- I can see call transcripts and summaries.
- I can identify interested prospects.
- I can manage callbacks and follow-ups.
- I can continuously improve the AI's sales knowledge without retraining the underlying model.

Start by inspecting the repository and presenting the proposed architecture, implementation phases, required credentials and any technical blockers.

Then begin Phase 1.

Do not attempt to build everything in one untested step. Complete, test and document each phase before moving to the next.