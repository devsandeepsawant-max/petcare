-- Fix for "Database error saving new user" on Supabase Auth Sign Up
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
