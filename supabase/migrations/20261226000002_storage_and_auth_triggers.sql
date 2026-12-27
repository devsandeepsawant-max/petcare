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

