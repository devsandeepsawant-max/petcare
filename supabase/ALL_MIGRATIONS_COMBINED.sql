-- === supabase/migrations/20261124000000_init_schema.sql ===
-- -------------------------------------------------------------
-- DOG GROOMING BUSINESS MANAGEMENT & ONLINE BOOKING MVP SCHEMA
-- -------------------------------------------------------------

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (Extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL CHECK (role IN ('customer', 'groomer', 'admin')) DEFAULT 'customer',
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. CUSTOMERS
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT,
    emergency_contact TEXT,
    internal_notes TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. PETS
CREATE TABLE IF NOT EXISTS public.pets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    breed TEXT NOT NULL,
    size_category TEXT NOT NULL CHECK (size_category IN ('SMALL', 'MEDIUM', 'LARGE')),
    weight_kg NUMERIC(5,2) NOT NULL DEFAULT 5.0,
    gender TEXT NOT NULL CHECK (gender IN ('MALE', 'FEMALE')),
    date_of_birth DATE,
    coat_type TEXT NOT NULL DEFAULT 'Short',
    allergies TEXT,
    temperament TEXT NOT NULL DEFAULT 'Friendly',
    special_handling_notes TEXT,
    vaccination_status TEXT NOT NULL CHECK (vaccination_status IN ('UP_TO_DATE', 'EXPIRED', 'NOT_DECLARED')) DEFAULT 'NOT_DECLARED',
    vaccination_doc_url TEXT,
    photo_url TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. PET HEALTH RECORDS
CREATE TABLE IF NOT EXISTS public.pet_health_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    vet_name TEXT,
    vet_clinic TEXT,
    vet_phone TEXT,
    medical_conditions TEXT,
    known_allergies TEXT,
    sensitivities TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. PET DOCUMENTS
CREATE TABLE IF NOT EXISTS public.pet_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    doc_type TEXT NOT NULL CHECK (doc_type IN ('VACCINATION', 'MEDICAL', 'REGISTRATION', 'OTHER')),
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. SERVICES
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    short_description TEXT NOT NULL,
    image_url TEXT,
    base_duration_mins INTEGER NOT NULL DEFAULT 60,
    requires_assessment BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. SERVICE PRICING (by Pet Size)
CREATE TABLE IF NOT EXISTS public.service_pricing (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
    pet_size TEXT NOT NULL CHECK (pet_size IN ('SMALL', 'MEDIUM', 'LARGE')),
    base_price NUMERIC(10,2) NOT NULL,
    estimated_duration_mins INTEGER NOT NULL DEFAULT 60,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(service_id, pet_size)
);

-- 8. SERVICE ADDONS
CREATE TABLE IF NOT EXISTS public.service_addons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(10,2) NOT NULL,
    duration_mins INTEGER NOT NULL DEFAULT 15,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. GROOMERS
CREATE TABLE IF NOT EXISTS public.groomers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    bio TEXT,
    avatar_url TEXT,
    experience_years INTEGER NOT NULL DEFAULT 2,
    specialties TEXT[] DEFAULT ARRAY[]::TEXT[],
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. GROOMER AVAILABILITY
CREATE TABLE IF NOT EXISTS public.groomer_availability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    groomer_id UUID NOT NULL REFERENCES public.groomers(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(groomer_id, day_of_week, start_time)
);

-- 11. APPOINTMENTS
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_code TEXT NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE RESTRICT,
    groomer_id UUID REFERENCES public.groomers(id) ON DELETE SET NULL,
    service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
    scheduled_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW')) DEFAULT 'PENDING',
    pet_size TEXT NOT NULL CHECK (pet_size IN ('SMALL', 'MEDIUM', 'LARGE')),
    base_price NUMERIC(10,2) NOT NULL,
    addons_total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10,2) NOT NULL,
    deposit_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    special_instructions TEXT,
    cancellation_reason TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. APPOINTMENT ITEMS (Pricing Snapshots)
CREATE TABLE IF NOT EXISTS public.appointment_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL CHECK (item_type IN ('SERVICE', 'ADDON')),
    item_id UUID NOT NULL,
    name TEXT NOT NULL,
    unit_price NUMERIC(10,2) NOT NULL,
    duration_mins INTEGER NOT NULL DEFAULT 15,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13. GROOMING SESSIONS
