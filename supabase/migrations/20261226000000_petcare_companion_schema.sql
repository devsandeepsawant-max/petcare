-- -------------------------------------------------------------
-- PETCARE COMPANION - UNIFIED RELATIONAL POSTGRESQL SCHEMA
-- Extends existing grooming schema with full PetCare Companion tables & RLS
-- -------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (Updated roles: pet_parent, veterinarian, provider, admin)
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('pet_parent', 'veterinarian', 'provider', 'admin', 'customer', 'groomer'));

-- 2. PETS (Extended with species, blood_group, microchip_id, emergency_contact, existing_conditions)
ALTER TABLE public.pets
  ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS species TEXT NOT NULL DEFAULT 'DOG' CHECK (species IN ('DOG', 'CAT', 'BIRD', 'RABBIT', 'OTHER')),
  ADD COLUMN IF NOT EXISTS blood_group TEXT,
  ADD COLUMN IF NOT EXISTS microchip_id TEXT,
  ADD COLUMN IF NOT EXISTS existing_conditions TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact TEXT;

-- 3. PET CAREGIVERS (Authorized sharing with family, sitters, vets)
CREATE TABLE IF NOT EXISTS public.pet_caregivers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    caregiver_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    caregiver_name TEXT NOT NULL,
    caregiver_email TEXT NOT NULL,
    caregiver_phone TEXT,
    relationship TEXT NOT NULL CHECK (relationship IN ('FAMILY', 'PET_SITTER', 'VETERINARIAN', 'GROOMER')),
    access_level TEXT NOT NULL CHECK (access_level IN ('VIEW_SUMMARY', 'VIEW_FULL_HEALTH', 'EMERGENCY_ONLY')) DEFAULT 'VIEW_SUMMARY',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. HEALTH RECORDS (Centralised vaccinations, deworming, vet consults, reports, prescriptions)
CREATE TABLE IF NOT EXISTS public.health_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN (
        'VACCINATION', 'MEDICATION', 'DEWORMING', 'VET_CONSULTATION',
        'MEDICAL_REPORT', 'PRESCRIPTION', 'ALLERGY', 'HEALTH_CHECKUP'
    )),
    title TEXT NOT NULL,
    record_date DATE NOT NULL,
    next_due_date DATE,
    vet_or_clinic_name TEXT,
    notes TEXT,
    attachment_url TEXT,
    attachment_name TEXT,
    is_verified BOOLEAN NOT NULL DEFAULT false,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. MEDICATIONS (Dedicated active/past medication schedule)
CREATE TABLE IF NOT EXISTS public.medications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    health_record_id UUID REFERENCES public.health_records(id) ON DELETE SET NULL,
    medication_name TEXT NOT NULL,
    dosage TEXT NOT NULL,
    frequency TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    prescribed_by TEXT,
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. REMINDERS (Smart reminder engine)
CREATE TABLE IF NOT EXISTS public.reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN (
        'VACCINATION', 'MEDICATION', 'DEWORMING', 'GROOMING', 'VET_APPOINTMENT', 'HEALTH_CHECKUP'
    )),
    title TEXT NOT NULL,
    description TEXT,
    due_date DATE NOT NULL,
    due_time TIME,
    repeat_interval TEXT NOT NULL CHECK (repeat_interval IN ('NONE', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY')) DEFAULT 'NONE',
    status TEXT NOT NULL CHECK (status IN ('UPCOMING', 'DUE_TODAY', 'OVERDUE', 'COMPLETED', 'SNOOZED')) DEFAULT 'UPCOMING',
    completed_at TIMESTAMPTZ,
    snoozed_until DATE,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. PROVIDERS (Marketplace: Vet clinics, Grooming, Boarding, Walking, Training)
CREATE TABLE IF NOT EXISTS public.providers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'VETERINARY_CLINIC', 'GROOMING', 'PET_BOARDING', 'PET_WALKING', 'PET_TRAINING'
    )),
    description TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    rating NUMERIC(3,2) NOT NULL DEFAULT 4.8,
    review_count INTEGER NOT NULL DEFAULT 0,
    starting_price_inr NUMERIC(10,2) NOT NULL DEFAULT 500.00,
    image_url TEXT,
    availability_hours TEXT NOT NULL DEFAULT '9:00 AM - 7:00 PM',
    verification_status TEXT NOT NULL CHECK (verification_status IN ('PENDING', 'VERIFIED', 'DEMO_SEEDED')) DEFAULT 'DEMO_SEEDED',
    is_verified BOOLEAN NOT NULL DEFAULT false,
    is_demo BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. PROVIDER SERVICES
