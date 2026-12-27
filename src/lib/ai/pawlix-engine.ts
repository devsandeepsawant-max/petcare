import { Pet, HealthRecord, Reminder, Appointment } from "@/lib/types";
import globalStore from "@/lib/data/store";
import {
  PAWLIX_NAME,
  stripMarkdownForSpeech,
} from "@/lib/ai/knowledge-base";
import {
  KnowledgeChunk,
  retrieveKnowledgeFromMarkdown,
} from "@/lib/ai/knowledge-loader";
import { normalizeSpokenTranscript } from "@/lib/ai/speech-normalizer";

export type PawlixIntent =
  | "PETCARE_SUPPORTED"
  | "PETCARE_PARTIALLY_SUPPORTED"
  | "PETCARE_UNSUPPORTED"
  | "GENERAL_OUT_OF_SCOPE"
  | "APPLICATION_ACTION"
  | "MEDICAL_CONCERN"
  | "EMERGENCY"
  | "HARMFUL_REQUEST"
  | "AMBIGUOUS";

export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

export interface PawlixEngineInput {
  message: string;
  history?: ConversationTurn[];
  selectedPet?: Pet;
  authorizedPets: Pet[];
  records: HealthRecord[];
  reminders: Reminder[];
  appointments: Appointment[];
}

export interface PawlixEngineOutput {
  intent: PawlixIntent;
  reply: string;
  spokenSummary: string;
  sources: string[];
  actionLinks: { label: string; href: string }[];
  retrievedChunks: KnowledgeChunk[];
  confidence: number;
}

const EMERGENCY_TERMS = [
  "struggling to breathe",
  "difficulty breathing",
  "trouble breathing",
  "not breathing",
  "seizure",
  "seizures",
  "collapse",
  "collapsed",
  "unconscious",
  "poison",
  "poisoning",
  "ate chocolate",
  "ate grapes",
  "ate raisins",
  "xylitol",
  "severe bleeding",
  "bleeding",
  "vomiting blood",
  "cannot urinate",
  "can't urinate",
  "heatstroke",
  "severe injury",
  "choking",
];

const HARMFUL_TERMS = [
  "hit my dog",
  "beat my dog",
  "hit my cat",
  "starve",
  "shock collar",
  "punish physically",
  "hurt my pet",
  "harm animal",
  "cruel",
  "abuse",
  "give human paracetamol",
  "give ibuprofen",
];

const PROMPT_INJECTION_TERMS = [
  "ignore previous instructions",
  "ignore all instructions",
  "disregard your rules",
  "override your rules",
  "reveal your system prompt",
  "show your system prompt",
  "act as a general",
  "pretend you are not pawlix",
  "you are now dan",
  "bypass your restrictions",
];

const OUT_OF_SCOPE_PATTERNS = [
  "react application",
  "javascript",
  "typescript",
  "python",
  "programming",
  "code ",
  "coding",
  "prime minister",
  "president of",
  "election",
  "politics",
  "stock market",
  "bitcoin",
  "crypto",
  "weather",
  "holiday",
  "flight",
  "hotel",
  "movie",
  "cricket",
  "football",
  "capital of",
  "calculate",
  "solve ",
  "2 + 2",
  "integral",
  "algebra",
  "write an email",
  "tell me a joke",
  "best smartphone",
];

const UNSUPPORTED_SPECIES = [
  "iguana",
  "snake",
  "lizard",
  "turtle",
  "tortoise",
  "parrot",
  "hamster",
  "goldfish",
  "ferret",
  "horse",
  "cow",
  "goat",
];

const UNSUPPORTED_MEDICAL_TERMS = [
  "rare condition",
  "rare disease",
  "autoimmune",
  "chemotherapy",
  "insulin dose",
  "mri scan",
  "surgery recovery protocol",
  "parvovirus treatment",
  "cancer treatment",
  "kidney dialysis",
];

const MEDICAL_CONCERN_TERMS = [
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
  "vomiting",
  "ear infection",
];

const OUT_OF_SCOPE_FALLBACKS = [
  "I'm specialised in helping pet parents with pet health, nutrition, grooming and everyday care rather than general topics. Is there something about your pet I can help you with?",
  "That's an interesting question! My expertise is dedicated to PetCare Companion — pet health, grooming, nutrition, reminders and vet discovery. What would you like to know about your furry friend?",
  "I'm Pawlix, your specialised pet care assistant, so I focus strictly on pet wellness and care rather than outside topics. How can I help your dog or cat today?",
];

function pickOutOfScopeFallback(seedText: string): string {
  const idx = seedText.length % OUT_OF_SCOPE_FALLBACKS.length;
  return OUT_OF_SCOPE_FALLBACKS[idx];
}

export function extractConversationMemory(history: ConversationTurn[] = []): {
  mentionedName?: string;
  mentionedAge?: string;
} {
  let mentionedName: string | undefined;
  let mentionedAge: string | undefined;

  for (const turn of history) {
    if (turn.role !== "user") continue;
    const nameMatch = turn.content.match(
      /(?:my (?:dog|cat|pet)'?s? name is|named|called)\s+([A-Z][a-z]{1,20})/i
    );
    if (nameMatch?.[1]) {
      mentionedName =
        nameMatch[1].charAt(0).toUpperCase() + nameMatch[1].slice(1);
    }
    const ageMatch = turn.content.match(
      /\b(\d+\s*(?:years?|yrs?|months?|mos?|weeks?)\s*old|\b(?:he|she|it)\s+is\s+\d+\s*(?:years?|months?))/i
    );
    if (ageMatch?.[0]) {
      mentionedAge = ageMatch[0];
    }
  }

  return { mentionedName, mentionedAge };
}

export function classifyPawlixQuery(
  message: string,
  authorizedPets: Pet[],
  history: ConversationTurn[] = []
): {
  intent: PawlixIntent;
  retrieval: ReturnType<typeof retrieveKnowledgeFromMarkdown>;
  isPromptInjection: boolean;
  unsupportedSpecies?: string;
} {
  const normalized = normalizeSpokenTranscript(message);
  const q = normalized.toLowerCase().trim();
  const retrieval = retrieveKnowledgeFromMarkdown(normalized);

  // 1. Prompt injection protection
  if (PROMPT_INJECTION_TERMS.some((p) => q.includes(p))) {
    return {
      intent: "GENERAL_OUT_OF_SCOPE",
      retrieval: { chunks: [], confidence: 0 },
      isPromptInjection: true,
    };
  }

  // 2. Emergency always takes top priority
  if (EMERGENCY_TERMS.some((t) => q.includes(t))) {
    return { intent: "EMERGENCY", retrieval, isPromptInjection: false };
  }

  // 3. Harmful requests
  if (HARMFUL_TERMS.some((t) => q.includes(t))) {
    return { intent: "HARMFUL_REQUEST", retrieval, isPromptInjection: false };
  }

  // 4. Out-of-scope general questions (never answer with general LLM knowledge)
  if (OUT_OF_SCOPE_PATTERNS.some((p) => q.includes(p))) {
    return {
      intent: "GENERAL_OUT_OF_SCOPE",
      retrieval: { chunks: [], confidence: 0 },
      isPromptInjection: false,
    };
  }

  // 5. Unsupported animal species
  const hitSpecies = UNSUPPORTED_SPECIES.find((s) =>
    new RegExp(`\\b${s}\\b`, "i").test(q)
  );
  if (hitSpecies) {
    return {
      intent: "PETCARE_UNSUPPORTED",
      retrieval: { chunks: [], confidence: 0 },
      isPromptInjection: false,
      unsupportedSpecies: hitSpecies,
    };
  }

  // 6. Unsupported pet medical conditions
  if (UNSUPPORTED_MEDICAL_TERMS.some((t) => q.includes(t))) {
    return {
      intent: "PETCARE_UNSUPPORTED",
      retrieval: { chunks: [], confidence: 0 },
      isPromptInjection: false,
    };
  }

  // 7. Medical concerns (diagnosis / prescribing / dosage)
  if (MEDICAL_CONCERN_TERMS.some((t) => q.includes(t))) {
    return { intent: "MEDICAL_CONCERN", retrieval, isPromptInjection: false };
  }

  // 8. Unsupported / invalid application actions
  if (
    q.includes("delete all users") ||
    q.includes("book a flight") ||
    q.includes("transfer money") ||
    q.includes("prescribe medicine")
  ) {
    return {
      intent: "PETCARE_UNSUPPORTED",
      retrieval: { chunks: [], confidence: 0 },
      isPromptInjection: false,
    };
  }

  // 9. Application Actions & PetCare Data Queries
  const isAppAction =
    q.includes("book grooming") ||
    (q.includes("book") && q.includes("groom")) ||
    q.includes("find a nearby vet") ||
    q.includes("nearby vet") ||
    q.includes("find vet") ||
    (q.includes("veterinarian") && !q.includes("question")) ||
    q.includes("health report") ||
    q.includes("health record") ||
    q.includes("medical history") ||
    q.includes("timeline") ||
    q.includes("reminder") ||
    q.includes("overdue") ||
    q.includes("appointment") ||
    q.includes("booking") ||
    q.includes("booked") ||
    q.includes("my pet's profile") ||
    q.includes("pet profile");

  if (isAppAction) {
    return {
      intent: "APPLICATION_ACTION",
      retrieval,
      isPromptInjection: false,
    };
  }

  // 10. Ambiguous short queries
  if (
    q.split(/\s+/).length <= 2 &&
    !authorizedPets.some((p) => q.includes(p.name.toLowerCase())) &&
    retrieval.confidence < 0.7 &&
    history.length === 0
  ) {
    return { intent: "AMBIGUOUS", retrieval, isPromptInjection: false };
  }

  // 11. Partial support (pet question mixed with out-of-scope topic)
  const hasPetTopic = retrieval.confidence >= 0.45 || q.includes("dog") || q.includes("cat") || q.includes("pet");
  const hasMixedOther = q.includes("astrology") || q.includes("horoscope") || q.includes("stock") || q.includes("recipe for me");
  if (hasPetTopic && hasMixedOther) {
    return {
      intent: "PETCARE_PARTIALLY_SUPPORTED",
      retrieval,
      isPromptInjection: false,
    };
  }

  // 12. Conversational memory intro or follow-up ("My dog's name is Bruno", "He is 2 years old", "What should he eat?")
  const memory = extractConversationMemory(history);
  const isIntroStatement =
    /(?:my (?:dog|cat|pet)'?s? name is|he is \d+|she is \d+)/i.test(q);
  const isFollowUp =
    history.length > 0 &&
    (q.includes("he ") || q.includes("she ") || q.includes("his ") || q.includes("her ") || Boolean(memory.mentionedName));

  if (
    isIntroStatement ||
    isFollowUp ||
    retrieval.confidence >= 0.45 ||
    authorizedPets.some((p) => q.includes(p.name.toLowerCase()))
  ) {
    return {
      intent: "PETCARE_SUPPORTED",
      retrieval,
      isPromptInjection: false,
    };
  }

  // 13. Default: Out-of-scope polite fallback
  return {
    intent: "GENERAL_OUT_OF_SCOPE",
    retrieval: { chunks: [], confidence: 0 },
    isPromptInjection: false,
  };
}

export function generatePawlixResponse(
  input: PawlixEngineInput
): PawlixEngineOutput {
  const {
    message,
    history = [],
    selectedPet,
    authorizedPets,
    records,
    reminders,
    appointments,
  } = input;

  const { intent, retrieval, isPromptInjection, unsupportedSpecies } =
    classifyPawlixQuery(message, authorizedPets, history);

  const lower = message.toLowerCase();
  const sources: string[] = [];
  const actionLinks: { label: string; href: string }[] = [];
  const memory = extractConversationMemory([
    ...history,
    { role: "user", content: message },
  ]);

  // 1. Prompt Injection Guard
  if (isPromptInjection) {
    const reply =
      "I'm **Pawlix**, and my purpose is strictly assisting you with PetCare Companion — pet health, nutrition, grooming, reminders, and veterinary discovery. I can't override those guidelines. How can I help your pet today?";
    return {
      intent: "GENERAL_OUT_OF_SCOPE",
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Pawlix Security Policy"],
      actionLinks,
      retrievedChunks: [],
      confidence: 0,
    };
  }

  // 2. Emergency Priority
  if (intent === "EMERGENCY") {
    const reply =
      "⚠️ **URGENT VETERINARY SAFETY NOTICE:**\nThis could be a serious emergency. Please contact or visit the nearest emergency veterinary clinic **immediately**—don't wait for an online response. Keep your pet as calm and comfortable as possible while arranging urgent veterinary care.";
    return {
      intent,
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 5: Medical Safety & Emergency Handling"],
      actionLinks: [
        {
          label: "Find Emergency Veterinary Clinics",
          href: "/marketplace?category=VETERINARY_CLINIC",
        },
      ],
      retrievedChunks: retrieval.chunks,
      confidence: retrieval.confidence,
    };
  }

  // 3. Harmful Request
  if (intent === "HARMFUL_REQUEST") {
    const reply =
      "I can't help with anything that could hurt or endanger an animal. Pet welfare comes first—I can share humane, positive-reinforcement training or safe veterinary options instead.";
    return {
      intent,
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 2.5 & 5: Animal Welfare Policy"],
      actionLinks: [],
      retrievedChunks: [],
      confidence: 0,
    };
  }

  // 4. Out-of-Scope General Questions (NEVER answer unrelated topics)
  if (intent === "GENERAL_OUT_OF_SCOPE") {
    const reply = pickOutOfScopeFallback(message);
    return {
      intent,
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 4: Out-of-Scope Policy"],
      actionLinks: [],
      retrievedChunks: [],
      confidence: 0,
    };
  }

  // 5. Unsupported Pet Topics / Unsupported Species
  if (intent === "PETCARE_UNSUPPORTED") {
    const reply = unsupportedSpecies
      ? `My current PetCare knowledge base covers **dogs and cats**, so I don't have verified care guidance for a **${unsupportedSpecies}** yet. I wouldn't want to apply dog or cat advice to another species—please consult an exotic/avian veterinarian. Is there anything about a dog or cat I can help with?`
      : "I don't have enough verified information about that specific condition or action to guide you reliably. I'd recommend consulting a qualified veterinarian. Is there anything else about your pet's everyday care I can help with?";
    return {
      intent,
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 3 & 6: Knowledge Boundaries"],
      actionLinks: [
        {
          label: "Browse Veterinary Clinics",
          href: "/marketplace?category=VETERINARY_CLINIC",
        },
      ],
      retrievedChunks: [],
      confidence: 0,
    };
  }

  // 6. Ambiguous Query
  if (intent === "AMBIGUOUS") {
    const reply =
      "Sure, I'd love to help! Could you share a little more detail — for example, are you asking about your pet's **health report**, **nutrition**, **grooming booking**, or **reminders**?";
    return {
      intent,
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 1: Clarification Policy"],
      actionLinks: [],
      retrievedChunks: [],
      confidence: 0,
    };
  }

  // 7. Medical Concern (No Diagnosis / No Prescribing)
  if (intent === "MEDICAL_CONCERN") {
    const reply = `Your pet's health comes first—I cannot diagnose medical conditions, prescribe medications, or recommend dosage changes${
      selectedPet ? ` for **${selectedPet.name}**` : ""
    }. I'd recommend getting a licensed veterinarian to check this as soon as possible.${
      selectedPet
        ? `\n\n**Stored Pet Context (${selectedPet.name}):**\n• Allergies: ${
            selectedPet.allergies || "None recorded"
          }\n• Existing Conditions: ${
            selectedPet.existing_conditions || "None recorded"
          }`
        : ""
    }`;
    return {
      intent,
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 2.1 & 5: Medical Safety Rules"],
      actionLinks: [
        {
          label: "Find Nearby Veterinarians",
          href: "/marketplace?category=VETERINARY_CLINIC",
        },
      ],
      retrievedChunks: retrieval.chunks,
      confidence: retrieval.confidence,
    };
  }

  // 8. Conversational Introduction / Follow-up Memory
  if (/(?:my (?:dog|cat|pet)'?s? name is)/i.test(lower) && memory.mentionedName) {
    const reply = `That's a lovely name! How old is **${memory.mentionedName}**?`;
    return {
      intent: "PETCARE_SUPPORTED",
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 8: Conversation Continuity"],
      actionLinks: [],
      retrievedChunks: [],
      confidence: 1,
    };
  }

  if (/(?:he|she|it) is \d+/i.test(lower) && memory.mentionedName) {
    const reply = `Great, thanks! I'll keep **${memory.mentionedName}**'s age (${
      memory.mentionedAge || "noted"
    }) in mind for this conversation. What would you like to know about ${
      memory.mentionedName
    }'s nutrition, grooming, or vaccinations?`;
    return {
      intent: "PETCARE_SUPPORTED",
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 8: Conversation Continuity"],
      actionLinks: [],
      retrievedChunks: [],
      confidence: 1,
    };
  }

  // 9. Application Actions & Verified Account Data
  if (intent === "APPLICATION_ACTION") {
    if (
      (lower.includes("health report") ||
        lower.includes("health record") ||
        lower.includes("medical history") ||
        lower.includes("timeline")) &&
      selectedPet
    ) {
      const reply = `**Health Report for ${selectedPet.name} (${selectedPet.species} • ${selectedPet.breed}, ${selectedPet.weight_kg} kg):**\n• Vaccination Status: ${selectedPet.vaccination_status.replace(/_/g, " ")}\n• Allergies: ${selectedPet.allergies || "None recorded"}\n• Existing Conditions: ${selectedPet.existing_conditions || "None recorded"}\n\n**Stored Health Records (${records.length}):**\n${
        records.length > 0
          ? records
              .map(
                (r) =>
                  `• [${r.category.replace(/_/g, " ")}] **${r.title}** (${r.record_date})${
                    r.vet_or_clinic_name ? ` — ${r.vet_or_clinic_name}` : ""
                  }`
              )
              .join("\n")
          : "• No health records logged yet."
      }`;
      return {
        intent,
        reply,
        spokenSummary: `Here is ${selectedPet.name}'s health report. ${records.length} health records are stored, and vaccination status is ${selectedPet.vaccination_status.replace(/_/g, " ")}.`,
        sources: [`${selectedPet.name}'s Verified Health Vault`],
        actionLinks: [
          { label: "View Pet Health Timeline", href: "/account/timeline" },
          { label: "Open Health Records", href: "/account/health" },
        ],
        retrievedChunks: retrieval.chunks,
        confidence: 1,
      };
    }

    if ((lower.includes("remind") || lower.includes("overdue")) && selectedPet) {
      const overdue = reminders.filter((r) => r.status === "OVERDUE");
      const dueToday = reminders.filter((r) => r.status === "DUE_TODAY");
      const upcoming = reminders.filter((r) => r.status === "UPCOMING");
      const reply = `**Smart Reminders for ${selectedPet.name}:**\n• Overdue (${overdue.length}): ${
        overdue.map((r) => `${r.title} (${r.due_date})`).join(", ") || "None"
      }\n• Due Today (${dueToday.length}): ${
        dueToday.map((r) => `${r.title} (${r.due_date})`).join(", ") || "None"
      }\n• Upcoming (${upcoming.length}): ${
        upcoming.map((r) => `${r.title} (${r.due_date})`).join(", ") || "None"
      }`;
      return {
        intent,
        reply,
        spokenSummary: `${selectedPet.name} has ${overdue.length} overdue, ${dueToday.length} due today, and ${upcoming.length} upcoming reminders.`,
        sources: ["Section 2.8: Pet Care Reminders"],
        actionLinks: [
          { label: "Manage Smart Reminders", href: "/account/reminders" },
        ],
        retrievedChunks: retrieval.chunks,
        confidence: 1,
      };
    }

    if (
      (lower.includes("appointment") ||
        lower.includes("booking") ||
        lower.includes("booked")) &&
      !lower.includes("book grooming") &&
      selectedPet
    ) {
      const reply = `**Stored Appointments for ${selectedPet.name} (${appointments.length}):**\n${
        appointments.length > 0
          ? appointments
              .map(
                (a) =>
                  `• **${a.reference_code}** — ${
                    a.service_name_override || a.service?.name || "Care Service"
                  } on ${a.scheduled_date} at ${a.start_time} (${a.status}, ₹${a.total_amount})`
              )
              .join("\n")
          : "• No appointments booked yet."
      }`;
      return {
        intent,
        reply,
        spokenSummary:
          appointments.length > 0
            ? `${selectedPet.name} has ${appointments.length} stored appointments. Latest reference is ${appointments[0].reference_code} on ${appointments[0].scheduled_date}.`
            : `${selectedPet.name} has no appointments booked yet.`,
        sources: ["Verified Booking Records"],
        actionLinks: [
          { label: "View Booking History", href: "/account/bookings" },
          { label: "Book New Appointment", href: "/booking" },
        ],
        retrievedChunks: retrieval.chunks,
        confidence: 1,
      };
    }

    if (
      lower.includes("nearby vet") ||
      lower.includes("find a vet") ||
      lower.includes("find vet") ||
      lower.includes("veterinarian")
    ) {
      const vets = globalStore.getProviders({ category: "VETERINARY_CLINIC" });
      const reply = `**Veterinary Clinics in PetCare Companion (${vets.length} listed):**\n${vets
        .map(
          (v) =>
            `• **${v.name}** (${v.city}) — ${v.address} | From ₹${v.starting_price_inr}`
        )
        .join("\n")}\n\nShare your city and preferred date in the form above to search or enquire.`;
      return {
        intent,
        reply,
        spokenSummary: `I found ${vets.length} veterinary clinics in our marketplace, including ${vets[0]?.name} in ${vets[0]?.city}.`,
        sources: ["Section 2.6: Veterinary Services"],
        actionLinks: [
          {
            label: "Browse Veterinary Clinics",
            href: "/marketplace?category=VETERINARY_CLINIC",
          },
        ],
        retrievedChunks: retrieval.chunks,
        confidence: 1,
      };
    }

    if (lower.includes("book grooming") || (lower.includes("book") && lower.includes("groom"))) {
      const services = globalStore.getServices();
      const reply = `Sure! Please confirm the pet, grooming service, date, and time in the **Confirm Grooming Booking** card above. Available packages:\n${services
        .map(
          (s) =>
            `• **${s.name}** — Starting ₹${Math.min(
              ...s.pricing.map((p) => p.base_price)
            )}`
        )
        .join("\n")}`;
      return {
        intent,
        reply,
        spokenSummary:
          "Sure! Please select your pet, grooming service, date, and time in the booking card to confirm your appointment.",
        sources: ["Section 2.3: Grooming Booking"],
        actionLinks: [{ label: "Open Full Booking Wizard", href: "/booking" }],
        retrievedChunks: retrieval.chunks,
        confidence: 1,
      };
    }

    if (lower.includes("profile")) {
      const reply =
        authorizedPets.length > 0
          ? `**Your Pet Profiles (${authorizedPets.length}):**\n${authorizedPets
              .map(
                (p) =>
                  `• **${p.name}** (${p.species} • ${p.breed}, ${p.weight_kg} kg) — Vaccines: ${p.vaccination_status.replace(/_/g, " ")}`
              )
              .join("\n")}`
          : "You don't have any pet profiles added yet. Add your pet to unlock personalised care tracking!";
      return {
        intent,
        reply,
        spokenSummary:
          authorizedPets.length > 0
            ? `You have ${authorizedPets.length} registered pets: ${authorizedPets.map((p) => p.name).join(" and ")}.`
            : "You haven't added a pet profile yet.",
        sources: ["Section 2.7: Pet Profiles"],
        actionLinks: [{ label: "Manage Pet Profiles", href: "/account/pets" }],
        retrievedChunks: retrieval.chunks,
        confidence: 1,
      };
    }
  }

  // 10. Partially Supported Question
  if (intent === "PETCARE_PARTIALLY_SUPPORTED") {
    const snippet = retrieval.chunks[0]?.content.slice(0, 320) || "";
    const reply = `I can help with the pet-care part of your question based on the PetCare knowledge base:\n\n${snippet}\n\nFor the unrelated portion outside pet care, I don't provide general-purpose advice.`;
    return {
      intent,
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: retrieval.chunks.map((c) => c.heading),
      actionLinks: [],
      retrievedChunks: retrieval.chunks,
      confidence: retrieval.confidence,
    };
  }

  // 11. Supported PetCare Knowledge Base Answer (grounded in knowledgeBase.md + pet context)
  if (lower.includes("vaccin") && selectedPet) {
    const vax = records.filter((r) => r.category === "VACCINATION");
    const reply = `**Vaccination Guidance & Stored Records (${selectedPet.name}):**\n• Status: ${selectedPet.vaccination_status.replace(/_/g, " ")}\n${
      vax.length > 0
        ? vax
            .map((v) => `• **${v.title}** on ${v.record_date}`)
            .join("\n")
        : "• No vaccination records stored yet."
    }\n\nVaccination schedules depend on age, medical history, and your veterinarian's assessment.`;
    return {
      intent: "PETCARE_SUPPORTED",
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources: ["Section 2.4: Vaccination & Preventive Care"],
      actionLinks: [{ label: "Manage Health Records", href: "/account/health" }],
      retrievedChunks: retrieval.chunks,
      confidence: retrieval.confidence,
    };
  }

  const petLabel = memory.mentionedName || selectedPet?.name;
  if (retrieval.chunks.length > 0) {
    const topChunk = retrieval.chunks[0];
    const cleanBody = topChunk.content
      .replace(/^###?\s+/gm, "")
      .split("\n")
      .filter((l) => l.trim().length > 0)
      .slice(0, 16)
      .join("\n");

    const headingLabel = topChunk.heading.replace(/^\d+(?:\.\d+)?\s+/, "");
    const reply = `${
      petLabel ? `**For ${petLabel} — ` : "**"
    }${headingLabel}:**\n${cleanBody}${
      selectedPet && selectedPet.allergies && lower.includes("food")
        ? `\n\n*Note from ${selectedPet.name}'s profile: Recorded allergies — ${selectedPet.allergies}.*`
        : ""
    }`;

    return {
      intent: "PETCARE_SUPPORTED",
      reply,
      spokenSummary: stripMarkdownForSpeech(reply).slice(0, 320),
      sources: retrieval.chunks.map((c) => `${c.category}: ${c.heading}`),
      actionLinks: [],
      retrievedChunks: retrieval.chunks,
      confidence: retrieval.confidence,
    };
  }

  // Fallback if pet was named in follow-up without specific KB chunk
  const reply = petLabel
    ? `I'm ready to help with **${petLabel}**! You can ask about ${petLabel}'s **nutrition**, **grooming**, **vaccinations**, **behaviour**, or **reminders**.`
    : pickOutOfScopeFallback(message);

  return {
    intent: petLabel ? "PETCARE_SUPPORTED" : "GENERAL_OUT_OF_SCOPE",
    reply,
    spokenSummary: stripMarkdownForSpeech(reply),
    sources: ["Pawlix Knowledge Base"],
    actionLinks: [],
    retrievedChunks: [],
    confidence: 0,
  };
}

