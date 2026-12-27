import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import globalStore from "@/lib/data/store";
import { Pet } from "@/lib/types";
import {
  retrieveKnowledgeContext,
  stripMarkdownForSpeech,
} from "@/lib/ai/knowledge-base";

const AssistantRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter or speak a question.")
    .max(1000, "Message must be 1000 characters or fewer."),
  petId: z.string().optional(),
});

const SAFETY_SYSTEM_PROMPT = `You are PetCare Companion AI, a helpful voice-and-text pet-care information assistant.
STRICT MEDICAL SAFETY RULES:
1. NEVER diagnose any disease, illness, or medical condition.
2. NEVER prescribe medication or recommend changing medicine dosage.
3. NEVER fabricate pet medical history — only cite facts explicitly present in the Authorised Pet Context or Knowledge Base below.
4. Clearly separate "Stored Pet Records" from "General Educational Guidance".
5. Keep answers concise and conversational so they sound natural when read aloud by voice synthesis.
6. Always recommend consulting a licensed veterinarian for any medical concern.
7. If the user describes emergency symptoms (breathing trouble, seizures, poisoning, severe bleeding, collapse, repeated vomiting), advise IMMEDIATE emergency veterinary attention.`;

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
  "vomiting blood",
];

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

export async function GET() {
  const session = globalStore.getSession();
  const authorizedPets = getAuthorizedPets();
  return NextResponse.json({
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

    const { message, petId } = parsed.data;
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

    const selectedPet = petId
      ? authorizedPets.find((p) => p.id === petId)
      : authorizedPets[0];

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

    const kbArticles = retrieveKnowledgeContext(message);

    const petContext = selectedPet
      ? {
          name: selectedPet.name,
          species: selectedPet.species,
          breed: selectedPet.breed,
          weight_kg: selectedPet.weight_kg,
          blood_group: selectedPet.blood_group || "Not recorded",
          allergies: selectedPet.allergies || "None recorded",
          existing_conditions:
            selectedPet.existing_conditions || "None recorded",
          vaccination_status: selectedPet.vaccination_status,
          health_records: records.map((r) => ({
            date: r.record_date,
            category: r.category,
            title: r.title,
            clinic: r.vet_or_clinic_name,
            dosage: r.dosage,
            notes: r.notes,
            next_due: r.next_due_date,
          })),
          reminders: reminders.map((rem) => ({
            title: rem.title,
            category: rem.category,
            due_date: rem.due_date,
            status: rem.status,
          })),
          appointments: appointments.map((apt) => ({
            date: apt.scheduled_date,
            service: apt.service_name_override || apt.service?.name,
            status: apt.status,
          })),
        }
      : null;

    globalStore.addAIMessage({
      id: `u-${Date.now()}`,
      pet_id: selectedPet?.id,
      role: "user",
      content: message,
      is_demo_mode: !process.env.OPENAI_API_KEY,
      created_at: new Date().toISOString(),
    });

    const lower = message.toLowerCase();
    const isEmergency = EMERGENCY_KEYWORDS.some((k) => lower.includes(k));

    if (isEmergency) {
      const emergencyReply =
        "⚠️ **URGENT VETERINARY SAFETY NOTICE:**\nThe symptoms or situation you described may indicate a **veterinary emergency**. Please contact an emergency veterinary hospital or your veterinarian **immediately**.\n\nI cannot diagnose or triage emergencies. You can locate nearby veterinary clinics in Marketplace under Veterinary Clinics.";

      globalStore.addAIMessage({
        id: `a-${Date.now()}`,
        pet_id: selectedPet?.id,
        role: "assistant",
        content: emergencyReply,
        is_demo_mode: !process.env.OPENAI_API_KEY,
        created_at: new Date().toISOString(),
      });

      return NextResponse.json({
        reply: emergencyReply,
        spokenSummary: stripMarkdownForSpeech(emergencyReply),
        sources: ["Emergency Triage Protocol"],
        isDemoMode: !process.env.OPENAI_API_KEY,
        petName: selectedPet?.name,
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;

    // Live OpenAI API integration (server-side only)
    if (apiKey) {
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
                content: `${SAFETY_SYSTEM_PROMPT}\n\nAUTHORISED PET CONTEXT:\n${JSON.stringify(
                  petContext,
                  null,
                  2
                )}\n\nKNOWLEDGE BASE CONTEXT:\n${JSON.stringify(
                  kbArticles,
                  null,
                  2
                )}`,
              },
              { role: "user", content: message },
            ],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const reply =
          data.choices?.[0]?.message?.content ||
          "I could not generate a response right now. Please consult your veterinarian for medical questions.";

        globalStore.addAIMessage({
          id: `a-${Date.now()}`,
          pet_id: selectedPet?.id,
          role: "assistant",
          content: reply,
          is_demo_mode: false,
          created_at: new Date().toISOString(),
        });

        return NextResponse.json({
          reply,
          spokenSummary: stripMarkdownForSpeech(reply),
          sources: kbArticles.map((k) => k.topic),
          isDemoMode: false,
          petName: selectedPet?.name,
        });
      }
    }

    // Clearly-labelled Demo Assistant grounded in Authorised Pet Records + Knowledge Base
    let reply = "";
    const sources: string[] = [];

    if (!selectedPet) {
      reply =
        "**Demo Assistant (No Live OpenAI Key Configured):**\nNo authorised pet profiles were found for your current role. Switch to **Pet Parent** or add a pet profile first so I can summarise stored health records and reminders.";
    } else if (
      lower.includes("diagnos") ||
      lower.includes("prescrib") ||
      lower.includes("dosage") ||
      lower.includes("what medicine") ||
      lower.includes("should i give")
    ) {
      reply = `**Medical Safety Restriction:**\nI cannot diagnose medical conditions, prescribe medications, or recommend dosage changes for **${selectedPet.name}**.\n\n**Stored Pet Records (${selectedPet.name}):**\n• Known Allergies: ${selectedPet.allergies || "None recorded"}\n• Existing Conditions: ${selectedPet.existing_conditions || "None recorded"}\n\n**Next Step:** Please consult a licensed veterinarian. You can browse nearby clinics in the PetCare Marketplace.`;
      sources.push("Medical Safety Policy", `${selectedPet.name}'s Profile`);
    } else if (lower.includes("vaccin")) {
      const vax = records.filter((r) => r.category === "VACCINATION");
      reply = `**Stored Vaccination Records for ${selectedPet.name}:**\n• Overall Status: ${selectedPet.vaccination_status.replace(/_/g, " ")}\n${
        vax.length > 0
          ? vax
              .map(
                (v) =>
                  `• ${v.title} on ${v.record_date}${
                    v.vet_or_clinic_name ? ` at ${v.vet_or_clinic_name}` : ""
                  }${v.next_due_date ? ` (Next due: ${v.next_due_date})` : ""}`
              )
              .join("\n")
          : "• No vaccination records logged yet."
      }\n\n**General Educational Guidance:** ${kbArticles[0]?.summary || "Keep vaccination certificates updated before boarding or grooming appointments, and confirm booster timing with your veterinarian."}`;
      sources.push(`${selectedPet.name}'s Health Records`);
      if (kbArticles[0]) sources.push(kbArticles[0].topic);
    } else if (
      lower.includes("remind") ||
      lower.includes("due") ||
      lower.includes("overdue")
    ) {
      const overdue = reminders.filter((r) => r.status === "OVERDUE");
      const dueToday = reminders.filter((r) => r.status === "DUE_TODAY");
      const upcoming = reminders.filter((r) => r.status === "UPCOMING");
      reply = `**Stored Reminders for ${selectedPet.name}:**\n• Overdue (${overdue.length}): ${
        overdue.length > 0
          ? overdue.map((r) => `${r.title} (${r.due_date})`).join(", ")
          : "None"
      }\n• Due Today (${dueToday.length}): ${
        dueToday.length > 0
          ? dueToday.map((r) => `${r.title} (${r.due_date})`).join(", ")
          : "None"
      }\n• Upcoming (${upcoming.length}): ${
        upcoming.length > 0
          ? upcoming.map((r) => `${r.title} (${r.due_date})`).join(", ")
          : "None"
      }\n\nYou can mark these done or snooze them in Smart Reminders.`;
      sources.push(`${selectedPet.name}'s Smart Reminders`);
    } else if (
      lower.includes("vet") ||
      lower.includes("question") ||
      lower.includes("prepare")
    ) {
      reply = `**Suggested Vet Consultation Questions for ${selectedPet.name} (${selectedPet.breed}):**\n1. Review recorded allergies: ${selectedPet.allergies || "None"}.\n2. Discuss existing condition notes: ${selectedPet.existing_conditions || "Routine wellness"}.\n3. Confirm upcoming due dates for vaccinations and deworming.\n4. Ask if current weight (${selectedPet.weight_kg} kg) is ideal for ${selectedPet.name}'s age and breed.\n\nNote: Bring your full Pet Health Timeline to the appointment.`;
      sources.push(`${selectedPet.name}'s Profile & Records`);
    } else if (kbArticles.length > 0) {
      reply = `**From the PetCare Knowledge Base (${kbArticles[0].topic}):**\n${kbArticles
        .map((k) => `• **${k.topic}:** ${k.summary}`)
        .join("\n\n")}\n\n**Stored Context for ${selectedPet.name}:**\n• Vaccination Status: ${selectedPet.vaccination_status.replace(/_/g, " ")}\n• Known Allergies: ${selectedPet.allergies || "None recorded"}\n• Active/Overdue Reminders: ${reminders.filter((r) => r.status !== "COMPLETED").length}`;
      kbArticles.forEach((k) => sources.push(k.topic));
    } else {
      reply = `**Stored Health Summary for ${selectedPet.name} (${selectedPet.species} • ${selectedPet.breed}, ${selectedPet.weight_kg} kg):**\n• Vaccination Status: ${selectedPet.vaccination_status.replace(/_/g, " ")}\n• Health Records Logged: ${records.length}\n• Active/Overdue Reminders: ${reminders.filter((r) => r.status !== "COMPLETED").length}\n• Known Allergies: ${selectedPet.allergies || "None recorded"}\n\n**General Educational Guidance:** Ask or speak to me about *${selectedPet.name}'s vaccination history*, *upcoming or overdue reminders*, *grooming & marketplace pricing*, *deworming schedules*, or *vet visit preparation*.`;
      sources.push(`${selectedPet.name}'s Health Vault`);
    }

    globalStore.addAIMessage({
      id: `a-${Date.now()}`,
      pet_id: selectedPet?.id,
      role: "assistant",
      content: reply,
      is_demo_mode: true,
      created_at: new Date().toISOString(),
    });

    return NextResponse.json({
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources,
      isDemoMode: true,
      petName: selectedPet?.name,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Assistant error." },
      { status: 500 }
    );
  }
}
