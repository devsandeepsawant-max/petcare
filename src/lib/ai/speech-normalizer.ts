const DOMAIN_VOCAB = [
  "pawlix",
  "milo",
  "bruno",
  "grooming",
  "groom",
  "vet",
  "veterinary",
  "veterinarian",
  "vaccination",
  "vaccine",
  "deworming",
  "reminder",
  "reminders",
  "appointment",
  "appointments",
  "booking",
  "health",
  "report",
  "record",
  "timeline",
  "puppy",
  "kitten",
  "dog",
  "cat",
  "nutrition",
  "allergy",
  "allergies",
  "overdue",
];

const PHONETIC_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\b(my low|my lo|mylo)\b/gi, "Milo"],
  [/\b(brew no)\b/gi, "Bruno"],
  [/\b(paul ix|paw licks|paul licks|pawlex|polly x|polyx)\b/gi, "Pawlix"],
  [/\b(the worming|do worming|d worming)\b/gi, "deworming"],
  [/\b(back sedation|wax nation|vax nation)\b/gi, "vaccination"],
  [/\b(nearby|find|a|my|for)\s+(wet|bet)\b/gi, "$1 vet"],
  [/\b(wet|bet)\s+(clinic|doctor|visit|appointment|near)\b/gi, "vet $2"],
  [/\b(book|dog|pet|cat)\s+(rooming|glooming|blooming)\b/gi, "$1 grooming"],
  [/\b(rooming|glooming)\s+(appointment|service|booking|session)\b/gi, "grooming $2"],
  [/\b(health\s+resort)\b/gi, "health report"],
  [/\b(overdue|upcoming|pet|my|bruno|milo)\s+(remainder|remainders)\b/gi, "$1 reminders"],
  [/\b(remainder|remainders)\s+(for|of|due)\b/gi, "reminders $2"],
];

export function normalizeSpokenTranscript(raw: string): string {
  let text = raw.replace(/\s+/g, " ").trim();
  if (!text) return "";
  for (const [pattern, replacement] of PHONETIC_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text.trim();
}

export function pickBestSpeechAlternative(result: {
  length: number;
  [index: number]: { transcript: string; confidence?: number };
}): string {
  if (!result || result.length === 0) return "";

  let bestTranscript = result[0]?.transcript || "";
  let bestScore = -1;

  for (let i = 0; i < result.length; i++) {
    const alt = result[i];
    if (!alt?.transcript) continue;
    const normalized = normalizeSpokenTranscript(alt.transcript);
    const lower = normalized.toLowerCase();

    let domainHits = 0;
    for (const term of DOMAIN_VOCAB) {
      if (lower.includes(term)) domainHits += 1;
    }

    const conf = typeof alt.confidence === "number" && alt.confidence > 0 ? alt.confidence : 0.7 - i * 0.05;
    const score = conf + domainHits * 0.35;

    if (score > bestScore) {
      bestScore = score;
      bestTranscript = normalized;
    }
  }

  return bestTranscript;
}

