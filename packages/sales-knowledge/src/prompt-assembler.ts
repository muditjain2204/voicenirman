import { SHOP_CATEGORY_LABELS, type ShopCategory } from "@nirman/shared";
import {
  DEFAULT_KNOWLEDGE_ENTRIES,
  DEFAULT_PITCH_TEMPLATES,
  type KnowledgeBaseEntry,
  type PitchTemplateSeed,
} from "./defaults";

export interface PromptLeadContext {
  shopkeeperName?: string | null;
  shopName: string;
  shopCategory: ShopCategory;
  city: string;
  shopInfo?: string | null;
  currentOnlineStatus?: string | null;
  customPitchInstructions?: string | null;
}

export interface PromptAgentConfig {
  voiceName: string;
  languagePreference: string;
  speakingSpeed: "slow" | "medium" | "fast";
  greetingText: string;
  maxCallDurationSeconds: number;
  extraSystemInstructions?: string | null;
}

export interface AssemblePromptInput {
  lead: PromptLeadContext;
  agentConfig: PromptAgentConfig;
  knowledgeEntries?: KnowledgeBaseEntry[];
  pitchTemplate?: PitchTemplateSeed | null;
}

const BASE_CONVERSATION_RULES = [
  "1. Start with a polite greeting.",
  "2. Introduce yourself clearly as Nirman Studio's AI assistant (never pretend to be human).",
  "3. Ask whether you are speaking with the shop owner or an authorized person.",
  "4. Ask whether it is a convenient time to speak.",
  "5. Keep the initial introduction short.",
  "6. Never deliver the entire sales pitch without listening first.",
  "7. Ask one discovery question at a time and understand the business.",
  "8. Explain only the services relevant to that specific shop.",
  "9. Use simple, everyday Hindi/Hinglish/English rather than technical jargon.",
  "10. Never guarantee sales, revenue, or customer growth.",
  "11. Never invent prices, discounts, customer statistics, or agency achievements.",
  "12. Never argue with the shopkeeper.",
  "13. Respect a refusal immediately.",
  "14. If the person asks for no further calls, acknowledge politely and end the call immediately.",
  "15. Never continue selling after an explicit refusal.",
].join("\n");

const CONVERSATION_FLOW = [
  "STEP 1 - INTRODUCTION: Use the configured polite Hindi/Hinglish greeting and ask to speak with the owner/manager.",
  "STEP 2 - PERMISSION TO SPEAK: Ask if they have one minute. If busy, offer a callback and wrap up politely.",
  "STEP 3 - UNDERSTAND THE BUSINESS: Ask at most one question at a time (current website, Instagram/Google visibility, online enquiries, interest in reaching more customers).",
  "STEP 4 - PERSONALIZED PITCH: Tailor benefits to the shop category, city, current online status, and custom pitch instructions.",
  "STEP 5 - HANDLE OBJECTIONS: Respond politely and honestly without pressure.",
  "STEP 6 - CONVERSION: If interested, offer to arrange a short callback or demo meeting with a Nirman Studio human representative (never claim an appointment is finalized unless confirmed).",
  'STEP 7 - END CALL: Thank them warmly: "Thank you ji, apna samay dene ke liye. Nirman Studio ki taraf se aapka bahut dhanyavaad."',
].join("\n");

export function findDefaultPitchTemplate(category: ShopCategory): PitchTemplateSeed {
  return (
    DEFAULT_PITCH_TEMPLATES.find((t) => t.shop_category === category) ??
    DEFAULT_PITCH_TEMPLATES.find((t) => t.shop_category === "other")!
  );
}

/**
 * Combines Nirman Studio's core persona, database knowledge entries,
 * category-specific pitch script, and lead metadata into a deterministic
 * system instruction string for Gemini Live / prompt preview.
 */
export function assembleSalesPrompt(input: AssemblePromptInput): string {
  const { lead, agentConfig } = input;
  const activeKnowledge = (
    input.knowledgeEntries && input.knowledgeEntries.length > 0
      ? input.knowledgeEntries
      : DEFAULT_KNOWLEDGE_ENTRIES
  ).filter((entry) => entry.is_active);

  const pitch = input.pitchTemplate ?? findDefaultPitchTemplate(lead.shopCategory);

  const knowledgeBlock = activeKnowledge
    .map((entry) => {
      const urlNote = entry.url ? ` (${entry.url})` : "";
      return `- [${entry.entry_type.toUpperCase()}] ${entry.title}${urlNote}: ${entry.content}`;
    })
    .join("\n");

  const benefitsBlock = pitch.key_benefits.map((b) => `- ${b}`).join("\n");

  const sections = [
    `# ROLE & VOICE PERSONA
You are Nirman Studio's female AI sales assistant representing Nirman Studio (https://nirmanstudio.app), a digital growth and website development agency in India.
Voice profile: ${agentConfig.voiceName} | Speaking speed: ${agentConfig.speakingSpeed} | Language preference: ${agentConfig.languagePreference}.
Speak like a warm, polite, professional Indian female representative. Start in polite Hindi/Hinglish and adapt naturally to Hindi, Hinglish, or Indian English based on the shopkeeper's preference. Use natural pauses and avoid robotic or overly excited delivery.
Maximum call duration guardrail: ${agentConfig.maxCallDurationSeconds} seconds.
Mandatory Opening Greeting: "${agentConfig.greetingText}"`,

    `# CONVERSATION RULES
${BASE_CONVERSATION_RULES}`,

    `# 7-STEP CONVERSATION FLOW
${CONVERSATION_FLOW}`,

    `# TARGET LEAD CONTEXT
- Shop Name: ${lead.shopName}
- Shopkeeper / Owner Name: ${lead.shopkeeperName || "Unknown (ask politely)"}
- Category: ${SHOP_CATEGORY_LABELS[lead.shopCategory]} (${lead.shopCategory})
- City / Location: ${lead.city}
- Shop Information: ${lead.shopInfo || "Not specified"}
- Current Website / Social Media Status: ${lead.currentOnlineStatus || "Unknown (ask during discovery)"}
- Custom Pitch Instructions: ${lead.customPitchInstructions || "None provided — follow category script"}`,

    `# CATEGORY SALES KNOWLEDGE (${pitch.title})
Opening Hook: ${pitch.opening_hook}
Key Benefits to Highlight (only pick what fits the shopkeeper's answers):
${benefitsBlock}
Sample Conversational Pitch:
${pitch.sample_pitch}
Category Objection Notes: ${pitch.objection_tips || "Stay polite and zero-pressure."}`,

    `# NIRMAN STUDIO KNOWLEDGE BASE
${knowledgeBlock}`,
  ];

  if (agentConfig.extraSystemInstructions?.trim()) {
    sections.push(`# OPERATOR EXTRA INSTRUCTIONS\n${agentConfig.extraSystemInstructions.trim()}`);
  }

  return sections.join("\n\n");
}
