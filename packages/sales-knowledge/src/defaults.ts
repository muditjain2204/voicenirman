import type { ShopCategory } from "@nirman/shared";

export type KnowledgeEntryType =
  | "company_info"
  | "service"
  | "pricing"
  | "faq"
  | "objection"
  | "case_study"
  | "portfolio_link";

export const KNOWLEDGE_ENTRY_TYPES: KnowledgeEntryType[] = [
  "company_info",
  "service",
  "pricing",
  "faq",
  "objection",
  "case_study",
  "portfolio_link",
];

export const KNOWLEDGE_ENTRY_LABELS: Record<KnowledgeEntryType, string> = {
  company_info: "Company Info",
  service: "Service",
  pricing: "Pricing Guidance",
  faq: "FAQ",
  objection: "Objection Handling",
  case_study: "Case Study",
  portfolio_link: "Portfolio / Website Link",
};

export interface KnowledgeBaseEntry {
  id?: string;
  entry_type: KnowledgeEntryType;
  title: string;
  content: string;
  url?: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface PitchTemplateSeed {
  shop_category: ShopCategory;
  title: string;
  opening_hook: string;
  key_benefits: string[];
  sample_pitch: string;
  objection_tips: string;
  is_active: boolean;
}

export const DEFAULT_KNOWLEDGE_ENTRIES: KnowledgeBaseEntry[] = [
  {
    entry_type: "company_info",
    title: "About Nirman Studio",
    content:
      "Nirman Studio is an Indian digital growth and website development agency helping local shops and SMBs establish a trusted online presence and attract more genuine customer enquiries.",
    url: "https://nirmanstudio.app",
    is_active: true,
    sort_order: 1,
  },
  {
    entry_type: "service",
    title: "Website & Ecommerce Development",
    content:
      "Business websites, high-converting landing pages, and full ecommerce/catalogue websites with direct WhatsApp enquiry buttons and mobile-first Indian UX.",
    url: "https://nirmanstudio.app",
    is_active: true,
    sort_order: 2,
  },
  {
    entry_type: "service",
    title: "Social Media Management (Instagram & Facebook)",
    content:
      "Consistent Instagram and Facebook posts, reels strategy, festive campaign creatives, and local store promotion to showcase new collections and offers.",
    url: null,
    is_active: true,
    sort_order: 3,
  },
  {
    entry_type: "service",
    title: "Search & AI Visibility (SEO, GEO, AEO)",
    content:
      "Search Engine Optimization (SEO) for Google Search & Maps visibility, plus Generative Engine Optimization (GEO) and Answer Engine Optimization (AEO) so buyers find your shop on modern AI search tools.",
    url: null,
    is_active: true,
    sort_order: 4,
  },
  {
    entry_type: "pricing",
    title: "Pricing Policy",
    content:
      "Never invent or quote fixed arbitrary prices or discounts on the call. Explain that pricing depends on the shop's exact needs (simple catalogue vs ecommerce vs monthly marketing) and offer a short walkthrough call with our human specialist to share transparent options.",
    url: null,
    is_active: true,
    sort_order: 5,
  },
  {
    entry_type: "faq",
    title: "Who are you and why are you calling?",
    content:
      "Always clearly state: 'Main Nirman Studio ki AI calling assistant hoon. Hum local businesses ko websites aur digital marketing ke through online presence banane mein help karte hain.' Never pretend to be human.",
    url: null,
    is_active: true,
    sort_order: 6,
  },
  {
    entry_type: "objection",
    title: "It's too expensive",
    content:
      "Acknowledge politely: 'Bilkul samajh sakti hoon ji. Hum chhote aur medium businesses ke budget ke hisaab se simple options rakhte hain. Aap bina kisi commitment ke ek 10-minute demo dekh sakte hain.'",
    url: null,
    is_active: true,
    sort_order: 7,
  },
  {
    entry_type: "objection",
    title: "We already have customers / We don't need a website",
    content:
      "Validate their success: 'Bahut achhi baat hai ji ki aapka offline kaam achha chal raha hai. Website aur Google presence ka fayda yeh hai ki jo naye log aas-paas search karte hain, woh aapko aasani se dhoondh paate hain aur WhatsApp par seedha enquiry kar sakte hain.'",
    url: null,
    is_active: true,
    sort_order: 8,
  },
  {
    entry_type: "objection",
    title: "We already have Instagram",
    content:
      "Explain complementarily: 'Instagram hona bahut achha hai! Ek website aapke Instagram bio mein catalogue aur WhatsApp enquiry ki tarah kaam karti hai, aur Google search par bhi customers ko laati hai.'",
    url: null,
    is_active: true,
    sort_order: 9,
  },
  {
    entry_type: "objection",
    title: "Will this guarantee more customers?",
    content:
      "Stay honest per rules: 'Hum kabhi fake guarantee nahi dete ji. Online presence aur sahi marketing se aapki shop zyada logon tak pahunchti hai aur enquiries ka chance badhta hai, par final conversion aapki quality aur service par depend karta hai.'",
    url: null,
    is_active: true,
    sort_order: 10,
  },
  {
    entry_type: "objection",
    title: "We will think about it / Send me details / How can I trust you?",
    content:
      "Stay respectful and zero-pressure: 'Koi jaldi nahi hai ji. Aap nirmanstudio.app par hamara kaam dekh sakte hain, aur agar aap chahein toh main aapko ek chhote callback ya portfolio link ke liye note kar sakti hoon.'",
    url: "https://nirmanstudio.app",
    is_active: true,
    sort_order: 11,
  },
];

export const DEFAULT_PITCH_TEMPLATES: PitchTemplateSeed[] = [
  {
    shop_category: "saree_shop",
    title: "Saree Shops Pitch",
    opening_hook:
      "Aajkal bridal aur festive saree buyers shop par aane se pehle phone par designs dekhna pasand karte hain.",
    key_benefits: [
      "Online saree catalogues organized by silk, bridal, and festive collections",
      "High-clarity product photographs and short drape videos",
      "Direct WhatsApp enquiry integration for outstation & local buyers",
      "Shop location, timings, and contact details on Google",
      "Instagram and Facebook presence for new arrivals",
      "Reaching customers beyond the immediate locality",
    ],
    sample_pitch:
      "Hum aapki saree shop ke liye ek clean online saree catalogue aur Instagram showcase bana sakte hain, jahan customers bridal aur festive designs dekh kar seedha WhatsApp par enquiry bhej sakein — isse aas-paas aur doosre shehron ke buyers bhi aapko dhoondh paate hain.",
    objection_tips:
      "If they say 'log kapda chhoo kar lete hain', agree politely and explain online catalogue brings footfall into the showroom.",
    is_active: true,
  },
  {
    shop_category: "tailor_shop",
    title: "Traditional Tailor Shops Pitch",
    opening_hook:
      "Naye customers ko aksar bharosemand tailor aur unke stitching designs online dhoondhne mein mushkil hoti hai.",
    key_benefits: [
      "Showing stitching designs and fabric customization options",
      "Showcasing previous bespoke work and fitting quality",
      "Online appointment and measurement enquiry options",
      "Displaying custom bridal, ethnic, or formal tailoring services",
      "Helping new customers in your city discover the shop on Google",
    ],
    sample_pitch:
      "Nirman Studio aapki tailor shop ke liye ek showcase website bana sakta hai jahan aapke stitching designs, fabric options aur pichhle kaam ki photos dikhein, aur naye customers online appointment ya WhatsApp enquiry book kar sakein.",
    objection_tips:
      "Focus on attracting high-value custom/bridal stitching orders rather than altering small repairs.",
    is_active: true,
  },
  {
    shop_category: "furniture_showroom",
    title: "Furniture Showrooms Pitch",
    opening_hook:
      "Bade furniture purchases se pehle families online sofas, beds aur dining sets ki photos aur dimensions compare karti hain.",
    key_benefits: [
      "Online product catalogues with categories (Sofa, Bed, Dining, Office)",
      "Clear furniture photographs and material/wood descriptions",
      "Showroom location, directions, and contact information",
      "Direct enquiries through WhatsApp for custom sizing",
      "Social media product promotions for local home buyers",
    ],
    sample_pitch:
      "Aapke showroom ke liye hum ek digital furniture catalogue aur local social media presence bana sakte hain jahan customers ghar baithe photos aur details dekh kar WhatsApp par price pooch sakein aur showroom visit karein.",
    objection_tips:
      "Highlight that showroom visits convert faster when buyers already shortlisted 2–3 models online.",
    is_active: true,
  },
  {
    shop_category: "restaurant",
    title: "Restaurants & Cafes Pitch",
    opening_hook:
      "Jab log aas-paas khana search karte hain, toh Google par digital menu aur food photos dekh kar restaurant choose karte hain.",
    key_benefits: [
      "Mobile-friendly digital menu",
      "Appetizing food photography showcase",
      "Location, timings, and contact information on Google",
      "Table booking and party order enquiry options",
      "Google visibility (SEO/GEO/AEO) and social media promotions",
    ],
    sample_pitch:
      "Hum aapke restaurant ke liye ek fast digital menu, Google visibility aur Instagram food promotion set up kar sakte hain, taaki naye customers menu dekh kar seedha table ya party booking ki enquiry karein.",
    objection_tips:
      "If they mention Swiggy/Zomato, highlight direct table bookings & catering enquiries without aggregator commissions.",
    is_active: true,
  },
  {
    shop_category: "readymade_clothing",
    title: "Readymade Clothing Shops Pitch",
    opening_hook:
      "Fashion buyers naye arrivals aur festive collections sabse pehle Instagram aur phone par check karte hain.",
    key_benefits: [
      "Organized clothing collections (Men, Women, Kids)",
      "Highlighting seasonal and weekly new arrivals",
      "Clean online product catalogues",
      "Instagram marketing for local reach",
      "Quick online and WhatsApp enquiries",
    ],
    sample_pitch:
      "Hum aapke clothing store ke naye arrivals aur collections ko ek simple online catalogue aur Instagram marketing ke saath showcase karne mein help karte hain, jisse local shoppers easily connect kar sakein.",
    objection_tips:
      "Emphasize weekly new-arrival showcases so repeat buyers visit the store more often.",
    is_active: true,
  },
  {
    shop_category: "jewellery_shop",
    title: "Jewellery Shops Pitch",
    opening_hook:
      "Jewellery kharidne se pehle customers trusted showroom aur latest designs online check karte hain.",
    key_benefits: [
      "Bridal, gold, diamond, and silver design galleries",
      "Trust-building showroom story, certification notes, and location",
      "Appointment & WhatsApp enquiry integration",
      "Google & AI search visibility for city jewellery searches",
      "Festive Instagram/Facebook campaign creatives",
    ],
    sample_pitch:
      "Jewellery showrooms ke liye hum ek premium digital design catalogue aur Google presence banate hain jisse customers aapke bridal aur festive designs dekh kar appointment book kar sakein.",
    objection_tips:
      "Never suggest displaying live fluctuating gold rates unless manually managed; focus on design trust and appointments.",
    is_active: true,
  },
  {
    shop_category: "gift_shop",
    title: "Gift Shops Pitch",
    opening_hook:
      "Birthday, wedding aur corporate gifting ke liye log aksar urgent options Google aur Instagram par dhoondhte hain.",
    key_benefits: [
      "Curated gift hampers and personalized gift catalogues",
      "Occasion-wise categories (Wedding, Corporate, Birthday)",
      "Fast WhatsApp custom gift enquiries",
      "Local Google Maps & search visibility",
      "Instagram reels & festive hamper promotions",
    ],
    sample_pitch:
      "Aapki gift shop ke hampers aur personalized gifts ke liye hum ek online catalogue aur local Google/Instagram presence bana sakte hain, jisse corporate aur festive enquiries badh sakein.",
    objection_tips: "Highlight bulk/corporate gifting enquiries where higher ticket orders come from.",
    is_active: true,
  },
  {
    shop_category: "crockery_shop",
    title: "Crockery & Kitchenware Pitch",
    opening_hook:
      "Shaadi aur housewarming gifting ke liye log dinner sets aur premium crockery collections pehle online dekhna chahte hain.",
    key_benefits: [
      "Dinner sets, glassware, and gifting catalogue online",
      "Clear product photos and set details",
      "WhatsApp enquiry for bulk or wedding gifting orders",
      "Google location & local search visibility",
      "Social media showcase for festive offers",
    ],
    sample_pitch:
      "Hum aapki crockery shop ke dinner sets aur wedding gifting ranges ko online catalogue aur Google visibility ke through showcase karne mein madad kar sakte hain.",
    objection_tips: "Focus on wedding/gifting bulk enquiries and showroom discovery.",
    is_active: true,
  },
  {
    shop_category: "bike_rental",
    title: "Bike Rental Businesses Pitch",
    opening_hook:
      "Tourists aur daily commuters bike rental search karte waqt seedha Google par booking website aur WhatsApp number dhoondhte hain.",
    key_benefits: [
      "Fleet showcase (scooters, geared bikes, tourer models)",
      "Clear rental terms, pickup location, and documents checklist",
      "Instant WhatsApp booking & availability enquiry",
      "High Google search, Maps, and AI search (GEO/AEO) visibility",
      "Instagram travel reels & tourist reach",
    ],
    sample_pitch:
      "Bike rental businesses ke liye ek booking-ready landing page aur Google visibility bahut kaam aati hai — tourists aapki fleet aur pickup location dekh kar seedha WhatsApp par booking enquiry kar sakte hain.",
    objection_tips: "Emphasize capturing direct tourist bookings instead of paying high referral commissions.",
    is_active: true,
  },
  {
    shop_category: "local_retailer",
    title: "Local Retailers Pitch",
    opening_hook:
      "Aaj har local buyer kisi bhi shop par jaane se pehle Google par store timing, photos aur contact check karta hai.",
    key_benefits: [
      "Professional business website with store details & product highlights",
      "WhatsApp direct enquiry integration",
      "Google Search, SEO, GEO, and AEO local discovery",
      "Instagram & Facebook brand presence",
    ],
    sample_pitch:
      "Nirman Studio aapki shop ko ek simple, trustworthy website aur Google/Instagram presence dene mein help karta hai taaki aas-paas ke naye customers aapko aasani se contact kar sakein.",
    objection_tips: "Keep explanations simple and jargon-free.",
    is_active: true,
  },
  {
    shop_category: "other",
    title: "General SMB Pitch",
    opening_hook:
      "Ek strong online presence aapke business ko local aur nearby customers ke liye 24x7 discoverable banati hai.",
    key_benefits: [
      "Custom business website or high-converting landing page",
      "WhatsApp & phone enquiry integration",
      "Instagram & Facebook management",
      "SEO, GEO, and AEO search visibility",
    ],
    sample_pitch:
      "Hum businesses ke liye websites, landing pages, social media management aur Google/AI search visibility build karte hain taaki aapke potential customers aapko online easily dhoondh sakein.",
    objection_tips: "Ask 1–2 discovery questions first before pitching specific services.",
    is_active: true,
  },
];
