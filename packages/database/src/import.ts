import {
  CONSENT_STATUSES,
  SHOP_CATEGORIES,
  type ConsentStatus,
  type ShopCategory,
} from "@nirman/shared";
import { validateAndNormalizeLead, type NormalizedLeadRecord } from "./schema";

export interface RawImportRow {
  [key: string]: unknown;
}

export interface ParsedImportRowResult {
  rowNumber: number;
  valid: boolean;
  lead?: NormalizedLeadRecord;
  error?: string;
  raw: RawImportRow;
}

const CATEGORY_ALIASES: Record<string, ShopCategory> = {
  saree: "saree_shop",
  "saree shop": "saree_shop",
  "saree shops": "saree_shop",
  tailor: "tailor_shop",
  "tailor shop": "tailor_shop",
  "traditional tailor": "tailor_shop",
  "traditional tailor shop": "tailor_shop",
  furniture: "furniture_showroom",
  "furniture showroom": "furniture_showroom",
  readymade: "readymade_clothing",
  clothing: "readymade_clothing",
  "readymade clothing": "readymade_clothing",
  "readymade clothing shop": "readymade_clothing",
  crockery: "crockery_shop",
  "crockery shop": "crockery_shop",
  gift: "gift_shop",
  "gift shop": "gift_shop",
  gifts: "gift_shop",
  restaurant: "restaurant",
  restaurants: "restaurant",
  cafe: "restaurant",
  "bike rental": "bike_rental",
  "bike rentals": "bike_rental",
  jewellery: "jewellery_shop",
  jewelry: "jewellery_shop",
  "jewellery shop": "jewellery_shop",
  retailer: "local_retailer",
  "local retailer": "local_retailer",
  other: "other",
};

function normalizeHeaderKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[\s\-/]+/g, "_");
}

function getField(normalizedMap: Record<string, string>, candidates: string[]): string {
  for (const key of candidates) {
    const val = normalizedMap[key];
    if (val !== undefined && val !== "") {
      return val;
    }
  }
  return "";
}

export function resolveShopCategory(rawCategory: string): ShopCategory {
  const cleaned = rawCategory.trim().toLowerCase();
  if ((SHOP_CATEGORIES as readonly string[]).includes(cleaned)) {
    return cleaned as ShopCategory;
  }
  const normalizedSpaces = cleaned.replace(/_/g, " ");
  if (CATEGORY_ALIASES[cleaned]) {
    return CATEGORY_ALIASES[cleaned];
  }
  if (CATEGORY_ALIASES[normalizedSpaces]) {
    return CATEGORY_ALIASES[normalizedSpaces];
  }
  return "other";
}

export function resolveConsentStatus(rawConsent: string): ConsentStatus {
  const cleaned = rawConsent.trim().toLowerCase();
  if ((CONSENT_STATUSES as readonly string[]).includes(cleaned)) {
    return cleaned as ConsentStatus;
  }
  return "pending";
}

/**
 * Parses and validates imported CSV/Excel lead rows.
 * Note: Imported rows NEVER auto-upgrade consent to "verified" unless explicitly
 * provided with consent_evidence, and NEVER auto-dial.
 */
export function parseLeadImportRows(rows: RawImportRow[]): ParsedImportRowResult[] {
  const seenPhones = new Set<string>();

  return rows.map((raw, idx) => {
    const rowNumber = idx + 1;
    const normalizedMap: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      normalizedMap[normalizeHeaderKey(k)] = v === null || v === undefined ? "" : String(v).trim();
    }

    const phoneRaw = getField(normalizedMap, [
      "phone",
      "phone_number",
      "phone_raw",
      "mobile",
      "contact",
      "whatsapp",
    ]);
    const shopName = getField(normalizedMap, ["shop_name", "business_name", "shop", "name"]);
    const shopkeeperName = getField(normalizedMap, [
      "shopkeeper_name",
      "owner_name",
      "owner",
      "contact_name",
    ]);
    const rawCategory = getField(normalizedMap, ["shop_category", "category", "business_type"]);
    const city = getField(normalizedMap, ["city", "location", "city_location", "area"]);
    const shopInfo = getField(normalizedMap, ["shop_info", "description", "notes", "info"]);
    const currentOnlineStatus = getField(normalizedMap, [
      "current_online_status",
      "website_status",
      "online_status",
      "website",
      "instagram",
    ]);
    const customPitch = getField(normalizedMap, [
      "custom_pitch_instructions",
      "pitch_instructions",
      "custom_pitch",
    ]);
    const rawConsent = getField(normalizedMap, ["consent_status", "consent"]);
    const consentSource = getField(normalizedMap, ["consent_source"]);
    const consentEvidence = getField(normalizedMap, ["consent_evidence", "consent_note"]);

    // Never allow verified consent from bulk CSV without explicit evidence text
    let consentStatus = resolveConsentStatus(rawConsent);
    if (consentStatus === "verified" && !consentEvidence) {
      consentStatus = "pending";
    }

    const result = validateAndNormalizeLead({
      shopkeeper_name: shopkeeperName || null,
      phone_raw: phoneRaw,
      shop_name: shopName,
      shop_category: resolveShopCategory(rawCategory),
      city,
      shop_info: shopInfo || null,
      current_online_status: currentOnlineStatus || null,
      custom_pitch_instructions: customPitch || null,
      consent_status: consentStatus,
      consent_source: consentSource || "csv_excel_import",
      consent_evidence: consentEvidence || null,
    });

    if (!result.ok) {
      return { rowNumber, valid: false, error: result.error, raw };
    }

    if (seenPhones.has(result.data.phone_e164)) {
      return {
        rowNumber,
        valid: false,
        error: `Duplicate phone number in import batch (${result.data.phone_e164}).`,
        raw,
      };
    }

    seenPhones.add(result.data.phone_e164);
    return { rowNumber, valid: true, lead: result.data, raw };
  });
}
