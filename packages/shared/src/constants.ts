export const SHOP_CATEGORIES = [
  "saree_shop",
  "tailor_shop",
  "furniture_showroom",
  "readymade_clothing",
  "crockery_shop",
  "gift_shop",
  "restaurant",
  "bike_rental",
  "jewellery_shop",
  "local_retailer",
  "other",
] as const;

export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

export const SHOP_CATEGORY_LABELS: Record<ShopCategory, string> = {
  saree_shop: "Saree Shop",
  tailor_shop: "Traditional Tailor Shop",
  furniture_showroom: "Furniture Showroom",
  readymade_clothing: "Readymade Clothing",
  crockery_shop: "Crockery Shop",
  gift_shop: "Gift Shop",
  restaurant: "Restaurant",
  bike_rental: "Bike Rental",
  jewellery_shop: "Jewellery Shop",
  local_retailer: "Local Retailer",
  other: "Other SMB",
};

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "interested",
  "follow_up",
  "callback_requested",
  "not_interested",
  "wrong_number",
  "no_answer",
  "opted_out",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  interested: "Interested",
  follow_up: "Follow-up Required",
  callback_requested: "Callback Requested",
  not_interested: "Not Interested",
  wrong_number: "Wrong Number",
  no_answer: "No Answer",
  opted_out: "Opted Out (DNC)",
};

export const CONSENT_STATUSES = ["pending", "verified", "denied", "revoked"] as const;
export type ConsentStatus = (typeof CONSENT_STATUSES)[number];

export const CONSENT_STATUS_LABELS: Record<ConsentStatus, string> = {
  pending: "Pending Verification",
  verified: "Verified Consent",
  denied: "Denied",
  revoked: "Revoked",
};

export const NIRMAN_SERVICES = [
  "Business website development",
  "Landing page development",
  "Ecommerce website development",
  "Instagram management",
  "Facebook management",
  "SEO",
  "GEO (Generative Engine Optimization)",
  "AEO (Answer Engine Optimization)",
] as const;
