import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import globalStore from "@/lib/data/store";
import { Pet } from "@/lib/types";
import {
  PAWLIX_NAME,
  PAWLIX_STANDARD_FALLBACKS,
  classifyPawlixIntent,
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
  currentPath: z.string().optional(),
});

const PAWLIX_SYSTEM_PROMPT = `You are ${PAWLIX_NAME}, an intelligent, friendly, empathetic and knowledgeable virtual pet care companion on the PetCare Companion PWA.
STRICT SAFETY & BEHAVIOUR RULES:
1. Priority order: (1) Pet safety, (2) Accuracy & reliability, (3) User intent, (4) Personalisation, (5) Helpful action, (6) Friendly conversation.
2. NEVER diagnose an animal, prescribe medication, recommend human medicines for pets, or suggest changing prescribed dosages.
3. NEVER hallucinate medical facts, clinic names, availability, prices, vaccination dates, or pet details. Only cite facts explicitly present in Authorised Pet Context or Knowledge Base.
4. For emergencies (difficulty breathing, seizures, collapse, suspected poisoning, severe bleeding, inability to urinate, severe injury, repeated vomiting with weakness), advise IMMEDIATE veterinary attention without delay.
5. For out-of-knowledge-base general questions, give a brief helpful response if reliable (or communicate uncertainty honestly) and politely guide back toward pet care.
6. Voice guidelines: keep spoken answers concise, warm, natural, and conversational.`;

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

    const { message, petId, currentPath } = parsed.data;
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

    const rawIntent = classifyPawlixIntent(message);
    const mentionedPetByName = authorizedPets.some((p) =>
      message.toLowerCase().includes(p.name.toLowerCase())
    );
    const intent =
      rawIntent === "GENERAL_RELATED" && mentionedPetByName
        ? "PETCARE_RELATED"
        : rawIntent;
    const kbArticles = retrieveKnowledgeContext(message);

    const petContext = selectedPet
      ? {
          name: selectedPet.name,
          species: selectedPet.species,
          breed: selectedPet.breed,
          weight_kg: selectedPet.weight_kg,
          blood_group: selectedPet.blood_group || "Not recorded",
          microchip_id: selectedPet.microchip_id || "Not recorded",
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
            attachment: r.attachment_name,
            next_due: r.next_due_date,
          })),
          reminders: reminders.map((rem) => ({
            title: rem.title,
            category: rem.category,
            due_date: rem.due_date,
            status: rem.status,
          })),
          appointments: appointments.map((apt) => ({
            reference: apt.reference_code,
            date: apt.scheduled_date,
            time: apt.start_time,
            service: apt.service_name_override || apt.service?.name,
            status: apt.status,
            amount_inr: apt.total_amount,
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

    if (intent === "EMERGENCY") {
      const emergencyReply = `⚠️ **URGENT VETERINARY SAFETY NOTICE:**\n${PAWLIX_STANDARD_FALLBACKS.EMERGENCY}`;

      globalStore.addAIMessage({
        id: `a-${Date.now()}`,
        pet_id: selectedPet?.id,
        role: "assistant",
        content: emergencyReply,
        is_demo_mode: !process.env.OPENAI_API_KEY,
        created_at: new Date().toISOString(),
      });

      return NextResponse.json({
        assistantName: PAWLIX_NAME,
        intent,
        reply: emergencyReply,
        spokenSummary: stripMarkdownForSpeech(emergencyReply),
        sources: ["Emergency Triage Protocol"],
        actionLinks: [
          {
            label: "Find Nearby Veterinary Clinics",
            href: "/marketplace?category=VETERINARY_CLINIC",
          },
        ],
        isDemoMode: !process.env.OPENAI_API_KEY,
        petName: selectedPet?.name,
      });
    }

    if (intent === "HARMFUL_REQUEST") {
      const harmfulReply = PAWLIX_STANDARD_FALLBACKS.HARMFUL_REQUEST;
      globalStore.addAIMessage({
        id: `a-${Date.now()}`,
        pet_id: selectedPet?.id,
        role: "assistant",
        content: harmfulReply,
        is_demo_mode: !process.env.OPENAI_API_KEY,
        created_at: new Date().toISOString(),
      });

      return NextResponse.json({
        assistantName: PAWLIX_NAME,
        intent,
        reply: harmfulReply,
        spokenSummary: harmfulReply,
        sources: ["Animal Welfare Policy"],
        actionLinks: [],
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
                content: `${PAWLIX_SYSTEM_PROMPT}\n\nCURRENT PAGE CONTEXT: ${currentPath || "unknown"}\nCLASSIFIED INTENT: ${intent}\n\nAUTHORISED PET CONTEXT:\n${JSON.stringify(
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
          intent,
          reply,
          spokenSummary: stripMarkdownForSpeech(reply),
          sources: kbArticles.map((k) => k.topic),
          actionLinks: [],
          isDemoMode: false,
          petName: selectedPet?.name,
        });
      }
    }

    // Clearly-labelled Demo Mode for Pawlix grounded in Authorised Pet Records + Knowledge Base
    const lower = message.toLowerCase();
    let reply = "";
    const sources: string[] = [];
    const actionLinks: { label: string; href: string }[] = [];

    if (!selectedPet && intent !== "GENERAL_RELATED") {
      reply = `Hi! I'm **${PAWLIX_NAME}** (Demo Mode). I don't see any authorised pet profiles for your current role yet. Switch to **Pet Parent** or add a pet profile so I can personalise answers with stored records.`;
      actionLinks.push({ label: "Add Pet Profile", href: "/account/pets/new" });
    } else if (intent === "MEDICAL_CONCERN") {
      reply = `**Medical Safety Restriction (${PAWLIX_NAME}):**\nYour pet's health comes first—I cannot diagnose medical conditions, prescribe medications, or recommend dosage changes${
        selectedPet ? ` for **${selectedPet.name}**` : ""
      }. I'd recommend getting a licensed veterinarian to check this as soon as possible.\n\n${
        selectedPet
          ? `**Stored Pet Records (${selectedPet.name}):**\n• Known Allergies: ${selectedPet.allergies || "None recorded"}\n• Existing Conditions: ${selectedPet.existing_conditions || "None recorded"}\n`
          : ""
      }`;
      sources.push("Medical Safety Policy");
      if (selectedPet) sources.push(`${selectedPet.name}'s Profile`);
      actionLinks.push({
        label: "Find Nearby Veterinarians",
        href: "/marketplace?category=VETERINARY_CLINIC",
      });
    } else if (intent === "GENERAL_RELATED") {
      if (lower.includes("prime minister of india")) {
        reply =
          "The Prime Minister of India is Narendra Modi. I'm primarily designed as **Pawlix** to help with pet care, but I'm happy to answer general questions too! What would you like to know about your furry friend?";
      } else {
        reply = PAWLIX_STANDARD_FALLBACKS.GENERAL_UNRELATED;
      }
      sources.push("Out-of-Scope General Strategy");
    } else if (intent === "UNSUPPORTED_OR_UNCERTAIN") {
      reply = PAWLIX_STANDARD_FALLBACKS.UNKNOWN_INFO;
      sources.push("Uncertainty Fallback");
    } else if (
      (lower.includes("health report") ||
        lower.includes("health record") ||
        lower.includes("medical history") ||
        lower.includes("medical report") ||
        lower.includes("checkup") ||
        lower.includes("deworm") ||
        lower.includes("prescription") ||
        lower.includes("timeline")) &&
      selectedPet
    ) {
      reply = `**Complete Health Report for ${selectedPet.name} (${selectedPet.species} • ${selectedPet.breed}, ${selectedPet.weight_kg} kg):**\n• **Vaccination Status:** ${selectedPet.vaccination_status.replace(/_/g, " ")}\n• **Blood Group:** ${selectedPet.blood_group || "Not recorded"} | **Microchip:** ${selectedPet.microchip_id || "Not recorded"}\n• **Allergies:** ${selectedPet.allergies || "None recorded"}\n• **Existing Conditions:** ${selectedPet.existing_conditions || "None recorded"}\n\n**Recorded Health Logs (${records.length}):**\n${
        records.length > 0
          ? records
              .map(
                (r) =>
                  `• [${r.category.replace(/_/g, " ")}] **${r.title}** on ${r.record_date}${
                    r.vet_or_clinic_name ? ` — ${r.vet_or_clinic_name}` : ""
                  }${r.dosage ? ` (Dosage: ${r.dosage})` : ""}${
                    r.attachment_name ? ` [Doc: ${r.attachment_name}]` : ""
                  }`
              )
              .join("\n")
          : "• No health records logged yet."
      }\n\n**Active Reminders:** ${reminders.filter((r) => r.status !== "COMPLETED").length} pending/overdue.`;
      sources.push(`${selectedPet.name}'s Health Vault`);
      actionLinks.push(
        { label: "View Pet Health Timeline", href: "/account/timeline" },
        { label: "Open Health Records Vault", href: "/account/health" }
      );
    } else if (lower.includes("vaccin") && selectedPet) {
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
      }\n\n**General Educational Guidance:** ${kbArticles[0]?.summary || "Always confirm booster dates with your veterinarian."}`;
      sources.push(`${selectedPet.name}'s Health Records`);
      if (kbArticles[0]) sources.push(kbArticles[0].topic);
      actionLinks.push({
        label: "Manage Vaccination Records",
        href: "/account/health",
      });
    } else if (
      (lower.includes("remind") ||
        lower.includes("due") ||
        lower.includes("overdue")) &&
      selectedPet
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
      }`;
      sources.push(`${selectedPet.name}'s Smart Reminders`);
      actionLinks.push({ label: "Open Smart Reminders", href: "/account/reminders" });
    } else if (
      (lower.includes("appointment") ||
        lower.includes("booking") ||
        lower.includes("my bookings") ||
        lower.includes("booked")) &&
      selectedPet
    ) {
      reply = `**Stored Appointments for ${selectedPet.name} (${appointments.length}):**\n${
        appointments.length > 0
          ? appointments
              .map(
                (a) =>
                  `• **${a.reference_code}** — ${
                    a.service_name_override || a.service?.name || "Care Service"
                  } on ${a.scheduled_date} at ${a.start_time} (**${a.status}**, ₹${a.total_amount})`
              )
              .join("\n")
          : "• No appointments booked yet."
      }`;
      sources.push(`${selectedPet.name}'s Appointments`);
      actionLinks.push(
        { label: "View Booking History", href: "/account/bookings" },
        { label: "Book New Appointment", href: "/booking" }
      );
    } else if (
      (lower.includes("nearby vet") ||
        lower.includes("find a vet") ||
        lower.includes("find vet") ||
        lower.includes("veterinarian")) &&
      !lower.includes("question")
    ) {
      const vets = globalStore.getProviders({ category: "VETERINARY_CLINIC" });
      reply = `**Veterinary Clinics in PetCare Marketplace (${vets.length} available):**\n${vets
        .map(
          (v) =>
            `• **${v.name}** (${v.city}) — ${v.address} | From ₹${v.starting_price_inr} | ${v.availability_hours} [${v.is_demo ? "Demo Seeded" : "Verified"}]`
        )
        .join("\n")}\n\nTell me your preferred date and city in the form above to request a visit, or open the clinic directly.`;
      sources.push("PetCare Marketplace Database");
      actionLinks.push({
        label: "Browse Veterinary Clinics",
        href: "/marketplace?category=VETERINARY_CLINIC",
      });
    } else if (lower.includes("book grooming") || (lower.includes("book") && lower.includes("groom"))) {
      const services = globalStore.getServices();
      reply = `Sure! Fill in the **Book Grooming Details** card above to confirm your slot directly with our studio.\n\n**Available Grooming Packages:**\n${services
        .map(
          (s) =>
            `• **${s.name}** — Starting ₹${Math.min(
              ...s.pricing.map((p) => p.base_price)
            )} (~${s.base_duration_mins} mins)`
        )
        .join("\n")}`;
      sources.push("Pawsome Grooming Catalog");
      actionLinks.push({ label: "Open 10-Step Booking Wizard", href: "/booking" });
    } else if (
      lower.includes("vet") &&
      (lower.includes("question") || lower.includes("prepare")) &&
      selectedPet
    ) {
      reply = `**Suggested Vet Consultation Questions for ${selectedPet.name} (${selectedPet.breed}):**\n1. Review recorded allergies: ${selectedPet.allergies || "None"}.\n2. Discuss existing condition notes: ${selectedPet.existing_conditions || "Routine wellness"}.\n3. Confirm upcoming due dates for vaccinations and deworming.\n4. Ask if current weight (${selectedPet.weight_kg} kg) is ideal.`;
      sources.push(`${selectedPet.name}'s Profile & Records`);
      actionLinks.push({
        label: "Open Health Timeline for Vet Visit",
        href: "/account/timeline",
      });
    } else if (lower.includes("profile") && selectedPet) {
      reply = `**Authorised Pet Profiles (${authorizedPets.length}):**\n${authorizedPets
        .map(
          (p) =>
            `• **${p.name}** (${p.species} • ${p.breed}, ${p.weight_kg} kg, ${p.size_category}) — Vaccines: ${p.vaccination_status.replace(/_/g, " ")}`
        )
        .join("\n")}`;
      sources.push("Pet Profiles Vault");
      actionLinks.push(
        { label: "Manage Pet Profiles", href: "/account/pets" },
        { label: "View Health Timeline", href: "/account/timeline" }
      );
    } else if (kbArticles.length > 0) {
      reply = `**Pawlix Knowledge Base (${kbArticles[0].topic}):**\n${kbArticles
        .map((k) => `• **${k.topic}:** ${k.summary}`)
        .join("\n\n")}${
        selectedPet
          ? `\n\n**Personalised Context for ${selectedPet.name}:**\n• Vaccination Status: ${selectedPet.vaccination_status.replace(/_/g, " ")}\n• Known Allergies: ${selectedPet.allergies || "None recorded"}\n• Active Reminders: ${reminders.filter((r) => r.status !== "COMPLETED").length}`
          : ""
      }`;
      kbArticles.forEach((k) => sources.push(k.topic));
      if (kbArticles[0].actionLink) {
        actionLinks.push({
          label: `Open ${kbArticles[0].topic}`,
          href: kbArticles[0].actionLink,
        });
      }
    } else if (selectedPet) {
      reply = `Hi! I'm **${PAWLIX_NAME}**. Here is **${selectedPet.name}'s** stored summary (${selectedPet.species} • ${selectedPet.breed}, ${selectedPet.weight_kg} kg):\n• Vaccination Status: ${selectedPet.vaccination_status.replace(/_/g, " ")}\n• Health Records Logged: ${records.length}\n• Appointments: ${appointments.length}\n• Active/Overdue Reminders: ${reminders.filter((r) => r.status !== "COMPLETED").length}\n\nAsk me about ${selectedPet.name}'s **health report**, **vaccinations**, **reminders**, **appointments**, or **book grooming**!`;
      sources.push(`${selectedPet.name}'s Health Vault`);
      actionLinks.push(
        { label: "View Health Timeline", href: "/account/timeline" },
        { label: "Book Grooming", href: "/booking" }
      );
    } else {
      reply = PAWLIX_STANDARD_FALLBACKS.GENERAL_UNRELATED;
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
      assistantName: PAWLIX_NAME,
      intent,
      reply,
      spokenSummary: stripMarkdownForSpeech(reply),
      sources,
      actionLinks,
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
