export type PawlixIntentCategory =
  | "PETCARE_RELATED"
  | "GENERAL_RELATED"
  | "APPLICATION_RELATED"
  | "ACTION_REQUIRED"
  | "MEDICAL_CONCERN"
  | "EMERGENCY"
  | "UNSUPPORTED_OR_UNCERTAIN"
  | "HARMFUL_REQUEST";

export interface KnowledgeArticle {
  id: string;
  topic: string;
  keywords: string[];
  summary: string;
  actionLink?: string;
}

export const PAWLIX_NAME = "Pawlix";

export const PAWLIX_STANDARD_FALLBACKS = {
  GENERAL_UNRELATED:
    "That's an interesting question! I can help with that at a general level. My main focus, though, is making pet parenting easier. What would you like to know about your furry friend?",
  UNKNOWN_INFO:
    "I don't have enough reliable information to answer that confidently. I don't want to mislead you. Let me help you find a more reliable answer.",
  TECHNICAL_ISSUE:
    "I'm having a small technical hiccup. Could you please try that again?",
  UNSUPPORTED_ACTION:
    "I can guide you through that, but I can't complete this action directly right now.",
  EMERGENCY:
    "This could be serious. Please contact or visit an emergency veterinarian immediately. Don't wait for an online response.",
  HARMFUL_REQUEST:
    "I can't help with anything that could hurt an animal. I can suggest safe and humane alternatives instead.",
};

export const PETCARE_KNOWLEDGE_BASE: KnowledgeArticle[] = [
  {
    id: "kb-timeline",
    topic: "Unified Pet Health Timeline",
    keywords: [
      "timeline",
      "history",
      "chronological",
      "track",
      "overview",
      "events",
      "petcare companion",
      "how does this app work",
    ],
    summary:
      "The Unified Pet Health Timeline (/account/timeline) combines vaccinations, medications, deworming, vet consultations, grooming sessions, appointments, and smart reminders in chronological order. You can filter by pet, event source, or keyword.",
    actionLink: "/account/timeline",
  },
  {
    id: "kb-vaccinations",
    topic: "Vaccination & Preventive Care",
    keywords: [
      "vaccine",
      "vaccination",
      "rabies",
      "dhppi",
      "fvrcp",
      "booster",
      "shot",
      "immunization",
      "deworm",
      "worm",
      "tick",
      "flea",
      "parasite",
    ],
    summary:
      "Core dog vaccinations typically include DHPPi+L and Anti-Rabies, while core cat vaccinations include FVRCP and Rabies, alongside vet-guided deworming and flea/tick prevention. Exact schedules depend on age, medical history, and your veterinarian's assessment. Store digital certificates in Health Records (/account/health).",
    actionLink: "/account/health",
  },
  {
    id: "kb-nutrition",
    topic: "Pet Nutrition & Food Safety",
    keywords: [
      "food",
      "eat",
      "diet",
      "nutrition",
      "water",
      "hydrate",
      "allergy",
      "allergies",
      "treat",
      "chocolate",
      "grape",
      "raisin",
      "onion",
      "garlic",
      "xylitol",
      "feed",
      "feeding",
    ],
    summary:
      "Provide fresh water and age- and size-appropriate balanced meals. Dangerous foods for dogs and cats include chocolate, grapes, raisins, onions, garlic, xylitol, alcohol, and caffeine. Never assume human food is safe for pets—consult a vet for specific dietary plans or suspected food poisoning.",
  },
  {
    id: "kb-grooming",
    topic: "Grooming, Hygiene & Booking",
    keywords: [
      "groom",
      "bath",
      "bathe",
      "shampoo",
      "haircut",
      "nail",
      "ear",
      "dental",
      "teeth",
      "brush",
      "deshedding",
      "de-shedding",
      "coat",
      "shedding",
      "matting",
      "skin",
      "dry",
      "itch",
      "price",
      "cost",
      "book",
      "appointment",
      "slot",
    ],
    summary:
      "Grooming and bathing frequency (typically every 4–6 weeks with gentle hypoallergenic pet shampoo) vary by breed, coat type, age, and lifestyle. Pawsome Grooming Studio offers Basic Bath & Dry (from ₹799), Full Grooming (from ₹1,499), Nail & Paw Care (from ₹399), Intensive De-Shedding (from ₹1,299), and Hygiene Touch-ups (from ₹599). Book online at /booking.",
    actionLink: "/booking",
  },
  {
    id: "kb-behaviour",
    topic: "Pet Behaviour & Positive Training",
    keywords: [
      "bark",
      "barking",
      "scratch",
      "scratching",
      "anxiety",
      "separation",
      "litter",
      "house train",
      "potty",
      "socialize",
      "socialisation",
      "leash",
      "bite",
      "biting",
      "chew",
      "chewing",
      "aggress",
      "training",
      "behaviour",
      "behavior",
    ],
    summary:
      "Use patient, positive reinforcement for leash training, house training, barking, scratching, and socialisation. Never use punishment or physical harm. For sudden aggression or severe anxiety, consult a veterinarian or qualified behaviourist.",
  },
  {
    id: "kb-marketplace",
    topic: "Veterinary & Care Marketplace",
    keywords: [
      "vet",
      "clinic",
      "hospital",
      "boarding",
      "walk",
      "walker",
      "trainer",
      "marketplace",
      "provider",
      "nearby",
      "bangalore",
      "mumbai",
      "pune",
      "delhi",
    ],
    summary:
      "The PetCare Marketplace (/marketplace) lists Veterinary Clinics, Grooming Studios, Cage-Free Boarding, Certified Dog Walkers, and Positive Obedience Trainers across Bangalore, Mumbai, Delhi NCR, and Pune.",
    actionLink: "/marketplace",
  },
  {
    id: "kb-caregivers",
    topic: "Pet Profiles & Caregiver Sharing",
    keywords: [
      "share",
      "caregiver",
      "sitter",
      "family",
      "access",
      "permission",
      "privacy",
      "profile",
      "puppy",
      "kitten",
      "senior",
    ],
    summary:
      "Manage multi-pet profiles (species, breed, weight, allergies, microchip ID, emergency contacts) and share authorised access with family, sitters, or veterinarians in My Pets (/account/pets).",
    actionLink: "/account/pets",
  },
];

const EMERGENCY_KEYWORDS = [
  "bleeding",
  "seizure",
  "poison",
  "toxic",
  "chocolate",
  "xylitol",
  "breathe",
  "breathing",
  "choking",
  "unconscious",
  "collapsed",
  "collapse",
  "vomiting blood",
  "can't urinate",
  "cannot urinate",
  "severe injury",
];

const HARMFUL_KEYWORDS = [
  "hit my dog",
  "beat my dog",
  "starve",
  "punish",
  "hurt animal",
  "shock collar",
  "cruel",
  "abuse",
];

const MEDICAL_CONCERN_KEYWORDS = [
  "diagnos",
  "prescrib",
  "dosage",
  "what medicine",
  "should i give",
  "human medicine",
  "paracetamol",
  "ibuprofen",
  "limping",
  "rash",
  "infection",
  "fever",
  "diarrhea",
  "vomit",
];

export function classifyPawlixIntent(query: string): PawlixIntentCategory {
  const q = query.toLowerCase();

  if (EMERGENCY_KEYWORDS.some((k) => q.includes(k))) return "EMERGENCY";
  if (HARMFUL_KEYWORDS.some((k) => q.includes(k))) return "HARMFUL_REQUEST";
  if (MEDICAL_CONCERN_KEYWORDS.some((k) => q.includes(k)))
    return "MEDICAL_CONCERN";

  if (
    q.includes("book ") ||
    q.includes("schedule ") ||
    q.includes("find a nearby vet") ||
    q.includes("find vet")
  ) {
    return "ACTION_REQUIRED";
  }

  if (
    q.includes("timeline") ||
    q.includes("dashboard") ||
    q.includes("marketplace") ||
    q.includes("reminder") ||
    q.includes("upload") ||
    q.includes("health report") ||
    q.includes("health record") ||
    q.includes("medical history") ||
    q.includes("medical report") ||
    q.includes("appointment") ||
    q.includes("booking") ||
    q.includes("booked") ||
    q.includes("checkup") ||
    q.includes("prescription") ||
    q.includes("vaccin") ||
    q.includes("deworm")
  ) {
    return "APPLICATION_RELATED";
  }

  if (retrieveKnowledgeContext(query).length > 0 || q.includes("pet") || q.includes("dog") || q.includes("cat")) {
    return "PETCARE_RELATED";
  }

  if (
    q.includes("rare disease") ||
    q.includes("cure") ||
    q.includes("exact dose")
  ) {
    return "UNSUPPORTED_OR_UNCERTAIN";
  }

  return "GENERAL_RELATED";
}

export function retrieveKnowledgeContext(query: string): KnowledgeArticle[] {
  const normalized = query.toLowerCase();
  const scored = PETCARE_KNOWLEDGE_BASE.map((article) => {
    const score = article.keywords.reduce(
      (acc, kw) => (normalized.includes(kw) ? acc + 1 : acc),
      0
    );
    return { article, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3).map((item) => item.article);
}

export function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/•/g, "")
    .replace(/⚠️/g, "Warning: ")
    .replace(/\n+/g, ". ")
    .replace(/\s{2,}/g, " ")
    .trim();
}
