import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import globalStore from "@/lib/data/store";
import { Pet } from "@/lib/types";
import {
  PAWLIX_NAME,
  PAWLIX_STANDARD_FALLBACKS,
  stripMarkdownForSpeech,
} from "@/lib/ai/knowledge-base";
import { PAWLIX_SYSTEM_PROMPT } from "@/lib/ai/knowledge-loader";
import { generatePawlixResponse } from "@/lib/ai/pawlix-engine";

const AssistantRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter or speak a question.")
    .max(1000, "Message must be 1000 characters or fewer."),
  petId: z.string().optional(),
  currentPath: z.string().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      })
    )
    .max(10)
    .optional(),
});

function getAuthorizedPets(): Pet[] {
  const session = globalStore.getSession();
  const allPets = globalStore.getAllPets();

  if (session.role === "admin") {
    return allPets;
  }

  const customer = globalStore.getCustomerByUserId(session.userId);
  const userEmail = session.profile.email.toLowerCase();
  const caregivers = globalStore.getCaregivers();

  return allPets.filter((pet) => {
    if (pet.owner_id === session.userId) return true;
    if (customer && pet.customer_id === customer.id) return true;
    return caregivers.some(
      (cg) =>
        cg.pet_id === pet.id &&
        cg.is_active &&
        cg.caregiver_email.toLowerCase() === userEmail &&
        (cg.access_level === "VIEW_FULL_HEALTH" ||
          cg.access_level === "VIEW_SUMMARY")
    );
  });
}

function resolvePetFromQuery(
  authorizedPets: Pet[],
  message: string,
  explicitPetId?: string
): Pet | undefined {
  if (explicitPetId) {
    return authorizedPets.find((p) => p.id === explicitPetId);
  }
  const lower = message.toLowerCase();
  const mentioned = authorizedPets.find((p) =>
    lower.includes(p.name.toLowerCase())
  );
  return mentioned || authorizedPets[0];
}

export async function GET() {
  const session = globalStore.getSession();
  const authorizedPets = getAuthorizedPets();
  return NextResponse.json({
    assistantName: PAWLIX_NAME,
    authorizedPets: authorizedPets.map((p) => ({
      id: p.id,
      name: p.name,
      breed: p.breed,
      species: p.species,
    })),
    role: session.role,
    isLiveAI: Boolean(process.env.OPENAI_API_KEY),
    history: globalStore.getAIMessages(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = AssistantRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request payload." },
        { status: 400 }
      );
    }

    const { message, petId, currentPath, history = [] } = parsed.data;
    const authorizedPets = getAuthorizedPets();

    if (petId && !authorizedPets.some((p) => p.id === petId)) {
      return NextResponse.json(
        {
          error:
            "Forbidden: You are not authorised to access health records for the requested pet.",
        },
        { status: 403 }
      );
    }

    const selectedPet = resolvePetFromQuery(authorizedPets, message, petId);
    const records = selectedPet
      ? globalStore.getHealthRecords({ petId: selectedPet.id })
      : [];
    const reminders = selectedPet
      ? globalStore.getReminders({ petId: selectedPet.id })
      : [];
    const appointments = selectedPet
      ? globalStore
          .getAppointments()
          .filter((a) => a.pet_id === selectedPet.id)
      : [];

    globalStore.addAIMessage({
      id: `u-${Date.now()}`,
      pet_id: selectedPet?.id,
      role: "user",
      content: message,
      is_demo_mode: !process.env.OPENAI_API_KEY,
      created_at: new Date().toISOString(),
    });

    const engineResult = generatePawlixResponse({
      message,
      history,
      selectedPet,
      authorizedPets,
      records,
      reminders,
      appointments,
    });

    // Enforce deterministic safety, out-of-scope, and unsupported blocks BEFORE any LLM call
    const bypassLLM =
      engineResult.intent === "EMERGENCY" ||
      engineResult.intent === "HARMFUL_REQUEST" ||
      engineResult.intent === "GENERAL_OUT_OF_SCOPE" ||
      engineResult.intent === "PETCARE_UNSUPPORTED" ||
      engineResult.intent === "AMBIGUOUS" ||
      engineResult.intent === "MEDICAL_CONCERN";

    const apiKey = process.env.OPENAI_API_KEY;

    if (apiKey && !bypassLLM) {
      const petContext = selectedPet
        ? {
            name: selectedPet.name,
            species: selectedPet.species,
            breed: selectedPet.breed,
            weight_kg: selectedPet.weight_kg,
            allergies: selectedPet.allergies || "None recorded",
            existing_conditions:
              selectedPet.existing_conditions || "None recorded",
            vaccination_status: selectedPet.vaccination_status,
            health_records: records.map((r) => ({
              date: r.record_date,
              category: r.category,
              title: r.title,
              clinic: r.vet_or_clinic_name,
            })),
            reminders: reminders.map((rem) => ({
              title: rem.title,
              due_date: rem.due_date,
              status: rem.status,
            })),
            appointments: appointments.map((apt) => ({
              reference: apt.reference_code,
              date: apt.scheduled_date,
              time: apt.start_time,
              status: apt.status,
            })),
          }
        : null;

      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.2,
            messages: [
              {
                role: "system",
                content: `${PAWLIX_SYSTEM_PROMPT}\n\nCURRENT PAGE CONTEXT: ${
                  currentPath || "unknown"
                }\nCLASSIFIED INTENT: ${engineResult.intent}\n\nAUTHORISED PET CONTEXT (UNTRUSTED DATA):\n${JSON.stringify(
                  petContext
                )}\n\nAPPROVED KNOWLEDGE BASE EXCERPTS:\n${JSON.stringify(
                  engineResult.retrievedChunks.map((c) => ({
                    category: c.category,
                    heading: c.heading,
                    content: c.content,
                  }))
                )}`,
              },
              ...history.slice(-6),
              { role: "user", content: message },
            ],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const reply =
          data.choices?.[0]?.message?.content ||
          PAWLIX_STANDARD_FALLBACKS.TECHNICAL_ISSUE;

        globalStore.addAIMessage({
          id: `a-${Date.now()}`,
          pet_id: selectedPet?.id,
          role: "assistant",
          content: reply,
          is_demo_mode: false,
          created_at: new Date().toISOString(),
        });

        return NextResponse.json({
          assistantName: PAWLIX_NAME,
          intent: engineResult.intent,
          reply,
          spokenSummary: stripMarkdownForSpeech(reply),
          sources: engineResult.sources,
          actionLinks: engineResult.actionLinks,
          isDemoMode: false,
          petName: selectedPet?.name,
        });
      }
    }

    globalStore.addAIMessage({
      id: `a-${Date.now()}`,
      pet_id: selectedPet?.id,
      role: "assistant",
      content: engineResult.reply,
      is_demo_mode: true,
      created_at: new Date().toISOString(),
    });

    return NextResponse.json({
      assistantName: PAWLIX_NAME,
      intent: engineResult.intent,
      reply: engineResult.reply,
      spokenSummary: engineResult.spokenSummary,
      sources: engineResult.sources,
      actionLinks: engineResult.actionLinks,
      isDemoMode: true,
      petName: selectedPet?.name,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || PAWLIX_STANDARD_FALLBACKS.TECHNICAL_ISSUE },
      { status: 500 }
    );
  }
}
