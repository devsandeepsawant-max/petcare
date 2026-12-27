-- Fix RLS policies for customers, appointments, appointment_items, and payments
-- Run this in Supabase Dashboard -> SQL Editor

-- 1. Customers RLS (allow users to view, insert, and update their own customer profile)
DROP POLICY IF EXISTS "Users manage own customer record" ON public.customers;
CREATE POLICY "Users manage own customer record" ON public.customers FOR ALL USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);

-- 2. Allow REJECTED status on appointments
ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('PENDING', 'CONFIRMED', 'REJECTED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'));

-- 3. Appointments RLS (allow customers to create & cancel own bookings; providers/admins to manage)
DROP POLICY IF EXISTS "Customers insert own appointments" ON public.appointments;
CREATE POLICY "Customers insert own appointments" ON public.appointments FOR INSERT WITH CHECK (
  customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid())
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Customers cancel own appointments" ON public.appointments;
CREATE POLICY "Customers cancel own appointments" ON public.appointments FOR UPDATE USING (
  customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid())
  OR groomer_id IN (SELECT id FROM public.groomers WHERE user_id = auth.uid())
  OR public.is_admin()
  OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('provider', 'groomer', 'veterinarian', 'admin'))
);

-- 4. Appointment Items & Payments RLS
DROP POLICY IF EXISTS "Customers manage own appointment items" ON public.appointment_items;
CREATE POLICY "Customers manage own appointment items" ON public.appointment_items FOR ALL USING (
  appointment_id IN (
    SELECT id FROM public.appointments
    WHERE customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid())
  ) OR public.is_admin()
);

DROP POLICY IF EXISTS "Customers manage own payments" ON public.payments;
CREATE POLICY "Customers manage own payments" ON public.payments FOR ALL USING (
  appointment_id IN (
    SELECT id FROM public.appointments
    WHERE customer_id IN (SELECT id FROM public.customers WHERE user_id = auth.uid())
  ) OR public.is_admin()
);

