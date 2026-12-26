# PetCare Companion — Architecture & Phase Plan

## 1. Product Vision
**PetCare Companion — One Platform. Every Aspect of Your Pet's Care.**

Unified pet-care ecosystem combining:
- Digital Pet Profiles & Caregiver Sharing
- Centralised Health Records & Secure Document Storage
- Smart Reminder Engine (Upcoming, Due Today, Overdue, Completed)
- **Chronological Pet Health Timeline** (Signature Differentiator)
- Pet Service Marketplace (Vet Clinics, Grooming, Boarding, Walking, Training)
- Collision-Free Booking Management (preserving & extending Pawsome Grooming Studio)
- AI Pet Care Assistant (Server-side OpenAI with strict veterinary safety guardrails + Demo Mode)
- Role-Based Portals: Pet Parent, Veterinarian, Pet Service Provider, Platform Administrator

## 2. System Architecture

```mermaid
flowchart TD
    subgraph UI["Next.js 15 App Router (Teal, Soft Blue & White UI)"]
        Public["Public & Discovery<br/>/, /marketplace, /services, /pricing"]
        Parent["Pet Parent Hub<br/>/account, /account/pets, /account/health,<br/>/account/reminders, /account/timeline"]
        Booking["Booking Engine<br/>/booking (Slot Check + Razorpay)"]
        AI["AI Care Assistant<br/>/assistant"]
        Provider["Provider & Vet Portal<br/>/provider, /groomer"]
        Admin["Platform Admin<br/>/admin"]
    end

    subgraph API["Next.js Server Route Handlers"]
        AvailAPI["/api/availability"]
        BookAPI["/api/bookings"]
        AIAPI["/api/ai/assistant (OpenAI + Safety Guardrails)"]
        PayAPI["/api/payments/razorpay/*"]
    end

    subgraph Data["PostgreSQL + Supabase Auth & Storage + Local Store"]
        Tables["14+ Core Tables with RLS<br/>profiles, pets, pet_caregivers, health_records,<br/>medications, reminders, providers, provider_services,<br/>bookings, appointments, pet_documents, notifications,<br/>reviews, ai_conversations"]
    end

    UI --> API
    API --> Data
```

## 3. Preserved & Extended Components
- Preserved: `src/app/services/*`, `src/app/pricing/page.tsx`, `src/app/booking/page.tsx`, `src/components/booking/BookingWizard.tsx`, `src/app/api/availability/route.ts`, `src/app/api/bookings/route.ts`, `src/app/api/payments/razorpay/*`, `src/app/groomer/*`, `src/app/admin/*`.
- Extended: `src/lib/types/index.ts`, `src/lib/data/mock-data.ts`, `src/lib/data/store.ts`, `src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx`.
- Added: Health Records, Smart Reminders, Pet Health Timeline, Service Marketplace, AI Assistant, Caregiver Sharing, Vet/Provider & Admin Marketplace views, and full PetCare Companion SQL migrations.

