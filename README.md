# PetCare Companion — One Platform. Every Aspect of Your Pet's Care.

> A full-stack, responsive pet healthcare, timeline, and service-booking platform built with Next.js 15 (App Router), TypeScript, Tailwind CSS, Supabase PostgreSQL (with RLS), and a record-aware AI Pet Care Assistant.

---

## 1. Product Vision & Signature Differentiator

**PetCare Companion** unifies everyday pet parenting into one healthcare-inspired platform:
1. **Digital Pet Profiles & Caregiver Sharing:** Multi-pet profiles with species, breed, weight, blood group, microchip ID, allergies, existing conditions, emergency contacts, and granular caregiver sharing (`pet_caregivers`).
2. **Centralised Health Records Vault (`/account/health`):** CRUD for vaccinations, medications, deworming, vet consultations, medical reports, prescriptions, allergies, and checkups with PDF/image attachment validation.
3. **Smart Care Reminders (`/account/reminders`):** Categorized reminder engine showing **Overdue**, **Due Today**, **Upcoming**, and **Completed** tasks with snooze (+3d), completion, and repeat intervals.
4. **Unified Pet Health Timeline (`/account/timeline`):** The signature feature — chronologically merges health records, vaccinations, medications, appointments, grooming sessions, and reminders into one filterable medical & care feed.
5. **Pet Service Marketplace (`/marketplace`):** Discover Veterinary Clinics, Grooming Studios, Pet Boarding, Pet Walking, and Pet Training across Indian cities with INR pricing and demo-vs-verified badges.
6. **Collision-Free Booking Engine (`/booking` & `/marketplace/[id]`):** Preserves & extends the 10-step grooming booking wizard with real-time slot availability and double-booking protection.
7. **AI Pet Care Assistant (`/assistant`):** Server-side OpenAI integration (`/api/ai/assistant`) grounded in authorized pet records with strict medical safety guardrails (never diagnoses, never prescribes, never alters dosage, emergency triage notice) and a clearly labelled Demo Assistant fallback when no API key is configured.

---

## 2. Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, Zod.
- **Backend & Database:** Supabase PostgreSQL, Supabase Auth, Supabase Storage, Row Level Security (RLS), Next.js Server Route Handlers.
- **AI:** OpenAI API via server-side `/api/ai/assistant` (with Demo Assistant fallback).
- **Payments:** Razorpay server-side order & HMAC SHA-256 verification (`/api/payments/razorpay/*`) with sandbox demo mode.
- **Deployment:** Vercel + Supabase hosted PostgreSQL.

---

## 3. Architecture Diagram

See [docs/petcare-companion-architecture.md](docs/petcare-companion-architecture.md) for the full Mermaid architecture diagram.

---

## 4. Database Schema & Migrations

SQL migrations are located in `supabase/migrations/`:
- `20261124000000_init_schema.sql`: Core grooming, appointments, sessions, payments, and settings tables.
- `20261124000001_seed_demo_data.sql`: Initial grooming services, size pricing tiers, and groomers.
- `20261226000000_petcare_companion_schema.sql`: PetCare Companion extensions (`profiles`, `pets`, `pet_caregivers`, `health_records`, `medications`, `reminders`, `providers`, `provider_services`, `bookings`, `ai_conversations`) with strict Row Level Security policies.
- `20261226000001_petcare_seed.sql`: 8 realistic Indian demo service providers across Veterinary Clinics, Grooming, Boarding, Walking, and Training.

### Privacy & RLS Guarantees
- Pet owners can only read/write their own pets, health records, medications, and reminders.
- Authorized caregivers can only view records according to their granted `access_level`.
- Service providers do **not** automatically receive access to private medical records.

---

## 5. Getting Started & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (optional for zero-config demo mode)
cp .env.local.example .env.local

# 3. Start development server
npm run dev

# 4. Build production bundle
npm run build
```

Open `http://localhost:3000`. Use the **1-Click Role Switcher** in the navbar to switch between **Pet Parent**, **Veterinarian**, **Service Provider**, and **Admin**.

---

## 6. Hackathon Demo Flow

1. **Pet Parent Dashboard (`/account`):** View Milo & Bruno's overview, overdue/upcoming reminders, and quick actions.
2. **Add Pet & Health Record (`/account/pets/new`, `/account/health`):** Add a vaccination or medical report attachment.
3. **Smart Reminders (`/account/reminders`):** View overdue tick chewable, mark complete, or snooze.
4. **Signature Pet Health Timeline (`/account/timeline`):** Show unified chronological care history across records, reminders, and grooming sessions.
5. **Service Marketplace (`/marketplace`):** Filter by Veterinary Clinics or Grooming, view provider profile, and submit a booking request.
6. **AI Pet Care Assistant (`/assistant`):** Ask *"Explain Milo's vaccination history"* or *"Help prepare questions for a vet visit"*.

---

## 7. Known Limitations

- In zero-config local demo mode (when Supabase & OpenAI env vars are blank), data persists in the in-memory store for the active server session; connecting Supabase PostgreSQL + Storage enables permanent cloud persistence.
- External SMS/WhatsApp/Email delivery requires configuring `SMTP_*` or `WHATSAPP_API_KEY` credentials.
