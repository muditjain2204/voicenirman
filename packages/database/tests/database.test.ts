import { describe, expect, it } from "vitest";
import {
  callSummaryAnalyticsSchema,
  evaluateDialEligibility,
  parseLeadImportRows,
  validateAndNormalizeLead,
} from "../src/index";

describe("validateAndNormalizeLead", () => {
  it("normalizes valid shopkeeper lead input", () => {
    const res = validateAndNormalizeLead({
      shopkeeper_name: "Ramesh Ji",
      phone_raw: "98765 43210",
      shop_name: "Kashi Silk Sarees",
      shop_category: "saree_shop",
      city: "Varanasi",
      consent_status: "verified",
      consent_evidence: "WhatsApp opt-in #12",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.phone_e164).toBe("+919876543210");
      expect(res.data.shop_category).toBe("saree_shop");
    }
  });

  it("rejects missing shop name or invalid phone", () => {
    expect(
      validateAndNormalizeLead({
        phone_raw: "12345",
        shop_name: "A",
        shop_category: "other",
        city: "Jaipur",
      }).ok
    ).toBe(false);
  });
});

describe("parseLeadImportRows", () => {
  it("parses CSV/Excel rows, resolves category aliases, and blocks auto-verified consent without evidence", () => {
    const results = parseLeadImportRows([
      {
        shop_name: "Royal Saree Emporium",
        phone: "9811122233",
        category: "Saree Shops",
        city: "Delhi",
        consent_status: "verified",
      },
      {
        shop_name: "Duplicate Shop",
        phone: "+919811122233",
        category: "Tailor",
        city: "Delhi",
      },
      {
        shop_name: "Bad Phone Shop",
        phone: "12345",
        category: "Furniture",
        city: "Pune",
      },
    ]);

    expect(results).toHaveLength(3);
    expect(results[0]!.valid).toBe(true);
    expect(results[0]!.lead?.shop_category).toBe("saree_shop");
    expect(results[0]!.lead?.consent_status).toBe("pending");
    expect(results[1]!.valid).toBe(false);
    expect(results[1]!.error).toContain("Duplicate phone");
    expect(results[2]!.valid).toBe(false);
  });
});

describe("evaluateDialEligibility", () => {
  it("blocks opted-out and DNC leads even in simulation", () => {
    const res = evaluateDialEligibility({
      optedOut: true,
      inDoNotCallList: true,
      consentStatus: "verified",
      liveTelephonyEnabled: true,
      isSimulationMode: true,
    });
    expect(res.allowed).toBe(false);
    expect(res.reasons.length).toBeGreaterThanOrEqual(2);
  });

  it("blocks live PSTN calls without verified consent or live telephony flag", () => {
    const res = evaluateDialEligibility({
      optedOut: false,
      inDoNotCallList: false,
      consentStatus: "pending",
      liveTelephonyEnabled: false,
      isSimulationMode: false,
    });
    expect(res.allowed).toBe(false);
    expect(res.reasons).toHaveLength(2);
  });

  it("allows live PSTN call only when all compliance gates pass", () => {
    const res = evaluateDialEligibility({
      optedOut: false,
      inDoNotCallList: false,
      consentStatus: "verified",
      liveTelephonyEnabled: true,
      isSimulationMode: false,
    });
    expect(res.allowed).toBe(true);
    expect(res.reasons).toEqual([]);
  });
});

describe("callSummaryAnalyticsSchema", () => {
  it("validates structured post-call JSON matching prompt.md section 10", () => {
    const parsed = callSummaryAnalyticsSchema.safeParse({
      lead_status: "interested",
      shop_category: "saree_shop",
      preferred_language: "hinglish",
      interest_level: "high",
      main_objection: "Asked about timeline",
      services_interested_in: ["Business website development", "Instagram management"],
      meeting_requested: true,
      callback_requested: false,
      callback_time: null,
      conversation_summary: "Owner wants bridal saree catalogue website.",
      next_action: "Schedule demo call tomorrow at 4 PM IST.",
    });
    expect(parsed.success).toBe(true);
  });
});