CREATE TABLE IF NOT EXISTS public.grooming_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID NOT NULL UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE,
    groomer_id UUID NOT NULL REFERENCES public.groomers(id) ON DELETE RESTRICT,
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE RESTRICT,
    check_in_time TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    coat_condition_notes TEXT,
    behavior_notes TEXT,
    vet_referral_flag BOOLEAN NOT NULL DEFAULT false,
    vet_referral_reason TEXT,
    pre_groom_photo_url TEXT,
    post_groom_photo_url TEXT,
    completed_services TEXT[] DEFAULT ARRAY[]::TEXT[],
    status TEXT NOT NULL CHECK (status IN ('SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED')) DEFAULT 'SCHEDULED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. GROOMING NOTES
CREATE TABLE IF NOT EXISTS public.grooming_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.grooming_sessions(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.profiles(id),
    note_type TEXT NOT NULL CHECK (note_type IN ('CHECK_IN', 'OBSERVATION', 'INCIDENT', 'CUSTOMER_COMMUNICATION', 'COMPLETION')),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. GROOMING PHOTOS
CREATE TABLE IF NOT EXISTS public.grooming_photos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.grooming_sessions(id) ON DELETE CASCADE,
    photo_type TEXT NOT NULL CHECK (photo_type IN ('BEFORE', 'AFTER', 'COAT_CONDITION', 'OTHER')),
    photo_url TEXT NOT NULL,
    caption TEXT,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 16. PAYMENTS
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE RESTRICT,
    amount NUMERIC(10,2) NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('CASH', 'UPI', 'RAZORPAY')),
    payment_status TEXT NOT NULL CHECK (payment_status IN ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED')) DEFAULT 'PENDING',
    transaction_ref TEXT,
    is_deposit BOOLEAN NOT NULL DEFAULT false,
    is_demo BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 17. INVOICES
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID NOT NULL UNIQUE REFERENCES public.appointments(id) ON DELETE RESTRICT,
    invoice_number TEXT NOT NULL UNIQUE,
    subtotal NUMERIC(10,2) NOT NULL,
    tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10,2) NOT NULL,
    issued_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL DEFAULT CURRENT_DATE,
    pdf_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 18. REVIEWS
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID NOT NULL UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    is_approved BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 19. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('BOOKING_CREATED', 'BOOKING_CONFIRMED', 'BOOKING_CANCELLED', 'REMINDER', 'GROOMING_COMPLETED', 'PAYMENT_RECEIVED')),
    channel TEXT NOT NULL CHECK (channel IN ('EMAIL', 'WHATSAPP', 'IN_APP')),
    recipient TEXT NOT NULL,
    subject TEXT,
    content TEXT NOT NULL,
    sent_at TIMESTAMPTZ,
    status TEXT NOT NULL CHECK (status IN ('QUEUED', 'SENT', 'FAILED')) DEFAULT 'QUEUED',
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 20. INCIDENTS (Veterinary and safety concerns)
CREATE TABLE IF NOT EXISTS public.incidents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.grooming_sessions(id) ON DELETE CASCADE,
    pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
    groomer_id UUID NOT NULL REFERENCES public.groomers(id),
    incident_type TEXT NOT NULL CHECK (incident_type IN ('SKIN_IRRITATION', 'EAR_INFECTION_NOTICED', 'MATTED_COAT_RISK', 'MINOR_SCRATCH', 'BEHAVIORAL_AGGRESSION', 'OTHER')),
    description TEXT NOT NULL,
    vet_referral_advised BOOLEAN NOT NULL DEFAULT false,
    customer_notified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 21. BUSINESS SETTINGS
