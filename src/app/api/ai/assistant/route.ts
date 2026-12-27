import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import globalStore from "@/lib/data/store";
import { getActiveAuthContext, canUserAccessPetDemo } from "@/lib/auth/session";
import { Pet, HealthRecord, Reminder } from "@/lib/types";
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

async function getAuthorizedPetsAndContext(): Promise<{
  ctx: Awaited<ReturnType<typeof getActiveAuthContext>>;
  authorizedPets: Pet[];
}> {
  const ctx = await getActiveAuthContext();

  if (ctx.mode === "supabase" && ctx.supabase) {
    if (!ctx.userId) return { ctx, authorizedPets: [] };
    const { data } = await ctx.supabase
      .from("pets")
      .select("*")
      .order("created_at", { ascending: false });
    return { ctx, authorizedPets: (data as Pet[]) || [] };
  }

  const allPets = globalStore.getAllPets();
  if (!ctx.userId || !ctx.role) {
    return { ctx, authorizedPets: [] };
  }

  const authorizedPets = allPets.filter((pet) =>
    canUserAccessPetDemo(pet, ctx.userId!, ctx.role!, ctx.email)
  );
  return { ctx, authorizedPets };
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
  const { ctx, authorizedPets } = await getAuthorizedPetsAndContext();
  return NextResponse.json({
    assistantName: PAWLIX_NAME,
    authorizedPets: authorizedPets.map((p) => ({
      id: p.id,
      name: p.name,
      breed: p.breed,
      species: p.species,
    })),
    role: ctx.role || "pet_parent",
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
    const { ctx, authorizedPets } = await getAuthorizedPetsAndContext();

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
    let records: HealthRecord[] = [];
    let reminders: Reminder[] = [];

    if (selectedPet) {
      if (ctx.mode === "supabase" && ctx.supabase) {
        const [{ data: hrData }, { data: remData }] = await Promise.all([
          ctx.supabase
            .from("health_records")
            .select("*")
            .eq("pet_id", selectedPet.id)
            .order("record_date", { ascending: false }),
          ctx.supabase
            .from("reminders")
            .select("*")
            .eq("pet_id", selectedPet.id)
            .order("due_date", { ascending: true }),
        ]);
        records = (hrData as HealthRecord[]) || [];
        reminders = (remData as Reminder[]) || [];
      } else {
        records = globalStore.getHealthRecords({ petId: selectedPet.id });
        reminders = globalStore.getReminders({ petId: selectedPet.id });
      }
    }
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
