import { getSupabaseAuthContext } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import globalStore from "@/lib/data/store";
import { Pet } from "@/lib/types";

export async function getActiveAuthContext() {
  if (isSupabaseConfigured) {
    const ctx = await getSupabaseAuthContext();
    return {
      mode: "supabase" as const,
      supabase: ctx.supabase,
      userId: ctx.user?.id || null,
      role: ctx.role || null,
      email: ctx.user?.email || null,
    };
  }

  const demoSession = globalStore.getSession();
  return {
    mode: "demo" as const,
    supabase: null,
    userId: demoSession.userId,
    role: demoSession.role,
    email: demoSession.profile.email,
  };
}

export function canUserAccessPetDemo(
  pet: Pet,
  userId: string,
  role: string,
  email?: string | null
): boolean {
  if (role === "admin") return true;
  if (pet.owner_id === userId) return true;
  const customer = globalStore.getCustomerByUserId(userId);
  if (customer && pet.customer_id === customer.id) return true;
  if (email) {
    const normalized = email.toLowerCase();
    return globalStore
      .getCaregivers(pet.id)
      .some(
        (cg) =>
          cg.is_active && cg.caregiver_email.toLowerCase() === normalized
      );
  }
  return false;
}

export function canUserModifyPetDemo(
  pet: Pet,
  userId: string,
  role: string
): boolean {
  if (role === "admin") return true;
  if (pet.owner_id === userId) return true;
  const customer = globalStore.getCustomerByUserId(userId);
  return Boolean(customer && pet.customer_id === customer.id);
}

