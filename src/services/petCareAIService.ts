export type ContextualFormType = "grooming" | "vet" | "health" | null;

export interface AIActionLink {
  label: string;
  href: string;
}

export interface AIResponsePayload {
  reply: string;
  spokenSummary: string;
  sources: string[];
  actionLinks: AIActionLink[];
  isDemoMode: boolean;
  contextualForm: ContextualFormType;
  petName?: string;
}

export function detectContextualForm(query: string): ContextualFormType {
  const q = query.toLowerCase();
  if (
    q.includes("book grooming") ||
    q.includes("grooming appointment") ||
    (q.includes("book") && q.includes("groom"))
  ) {
    return "grooming";
  }
  if (
    q.includes("find a nearby vet") ||
    q.includes("nearby vet") ||
    q.includes("find vet") ||
    (q.includes("veterinarian") && !q.includes("question")) ||
    q.includes("vet clinic")
  ) {
    return "vet";
  }
  if (
    q.includes("symptom") ||
    q.includes("sick") ||
    q.includes("not eating") ||
    q.includes("vomit") ||
    q.includes("lethargic") ||
    q.includes("health query") ||
    q.includes("limping")
  ) {
    return "health";
  }
  return null;
}

export async function queryPetCareAI(
  message: string,
  petId?: string,
  history: { role: "user" | "assistant"; content: string }[] = []
): Promise<AIResponsePayload> {
  const contextualForm = detectContextualForm(message);
  const currentPath =
    typeof window !== "undefined" ? window.location.pathname : undefined;

  const res = await fetch("/api/ai/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      petId,
      currentPath,
      history: history.slice(-6),
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Unable to reach Pawlix.");
  }

  return {
    reply: data.reply,
    spokenSummary: data.spokenSummary || data.reply,
    sources: data.sources || [],
    actionLinks: data.actionLinks || [],
    isDemoMode: Boolean(data.isDemoMode),
    contextualForm,
    petName: data.petName,
  };
}
