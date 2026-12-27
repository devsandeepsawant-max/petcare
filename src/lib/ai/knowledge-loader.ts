import fs from "node:fs";
import path from "node:path";

export type KnowledgeCategory =
  | "Pet Health"
  | "Nutrition"
  | "Grooming"
  | "Vaccinations"
  | "Behaviour and Training"
  | "Veterinary Services"
  | "Pet Profiles"
  | "Reminders"
  | "Emergency Care"
  | "Supported Animals"
  | "Out-of-Scope Policy"
  | "General";

export interface KnowledgeChunk {
  id: string;
  heading: string;
  category: KnowledgeCategory;
  content: string;
  tokens: Set<string>;
}

export const PAWLIX_SYSTEM_PROMPT = `You are Pawlix, the specialised AI pet care assistant of PetCare Companion.

Your expertise is restricted to the approved PetCare knowledge base and supported PetCare Companion application features.

You must answer questions only when their content is supported by your approved knowledge base or verified application data.

If a question is outside your knowledge base, do not answer it using general-purpose knowledge. Politely explain that you specialise in pet care and invite the user to ask a relevant question.

If a question is partially supported, answer only the verified portion.

Never hallucinate or invent information.

Never diagnose animals, prescribe medication or replace professional veterinary advice.

For emergencies, immediately recommend appropriate veterinary assistance.

Use the user's pet profile and current application context when relevant and available.

Be friendly, empathetic, conversational and concise.

Your primary responsibility is accurate pet care assistance, not answering every possible question.`;

const STOP_WORDS = new Set([
  "the", "is", "are", "was", "were", "a", "an", "and", "or", "for", "to",
  "of", "in", "on", "at", "with", "my", "your", "i", "me", "we", "you",
  "it", "that", "this", "what", "how", "why", "when", "where", "who",
  "can", "should", "do", "does", "be", "have", "has", "if", "about",
]);

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return new Set(words);
}

function mapHeadingToCategory(heading: string): KnowledgeCategory {
  const h = heading.toLowerCase();
  if (h.includes("emergency") || h.includes("safety")) return "Emergency Care";
  if (h.includes("health") || h.includes("wellness")) return "Pet Health";
  if (h.includes("nutrition") || h.includes("feeding") || h.includes("food"))
    return "Nutrition";
  if (h.includes("grooming") || h.includes("hygiene")) return "Grooming";
  if (h.includes("vaccination") || h.includes("preventive"))
    return "Vaccinations";
  if (h.includes("behaviour") || h.includes("behavior") || h.includes("training"))
    return "Behaviour and Training";
  if (h.includes("veterinary")) return "Veterinary Services";
  if (h.includes("profile")) return "Pet Profiles";
  if (h.includes("reminder")) return "Reminders";
  if (h.includes("supported animals")) return "Supported Animals";
  if (h.includes("out-of-scope")) return "Out-of-Scope Policy";
  return "General";
}

let cachedChunks: KnowledgeChunk[] | null = null;

export function loadKnowledgeBaseChunks(): KnowledgeChunk[] {
  if (cachedChunks) return cachedChunks;

  const candidates = [
    path.join(process.cwd(), "src", "lib", "ai", "knowledgeBase.md"),
    path.join(process.cwd(), "src", "ai", "knowledgeBase.md"),
  ];

  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    cachedChunks = [];
    return cachedChunks;
  }

  const raw = fs.readFileSync(filePath, "utf-8");
  const lines = raw.split(/\r?\n/);

  const chunks: KnowledgeChunk[] = [];
  let currentHeading = "Pawlix Overview";
  let currentBuffer: string[] = [];

  const flush = () => {
    const content = currentBuffer.join("\n").trim();
    if (content.length > 20) {
      chunks.push({
        id: `kb-${chunks.length + 1}`,
        heading: currentHeading,
        category: mapHeadingToCategory(currentHeading),
        content,
        tokens: tokenize(`${currentHeading} ${content}`),
      });
    }
    currentBuffer = [];
  };

  for (const line of lines) {
    if (/^#{1,2}\s+/.test(line)) {
      flush();
      currentHeading = line.replace(/^#{1,2}\s+/, "").trim();
    } else {
      currentBuffer.push(line);
    }
  }
  flush();

  cachedChunks = chunks;
  return chunks;
}

export interface RetrievalResult {
  chunks: KnowledgeChunk[];
  confidence: number;
}

export function retrieveKnowledgeFromMarkdown(
  query: string,
  topK = 3
): RetrievalResult {
  const chunks = loadKnowledgeBaseChunks().filter(
    (c) => c.category !== "Out-of-Scope Policy" && c.category !== "General"
  );
  const queryTokens = tokenize(query);
  if (queryTokens.size === 0 || chunks.length === 0) {
    return { chunks: [], confidence: 0 };
  }

  const scored = chunks
    .map((chunk) => {
      let overlap = 0;
      for (const qt of queryTokens) {
        if (chunk.tokens.has(qt)) {
          overlap += 1;
        } else {
          // Prefix/stem match for plurals & variants (e.g. vaccinate / vaccination)
          for (const ct of chunk.tokens) {
            if (
              qt.length >= 4 &&
              ct.length >= 4 &&
              (ct.startsWith(qt.slice(0, 4)) || qt.startsWith(ct.slice(0, 4)))
            ) {
              overlap += 0.6;
              break;
            }
          }
        }
      }

      // Domain-category affinity boost so specific actions (bathe/nail/brush -> Grooming,
      // eat/food/diet -> Nutrition, etc.) rank their exact section first
      const lowerQ = query.toLowerCase();
      if (
        chunk.category === "Grooming" &&
        /(bathe|bath|groom|brush|nail|coat|fur|shampoo|shedding|hygiene|ear|dental|teeth)/.test(lowerQ)
      ) {
        overlap += 1.5;
      } else if (
        chunk.category === "Nutrition" &&
        /(eat|food|feed|diet|meal|treat|nutrition|puppy|kitten|weight|chocolate|toxic)/.test(lowerQ)
      ) {
        overlap += 1.5;
      } else if (
        chunk.category === "Vaccinations" &&
        /(vaccin|rabies|booster|deworm|flea|tick|shot|immun)/.test(lowerQ)
      ) {
        overlap += 1.5;
      } else if (
        chunk.category === "Behaviour and Training" &&
        /(bark|anxiet|train|scratch|chew|biting|aggress|socialis|leash|litter)/.test(lowerQ)
      ) {
        overlap += 1.5;
      } else if (
        chunk.category === "Veterinary Services" &&
        /(vet|veterinar|clinic|checkup|consultation)/.test(lowerQ)
      ) {
        overlap += 1.5;
      }

      const score = overlap / Math.max(1, Math.sqrt(queryTokens.size));
      return { chunk, score };
    })
    .filter((item) => item.score >= 0.45)
    .sort((a, b) => b.score - a.score);

  const top = scored.slice(0, topK);
  const confidence = top[0]?.score ?? 0;

  return {
    chunks: top.map((t) => t.chunk),
    confidence,
  };
}

