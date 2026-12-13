import { describe, expect, it } from "vitest";
import { SHOP_CATEGORIES } from "@nirman/shared";
import {
  assembleSalesPrompt,
  DEFAULT_KNOWLEDGE_ENTRIES,
  DEFAULT_PITCH_TEMPLATES,
  findDefaultPitchTemplate,
} from "../src/index";

describe("sales-knowledge defaults", () => {
  it("provides a pitch template for every supported shop category", () => {
    for (const category of SHOP_CATEGORIES) {
      const tpl = findDefaultPitchTemplate(category);
      expect(tpl.shop_category).toBe(category);
      expect(tpl.key_benefits.length).toBeGreaterThan(0);
      expect(tpl.sample_pitch.length).toBeGreaterThan(20);
    }
    expect(DEFAULT_PITCH_TEMPLATES.length).toBe(SHOP_CATEGORIES.length);
  });

  it("includes core Nirman Studio rules and AI disclosure in default knowledge", () => {
    const faq = DEFAULT_KNOWLEDGE_ENTRIES.find((e) => e.entry_type === "faq");
    expect(faq?.content).toContain("AI calling assistant");
  });
});

describe("assembleSalesPrompt", () => {
  it("injects lead details, custom pitch instructions, active knowledge, and category pitch", () => {
    const prompt = assembleSalesPrompt({
      lead: {
        shopkeeperName: "Mahesh Ji",
        shopName: "Shree Banarasi Silk House",
        shopCategory: "saree_shop",
        city: "Varanasi",
        shopInfo: "Bridal silk sarees",
        currentOnlineStatus: "No website",
        customPitchInstructions: "Highlight bridal catalogue on WhatsApp.",
      },
      agentConfig: {
        voiceName: "Aoede",
        languagePreference: "hinglish_hindi_english",
        speakingSpeed: "medium",
        greetingText: "Namaste ji! Main Nirman Studio ki AI assistant bol rahi hoon.",
        maxCallDurationSeconds: 360,
        extraSystemInstructions: "Keep responses under 2 sentences per turn.",
      },
      knowledgeEntries: [
        {
          entry_type: "service",
          title: "Active Service",
          content: "Website development",
          is_active: true,
          sort_order: 1,
        },
        {
          entry_type: "service",
          title: "Paused Service",
          content: "Should not appear",
          is_active: false,
          sort_order: 2,
        },
      ],
    });

    expect(prompt).toContain("Shree Banarasi Silk House");
    expect(prompt).toContain("Mahesh Ji");
    expect(prompt).toContain("Highlight bridal catalogue on WhatsApp.");
    expect(prompt).toContain("Active Service");
    expect(prompt).not.toContain("Paused Service");
    expect(prompt).toContain("Saree Shops Pitch");
    expect(prompt).toContain("Keep responses under 2 sentences per turn.");
    expect(prompt).toContain("never pretend to be human");
  });
});