CREATE TABLE IF NOT EXISTS public.provider_services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price_inr NUMERIC(10,2) NOT NULL,
    duration_mins INTEGER NOT NULL DEFAULT 45,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. BOOKINGS (Marketplace general service bookings alongside grooming appointments)
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_code TEXT NOT NULL UNIQUE,
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE RESTRICT,
    provider_service_id UUID REFERENCES public.provider_services(id) ON DELETE SET NULL,
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED')) DEFAULT 'PENDING',
    amount_inr NUMERIC(10,2) NOT NULL,
    notes TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    -- Prevent duplicate bookings for same provider & time slot unless cancelled
    UNIQUE(provider_id, booking_date, booking_time)
);

-- 10. AI CONVERSATIONS
CREATE TABLE IF NOT EXISTS public.ai_conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    pet_id UUID REFERENCES public.pets(id) ON DELETE SET NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    is_demo_mode BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- -------------------------------------------------------------
-- INDEXES
-- -------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_health_records_pet ON public.health_records(pet_id, record_date DESC);
CREATE INDEX IF NOT EXISTS idx_reminders_owner_due ON public.reminders(owner_id, due_date);
CREATE INDEX IF NOT EXISTS idx_providers_category_city ON public.providers(category, city);
CREATE INDEX IF NOT EXISTS idx_bookings_owner ON public.bookings(owner_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_pet_caregivers_pet ON public.pet_caregivers(pet_id);

-- -------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- -------------------------------------------------------------
ALTER TABLE public.pet_caregivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

-- Health Records: Owners, Authorized Caregivers (VIEW_FULL_HEALTH), or Admins only
-- Service providers do NOT automatically receive access to medical records.
CREATE POLICY "Owners and authorized caregivers view health records" ON public.health_records FOR SELECT USING (
  owner_id = auth.uid()
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.pet_caregivers pc
    WHERE pc.pet_id = health_records.pet_id
      AND pc.caregiver_user_id = auth.uid()
      AND pc.is_active = true
      AND pc.access_level = 'VIEW_FULL_HEALTH'
  )
);
CREATE POLICY "Owners manage own health records" ON public.health_records FOR ALL USING (
  owner_id = auth.uid() OR public.is_admin()
);

-- Medications: Strict owner/admin access
CREATE POLICY "Owners manage own medications" ON public.medications FOR ALL USING (
  owner_id = auth.uid() OR public.is_admin()
);

-- Reminders: Strict owner/admin access
CREATE POLICY "Owners manage own reminders" ON public.reminders FOR ALL USING (
  owner_id = auth.uid() OR public.is_admin()
);

-- Pet Caregivers: Owners manage sharing
CREATE POLICY "Owners manage pet caregivers" ON public.pet_caregivers FOR ALL USING (
  owner_id = auth.uid() OR public.is_admin()
);

-- Providers & Provider Services: Publicly readable when active; providers edit own; admins manage all
CREATE POLICY "Public view active providers" ON public.providers FOR SELECT USING (
  is_active = true OR user_id = auth.uid() OR public.is_admin()
);
CREATE POLICY "Providers manage own listing" ON public.providers FOR UPDATE USING (
  user_id = auth.uid() OR public.is_admin()
);
CREATE POLICY "Admins manage all providers" ON public.providers FOR ALL USING (public.is_admin());

CREATE POLICY "Public view provider services" ON public.provider_services FOR SELECT USING (true);

-- Bookings: Owners view own; Providers view bookings for their provider_id; Admins view all
CREATE POLICY "Owners view own bookings" ON public.bookings FOR SELECT USING (
  owner_id = auth.uid()
  OR provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
  OR public.is_admin()
);
CREATE POLICY "Owners create own bookings" ON public.bookings FOR INSERT WITH CHECK (
  owner_id = auth.uid() OR public.is_admin()
);

-- AI Conversations: Strict user-private access
CREATE POLICY "Users manage own AI conversations" ON public.ai_conversations FOR ALL USING (
  user_id = auth.uid() OR public.is_admin()
);

