import { cookies } from "next/headers";
import { getSupabaseAuthContext } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import globalStore from "@/lib/data/store";
import { Pet, UserRole } from "@/lib/types";

export const DEMO_SESSION_COOKIE = "petcare_demo_session";

export function normalizeRole(role?: string | null): UserRole {
  const r = (role || "pet_parent").toLowerCase();
  if (r === "admin") return "admin";
  if (r === "veterinarian" || r === "vet") return "veterinarian";
  if (r === "provider" || r === "service_provider" || r === "groomer")
    return "provider";
  return "pet_parent";
}

export async function getActiveAuthContext() {
  if (isSupabaseConfigured) {
    const ctx = await getSupabaseAuthContext();
    return {
      mode: "supabase" as const,
      supabase: ctx.supabase,
      userId: ctx.user?.id || null,
      role: ctx.role ? normalizeRole(ctx.role) : null,
      email: ctx.user?.email || null,
      fullName:
        (ctx.user?.user_metadata?.full_name as string | undefined) || null,
    };
  }

  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
    if (raw) {
      const parsed = JSON.parse(raw) as {
        userId?: string;
        role?: UserRole;
        email?: string;
        fullName?: string;
      };
      if (parsed.userId && parsed.role) {
        return {
          mode: "demo" as const,
          supabase: null,
          userId: parsed.userId,
          role: normalizeRole(parsed.role),
          email: parsed.email || null,
          fullName: parsed.fullName || null,
        };
      }
    }
  } catch {
    // Fallback to default demo session if cookies() is unavailable
  }

  const defaultProfile =
    globalStore.getProfiles().find((p) => p.id === "u-customer-1") ||
    globalStore.getProfiles()[0];
  return {
    mode: "demo" as const,
    supabase: null,
    userId: defaultProfile.id,
    role: normalizeRole(defaultProfile.role),
    email: defaultProfile.email,
    fullName: defaultProfile.full_name,
  };
}

export function canUserAccessPetDemo(
  pet: Pet,
  userId: string,
  role: string,
  email?: string | null
): boolean {
  const normRole = normalizeRole(role);
  if (normRole === "admin") return true;
  if (pet.owner_id === userId) return true;
  const customer = globalStore.getCustomerByUserId(userId);
  if (customer && pet.customer_id === customer.id) return true;
  // Veterinarians can access pets with caregiver share OR pets they have appointments/consultations for
  if (normRole === "veterinarian") {
    const hasBooking = globalStore
      .getAppointments()
      .some(
        (a) =>
          a.pet_id === pet.id &&
          a.status !== "CANCELLED" &&
          a.status !== "REJECTED"
      );
    if (hasBooking) return true;
  }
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
  const normRole = normalizeRole(role);
  if (normRole === "admin") return true;
  if (pet.owner_id === userId) return true;
  const customer = globalStore.getCustomerByUserId(userId);
  return Boolean(customer && pet.customer_id === customer.id);
}