CREATE TABLE IF NOT EXISTS public.business_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_name TEXT NOT NULL DEFAULT 'Pawsome Grooming Studio',
    tagline TEXT NOT NULL DEFAULT 'Because Every Dog Deserves a Little Extra Care',
    address TEXT NOT NULL DEFAULT '124 Green Glen Park, Bangalore 560103',
    phone TEXT NOT NULL DEFAULT '+91 98765 43210',
    email TEXT NOT NULL DEFAULT 'contact@pawsomecare.com',
    opening_time TIME NOT NULL DEFAULT '09:00:00',
    closing_time TIME NOT NULL DEFAULT '19:00:00',
    booking_interval_mins INTEGER NOT NULL DEFAULT 30,
    cancellation_hours_window INTEGER NOT NULL DEFAULT 24,
    require_deposit BOOLEAN NOT NULL DEFAULT false,
    deposit_percentage INTEGER NOT NULL DEFAULT 20,
    razorpay_enabled BOOLEAN NOT NULL DEFAULT false,
    upi_enabled BOOLEAN NOT NULL DEFAULT true,
    cash_enabled BOOLEAN NOT NULL DEFAULT true,
    is_demo_mode BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 22. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- -------------------------------------------------------------
-- INDEXES FOR PERFORMANCE
-- -------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_appointments_date_groomer ON public.appointments(scheduled_date, groomer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_customer ON public.appointments(customer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON public.appointments(status);
CREATE INDEX IF NOT EXISTS idx_pets_customer ON public.pets(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_appointment ON public.payments(appointment_id);

-- -------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- -------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_health_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groomers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groomer_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grooming_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Users can read and update their own profile; Admins have full access
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (id = auth.uid() OR public.is_admin());

-- Services & Pricing: Publicly readable for active records; Admin editable
CREATE POLICY "Public can view active services" ON public.services FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Admin can manage services" ON public.services FOR ALL USING (public.is_admin());
CREATE POLICY "Public can view pricing" ON public.service_pricing FOR SELECT USING (true);
CREATE POLICY "Public can view addons" ON public.service_addons FOR SELECT USING (is_active = true OR public.is_admin());

-- Pets: Customers can read and manage their own pets; Groomers can view assigned pets; Admins have full access
CREATE POLICY "Customers view own pets" ON public.pets FOR SELECT USING (
  customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY "Customers manage own pets" ON public.pets FOR ALL USING (
  customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid()) OR public.is_admin()
);

-- Appointments: Customers view own bookings; Groomers view assigned; Admins manage all
CREATE POLICY "Customers view own appointments" ON public.appointments FOR SELECT USING (
  customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY "Groomers view assigned appointments" ON public.appointments FOR SELECT USING (
  groomer_id IN (SELECT id FROM public.groomers WHERE user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY "Admins manage all appointments" ON public.appointments FOR ALL USING (public.is_admin());

-- Business Settings: Publicly readable; Admin editable
CREATE POLICY "Anyone can view business settings" ON public.business_settings FOR SELECT USING (true);
CREATE POLICY "Admins manage settings" ON public.business_settings FOR ALL USING (public.is_admin());


-- === supabase/migrations/20261124000001_seed_demo_data.sql ===
-- -------------------------------------------------------------
-- SEED DATA: DOG GROOMING SERVICES, PRICING, STAFF & DEMO DATA
-- -------------------------------------------------------------

-- 1. BUSINESS SETTINGS
INSERT INTO public.business_settings (
    id, business_name, tagline, address, phone, email, opening_time, closing_time, booking_interval_mins, cancellation_hours_window, require_deposit, deposit_percentage, razorpay_enabled, upi_enabled, cash_enabled, is_demo_mode
) VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'Pawsome Grooming Studio',
    'Because Every Dog Deserves a Little Extra Care',
    '124 Green Glen Park, Bangalore 560103',
    '+91 98765 43210',
    'contact@pawsomecare.com',
    '09:00:00',
    '19:00:00',
    30,
    24,
    false,
    20,
    false,
    true,
    true,
    true
) ON CONFLICT DO NOTHING;

-- 2. SERVICES
INSERT INTO public.services (id, name, slug, description, short_description, image_url, base_duration_mins, requires_assessment, is_active, is_demo) VALUES
('b0000000-0000-0000-0000-000000000001', 'Basic Bath & Dry', 'basic-bath-dry', 'A refreshing bath with hypoallergenic organic shampoo, blow-dry, ear cleaning, and light brush out. Ideal for in-between grooming freshness.', 'Organic bath, gentle warm blow-dry, and ear cleaning.', 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&q=80&w=800', 45, false, true, true),
('b0000000-0000-0000-0000-000000000002', 'Full Grooming', 'full-grooming', 'The complete spa treatment! Includes relaxing bath, haircut tailored to breed, nail clipping, sanitary trim, paw pad shave, ear cleaning, and scented spritz.', 'Full haircut, styled finish, bath, nails and hygiene trim.', 'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?auto=format&fit=crop&q=80&w=800', 90, false, true, true),
('b0000000-0000-0000-0000-000000000003', 'Nail & Paw Care', 'nail-paw-care', 'Dedicated attention to tired paws. Includes gentle nail trimming, smooth filing, paw pad hair trimming, and a soothing organic paw balm massage.', 'Nail trim, filing, paw hair cleanup, and healing balm.', 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&q=80&w=800', 30, false, true, true),
('b0000000-0000-0000-0000-000000000004', 'De-shedding Treatment', 'de-shedding', 'Formulated to reduce shedding by up to 90%. Includes deep undercoat rake, specialized deshedding shampoo, high-velocity blow-out, and coat condition treatment.', 'Deep undercoat removal, anti-shed bath, and brush-out.', 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&q=80&w=800', 75, false, true, true),
('b0000000-0000-0000-0000-000000000005', 'Hygiene & Touch-up', 'hygiene-touch-up', 'Quick hygienic maintenance. Includes eye area trimming, sanitary area tidy-up, teeth spray, and gentle ear flush.', 'Sanitary trim, eye cleaning, teeth spray, and touch-up.', 'https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?auto=format&fit=crop&q=80&w=800', 40, false, true, true)
ON CONFLICT (slug) DO NOTHING;

-- 3. SERVICE PRICING (Tiered by pet size)
INSERT INTO public.service_pricing (service_id, pet_size, base_price, estimated_duration_mins) VALUES
-- Basic Bath & Dry
('b0000000-0000-0000-0000-000000000001', 'SMALL', 799.00, 45),
('b0000000-0000-0000-0000-000000000001', 'MEDIUM', 1099.00, 60),
('b0000000-0000-0000-0000-000000000001', 'LARGE', 1499.00, 75),
-- Full Grooming
('b0000000-0000-0000-0000-000000000002', 'SMALL', 1499.00, 75),
('b0000000-0000-0000-0000-000000000002', 'MEDIUM', 1999.00, 90),
('b0000000-0000-0000-0000-000000000002', 'LARGE', 2599.00, 120),
-- Nail & Paw Care
('b0000000-0000-0000-0000-000000000003', 'SMALL', 399.00, 25),
('b0000000-0000-0000-0000-000000000003', 'MEDIUM', 499.00, 30),
('b0000000-0000-0000-0000-000000000003', 'LARGE', 649.00, 35),
-- De-shedding
('b0000000-0000-0000-0000-000000000004', 'SMALL', 1299.00, 60),
('b0000000-0000-0000-0000-000000000004', 'MEDIUM', 1799.00, 75),
('b0000000-0000-0000-0000-000000000004', 'LARGE', 2399.00, 105),
-- Hygiene & Touch-up
('b0000000-0000-0000-0000-000000000005', 'SMALL', 599.00, 30),
('b0000000-0000-0000-0000-000000000005', 'MEDIUM', 799.00, 40),
('b0000000-0000-0000-0000-000000000005', 'LARGE', 999.00, 50)
ON CONFLICT (service_id, pet_size) DO NOTHING;

-- 4. SERVICE ADDONS
INSERT INTO public.service_addons (id, service_id, name, description, price, duration_mins, is_active) VALUES
('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'Blueberry Facial Scrub', 'Gentle tear-stain cleansing, soothing facial massage, and natural brightening.', 299.00, 15, true),
('c0000000-0000-0000-0000-000000000002', NULL, 'Teeth Brushing & Mint Freshener', 'Enzyme tartar defense gel, gum massage, and fresh breath spray.', 249.00, 10, true),
('c0000000-0000-0000-0000-000000000003', NULL, 'Organic Flea & Tick Dip', 'Botanical neem and tea tree bath rinse that repels pests safely.', 449.00, 20, true),
('c0000000-0000-0000-0000-000000000004', NULL, 'Deep Conditioning Hot Oil Wrap', 'Restores dry, brittle coats with argan oil and silk proteins.', 399.00, 20, true)
ON CONFLICT DO NOTHING;

-- 5. GROOMERS
INSERT INTO public.groomers (id, name, email, phone, bio, experience_years, specialties, is_active, is_demo) VALUES
('d0000000-0000-0000-0000-000000000001', 'Arjun Sharma', 'arjun@pawsomecare.com', '+91 98111 22233', 'Senior Stylist with 6+ years experience specializing in breed-standard cuts and anxious dogs.', 6, ARRAY['Breed Styling', 'Puppy Intro', 'Gentle Handling'], true, true),
('d0000000-0000-0000-0000-000000000002', 'Priya Menon', 'priya@pawsomecare.com', '+91 98222 33344', 'Passionate canine aesthetician certified in coat restoration, de-shedding, and creative trims.', 4, ARRAY['De-shedding', 'Skin & Coat Therapy', 'Nail & Paw Care'], true, true)
ON CONFLICT (email) DO NOTHING;


-- === supabase/migrations/20261226000000_petcare_companion_schema.sql ===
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



-- === supabase/migrations/20261226000001_petcare_seed.sql ===
-- -------------------------------------------------------------
-- PETCARE COMPANION - SEEDED DEMO DATA (INDIAN CONTEXT / INR)
-- Clearly tagged with is_demo = true
-- -------------------------------------------------------------

INSERT INTO public.providers (
    id, name, category, description, city, address, phone, email, rating, review_count, starting_price_inr, image_url, availability_hours, verification_status, is_verified, is_demo
) VALUES
('e0000000-0000-0000-0000-000000000001', 'Pawsome Grooming Studio', 'GROOMING', 'Certified fear-free canine spa offering organic baths, breed-specific trims, and de-shedding therapy.', 'Bangalore', '124 Green Glen Park, Bellandur, Bangalore 560103', '+91 98765 43210', 'contact@pawsomecare.com', 4.9, 142, 799.00, 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&q=80&w=800', '9:00 AM - 7:00 PM', 'DEMO_SEEDED', false, true),
('e0000000-0000-0000-0000-000000000002', 'Indiranagar Pet Wellness & Vet Clinic', 'VETERINARY_CLINIC', 'Full-service veterinary hospital with diagnostics, vaccinations, dental care, and 24/7 emergency triage.', 'Bangalore', '45 100 Feet Road, Indiranagar, Bangalore 560038', '+91 98450 11223', 'care@indiranagarvet.demo', 4.8, 210, 600.00, 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&q=80&w=800', '8:00 AM - 10:00 PM', 'DEMO_SEEDED', false, true),
('e0000000-0000-0000-0000-000000000003', 'Koramangala Compassionate Vet Care', 'VETERINARY_CLINIC', 'Preventive health checkups, puppy immunization schedules, blood work, and nutrition consultations.', 'Bangalore', '18 80 Feet Road, Koramangala 4th Block, Bangalore 560034', '+91 98801 44556', 'hello@koramangalavet.demo', 4.7, 96, 500.00, 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&q=80&w=800', '9:00 AM - 8:30 PM', 'DEMO_SEEDED', false, true),
('e0000000-0000-0000-0000-000000000004', 'Happy Tails Homestay & Boarding', 'PET_BOARDING', 'Cage-free home boarding with 24/7 supervision, daily photo updates, and spacious shaded play lawns.', 'Bangalore', '72 Sarjapur Main Road, Bangalore 560035', '+91 99002 33445', 'stay@happytails.demo', 4.9, 88, 1200.00, 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=800', 'Open 24 Hours', 'DEMO_SEEDED', false, true),
('e0000000-0000-0000-0000-000000000005', 'Bandra Bark & Bath Salon', 'GROOMING', 'Boutique pet grooming and coat conditioning studio for dogs and cats in Mumbai.', 'Mumbai', '14 Chapel Road, Bandra West, Mumbai 400050', '+91 98201 77889', 'salon@bandrabark.demo', 4.8, 115, 899.00, 'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?auto=format&fit=crop&q=80&w=800', '10:00 AM - 8:00 PM', 'DEMO_SEEDED', false, true),
('e0000000-0000-0000-0000-000000000006', 'StridePaws Certified Dog Walkers', 'PET_WALKING', 'GPS-tracked solo and small-group morning/evening walks by background-verified handlers.', 'Bangalore', 'HSR Layout Sector 2, Bangalore 560102', '+91 97412 55667', 'walks@stridepaws.demo', 4.7, 64, 350.00, 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&q=80&w=800', '6:00 AM - 8:00 PM', 'DEMO_SEEDED', false, true),
('e0000000-0000-0000-0000-000000000007', 'K9 Positive Obedience Academy', 'PET_TRAINING', 'Reward-based puppy socialization, leash manners, and separation anxiety coaching.', 'Delhi NCR', 'DLF Phase 4, Gurugram 122009', '+91 98105 99001', 'train@k9positive.demo', 4.9, 73, 1500.00, 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&q=80&w=800', '7:00 AM - 7:00 PM', 'DEMO_SEEDED', false, true),
('e0000000-0000-0000-0000-000000000008', 'CozyPaws Resort & Daycare', 'PET_BOARDING', 'Air-conditioned suites, supervised socialization pools, and vet-on-call pet daycare.', 'Pune', 'Koregaon Park Lane 6, Pune 411001', '+91 98230 66778', 'care@cozypaws.demo', 4.6, 52, 950.00, 'https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?auto=format&fit=crop&q=80&w=800', '7:30 AM - 9:00 PM', 'DEMO_SEEDED', false, true)
ON CONFLICT DO NOTHING;



-- === supabase/migrations/20261226000002_storage_and_auth_triggers.sql ===
-- -------------------------------------------------------------
-- PETCARE COMPANION - AUTH TRIGGERS, STORAGE BUCKETS & STRICT RLS
-- -------------------------------------------------------------

-- 1. Automatic Profile & Customer creation on Supabase Auth Sign Up
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS city TEXT;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  assigned_role TEXT;
  user_name TEXT;
BEGIN
  assigned_role := COALESCE(NEW.raw_user_meta_data->>'role', 'pet_parent');
  IF assigned_role NOT IN ('pet_parent', 'veterinarian', 'provider', 'admin', 'customer', 'groomer') THEN
    assigned_role := 'pet_parent';
  END IF;

  user_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));

  INSERT INTO public.profiles (id, email, full_name, phone, role, city)
  VALUES (
    NEW.id,
    NEW.email,
    user_name,
    NEW.raw_user_meta_data->>'phone',
    assigned_role,
    COALESCE(NEW.raw_user_meta_data->>'city', 'Bangalore')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    role = EXCLUDED.role,
    city = EXCLUDED.city;

  IF assigned_role IN ('pet_parent', 'customer') THEN
    INSERT INTO public.customers (user_id, full_name, email, phone, is_demo)
    VALUES (
      NEW.id,
      user_name,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'phone', ''),
      false
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Tighten Pets RLS for direct owner_id & authorised caregivers
DROP POLICY IF EXISTS "Customers view own pets" ON public.pets;
DROP POLICY IF EXISTS "Customers manage own pets" ON public.pets;

CREATE POLICY "Owners and caregivers view pets" ON public.pets FOR SELECT USING (
  owner_id = auth.uid()
  OR customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid())
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.pet_caregivers pc
    WHERE pc.pet_id = pets.id
      AND pc.caregiver_user_id = auth.uid()
      AND pc.is_active = true
  )
);

CREATE POLICY "Owners manage own pets" ON public.pets FOR ALL USING (
  owner_id = auth.uid()
  OR customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid())
  OR public.is_admin()
);

-- 3. Supabase Storage Buckets (pet-photos & private pet-documents)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('pet-photos', 'pet-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('pet-documents', 'pet-documents', false, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Storage RLS for pet-photos (folder prefix = auth.uid())
CREATE POLICY "Public read pet photos" ON storage.objects FOR SELECT
  USING (bucket_id = 'pet-photos');

CREATE POLICY "Owners upload own pet photos" ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'pet-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Owners delete own pet photos" ON storage.objects FOR DELETE
  USING (
    bucket_id = 'pet-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage RLS for private pet-documents (folder prefix = auth.uid())
CREATE POLICY "Owners read own pet documents" ON storage.objects FOR SELECT
  USING (
    bucket_id = 'pet-documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

CREATE POLICY "Owners upload own pet documents" ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'pet-documents'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Owners delete own pet documents" ON storage.objects FOR DELETE
  USING (
    bucket_id = 'pet-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );


