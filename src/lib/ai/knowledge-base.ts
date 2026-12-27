export interface KnowledgeArticle {
  id: string;
  topic: string;
  keywords: string[];
  summary: string;
  actionLink?: string;
}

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
    ],
    summary:
      "The Unified Pet Health Timeline (/account/timeline) combines vaccinations, medications, deworming, vet consultations, grooming sessions, appointments, and smart reminders in chronological order. You can filter by pet, event source, or keyword.",
    actionLink: "/account/timeline",
  },
  {
    id: "kb-vaccinations",
    topic: "Vaccination Schedules & Certificates",
    keywords: [
      "vaccine",
      "vaccination",
      "rabies",
      "dhppi",
      "fvrcp",
      "booster",
      "shot",
      "immunization",
    ],
    summary:
      "Core dog vaccinations typically include DHPPi+L and Anti-Rabies with annual boosters as advised by your veterinarian. Core cat vaccinations include FVRCP and Rabies. Store digital certificates in Health Records (/account/health) so they are ready for boarding or grooming check-ins.",
    actionLink: "/account/health",
  },
  {
    id: "kb-deworming",
    topic: "Deworming & Tick/Flea Prevention",
    keywords: [
      "deworm",
      "worm",
      "tick",
      "flea",
      "parasite",
      "simparica",
      "nexgard",
      "drontal",
    ],
    summary:
      "Adult dogs and cats generally receive broad-spectrum deworming every 3 months and monthly tick/flea preventives, subject to your vet's schedule. You can set recurring monthly or quarterly reminders in Smart Reminders (/account/reminders).",
    actionLink: "/account/reminders",
  },
  {
    id: "kb-grooming",
    topic: "Grooming Services, Pricing & Booking",
    keywords: [
      "groom",
      "bath",
      "haircut",
      "nail",
      "deshedding",
      "de-shedding",
      "price",
      "cost",
      "book",
      "appointment",
      "slot",
    ],
    summary:
      "Pawsome Grooming Studio offers Basic Bath & Dry (from ₹799), Full Grooming (from ₹1,499), Nail & Paw Care (from ₹399), Intensive De-Shedding (from ₹1,299), and Hygiene Touch-ups (from ₹599). Pricing scales by pet size (Small, Medium, Large). Book online with real-time slot collision protection at /booking.",
    actionLink: "/booking",
  },
  {
    id: "kb-marketplace",
    topic: "Pet Care Marketplace & Providers",
    keywords: [
      "vet",
      "clinic",
      "hospital",
      "boarding",
      "walk",
      "walker",
      "train",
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
      "The PetCare Marketplace (/marketplace) lists Veterinary Clinics, Grooming Studios, Cage-Free Boarding, Certified Dog Walkers, and Positive Obedience Trainers across Bangalore, Mumbai, Delhi NCR, and Pune. Seeded demo providers are clearly badged separately from verified listings.",
    actionLink: "/marketplace",
  },
  {
    id: "kb-caregivers",
    topic: "Caregiver & Vet Record Sharing",
    keywords: [
      "share",
      "caregiver",
      "sitter",
      "family",
      "access",
      "permission",
      "privacy",
    ],
    summary:
      "Pet parents can share authorised pet summaries, emergency contacts, or full health records with Family Members, Pet Sitters, or Veterinarians from My Pets (/account/pets). Service providers do not automatically see private medical records unless explicitly granted.",
    actionLink: "/account/pets",
  },
  {
    id: "kb-nutrition",
    topic: "General Nutrition & Hydration Guidance",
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
    ],
    summary:
      "Always provide clean fresh water and feed age- and size-appropriate balanced meals. Avoid toxic human foods such as chocolate, grapes, raisins, onions, garlic, and xylitol. Check your pet's recorded allergies before introducing new treats.",
  },
  {
    id: "kb-dental-coat",
    topic: "Routine Coat, Ear, Bathing & Dental Hygiene",
    keywords: [
      "teeth",
      "dental",
      "brush",
      "ear",
      "ears",
      "coat",
      "shedding",
      "matting",
      "paw",
      "skin",
      "dry",
      "itch",
      "bathe",
      "shampoo",
      "wash",
    ],
    summary:
      "Most dogs benefit from a gentle bath every 4–6 weeks using hypoallergenic, soap-free pet shampoo; over-bathing can dry out the skin. Brush coats regularly to prevent matting, trim nails safely, and check ears for redness or odour. Always consult a vet for persistent itching or skin irritation.",
  },
  {
    id: "kb-puppy-senior",
    topic: "Puppy, Kitten & Senior Pet Wellness",
    keywords: [
      "puppy",
      "kitten",
      "senior",
      "old",
      "age",
      "exercise",
      "sleep",
      "anxiety",
      "socialize",
      "profile",
      "health",
    ],
    summary:
      "Puppies and kittens require staged vaccination series, gentle socialization, and frequent small meals. Senior pets benefit from twice-yearly wellness blood panels, joint-friendly exercise, and comfortable bedding. Track weight, allergies, and medical conditions in My Pets (/account/pets).",
    actionLink: "/account/pets",
  },
];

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

