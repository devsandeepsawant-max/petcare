export type UserRole =
  | "pet_parent"
  | "veterinarian"
  | "provider"
  | "admin"
  // Backwards-compatible aliases for existing Pawsome Grooming routes
  | "customer"
  | "groomer";

export type PetSize = "SMALL" | "MEDIUM" | "LARGE";

export type PetSpecies = "DOG" | "CAT" | "BIRD" | "RABBIT" | "OTHER";

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "REJECTED"
  | "CHECKED_IN"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type PaymentMethod = "CASH" | "UPI" | "RAZORPAY";

export type PaymentStatus = "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: UserRole;
  avatar_url?: string;
  city?: string;
  created_at: string;
}

export interface Customer {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  address?: string;
  emergency_contact?: string;
  internal_notes?: string;
  is_demo?: boolean;
  created_at: string;
}

export interface Pet {
  id: string;
  customer_id: string;
  owner_id?: string;
  name: string;
  species: PetSpecies;
  breed: string;
  size_category: PetSize;
  weight_kg: number;
  gender: "MALE" | "FEMALE";
  date_of_birth?: string;
  blood_group?: string;
  microchip_id?: string;
  coat_type: string;
  allergies?: string;
  existing_conditions?: string;
  temperament: string;
  special_handling_notes?: string;
  emergency_contact?: string;
  vaccination_status: "UP_TO_DATE" | "EXPIRED" | "NOT_DECLARED";
  vaccination_doc_url?: string;
  photo_url?: string;
  is_demo?: boolean;
  created_at: string;
}

export interface PetCaregiver {
  id: string;
  pet_id: string;
  owner_id: string;
  caregiver_name: string;
  caregiver_email: string;
  caregiver_phone?: string;
  relationship: "FAMILY" | "PET_SITTER" | "VETERINARIAN" | "GROOMER";
  access_level: "VIEW_SUMMARY" | "VIEW_FULL_HEALTH" | "EMERGENCY_ONLY";
  is_active: boolean;
  created_at: string;
}

export type HealthRecordCategory =
  | "VACCINATION"
  | "MEDICATION"
  | "DEWORMING"
  | "VET_CONSULTATION"
  | "MEDICAL_REPORT"
  | "PRESCRIPTION"
  | "ALLERGY"
  | "HEALTH_CHECKUP";

export interface HealthRecord {
  id: string;
  pet_id: string;
  owner_id: string;
  category: HealthRecordCategory;
  title: string;
  record_date: string; // YYYY-MM-DD
  next_due_date?: string; // YYYY-MM-DD
  vet_or_clinic_name?: string;
  notes?: string;
  dosage?: string;
  frequency?: string;
  attachment_url?: string;
  attachment_name?: string;
  is_verified?: boolean;
  is_demo?: boolean;
  created_at: string;
}

export type ReminderCategory =
  | "VACCINATION"
  | "MEDICATION"
  | "DEWORMING"
  | "GROOMING"
  | "VET_APPOINTMENT"
  | "HEALTH_CHECKUP";

export type ReminderStatus = "UPCOMING" | "DUE_TODAY" | "OVERDUE" | "COMPLETED" | "SNOOZED";

export interface Reminder {
  id: string;
  pet_id: string;
  owner_id: string;
  category: ReminderCategory;
  title: string;
  description?: string;
  due_date: string; // YYYY-MM-DD
  due_time?: string; // HH:MM
  repeat_interval: "NONE" | "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
  status: ReminderStatus;
  completed_at?: string;
  snoozed_until?: string;
  is_demo?: boolean;
  created_at: string;
}

export type ProviderCategory =
  | "VETERINARY_CLINIC"
  | "GROOMING"
  | "PET_BOARDING"
  | "PET_WALKING"
  | "PET_TRAINING";

export interface ProviderServiceItem {
  id: string;
  provider_id: string;
  name: string;
  description: string;
  price_inr: number;
  duration_mins: number;
  is_active: boolean;
}

export interface ServiceProvider {
  id: string;
  user_id?: string;
  name: string;
  category: ProviderCategory;
  description: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  rating: number;
  review_count: number;
  starting_price_inr: number;
  image_url: string;
  is_verified: boolean;
  is_demo: boolean;
  verification_status: "PENDING" | "VERIFIED" | "DEMO_SEEDED";
  services: ProviderServiceItem[];
  availability_hours: string;
  is_active: boolean;
}

export interface ServicePrice {
  id: string;
  service_id: string;
  pet_size: PetSize;
  base_price: number;
  estimated_duration_mins: number;
}

export interface ServiceAddon {
  id: string;
  service_id?: string;
  name: string;
  description: string;
  price: number;
  duration_mins: number;
  is_active: boolean;
}

export interface Service {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  image_url: string;
  base_duration_mins: number;
  is_active: boolean;
  requires_assessment?: boolean;
  pricing: ServicePrice[];
  addons: ServiceAddon[];
  is_demo?: boolean;
}

export interface Groomer {
  id: string;
  user_id?: string;
  name: string;
  email: string;
  phone: string;
  bio: string;
  avatar_url?: string;
  experience_years: number;
  specialties: string[];
  is_active: boolean;
  is_demo?: boolean;
}

export interface GroomerAvailability {
  id: string;
  groomer_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export interface AppointmentItem {
  id: string;
  appointment_id: string;
  item_type: "SERVICE" | "ADDON";
  item_id: string;
  name: string;
  unit_price: number;
  duration_mins: number;
}

export interface Appointment {
  id: string;
  reference_code: string;
  customer_id: string;
  pet_id: string;
  groomer_id?: string;
  provider_id?: string;
  service_id: string;
  service_name_override?: string;
  provider_name_override?: string;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  pet_size: PetSize;
  base_price: number;
  addons_total: number;
  total_amount: number;
  deposit_amount: number;
  special_instructions?: string;
  cancellation_reason?: string;
  is_demo?: boolean;
  created_at: string;
  customer?: Customer;
  pet?: Pet;
  groomer?: Groomer;
  service?: Service;
  items?: AppointmentItem[];
}

export interface GroomingSession {
  id: string;
  appointment_id: string;
  groomer_id: string;
  pet_id: string;
  check_in_time?: string;
  started_at?: string;
  completed_at?: string;
  coat_condition_notes?: string;
  behavior_notes?: string;
  vet_referral_flag: boolean;
  vet_referral_reason?: string;
  pre_groom_photo_url?: string;
  post_groom_photo_url?: string;
  completed_services?: string[];
  status: "SCHEDULED" | "CHECKED_IN" | "IN_PROGRESS" | "COMPLETED";
}

export interface Payment {
  id: string;
  appointment_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  transaction_ref?: string;
  is_deposit: boolean;
  is_demo: boolean;
  created_at: string;
}

export interface BusinessSettings {
  id: string;
  business_name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  opening_time: string;
  closing_time: string;
  booking_interval_mins: number;
  cancellation_hours_window: number;
  require_deposit: boolean;
  deposit_percentage: number;
  razorpay_enabled: boolean;
  upi_enabled: boolean;
  cash_enabled: boolean;
  is_demo_mode: boolean;
}

export interface TimelineEvent {
  id: string;
  pet_id: string;
  pet_name: string;
  source: "HEALTH_RECORD" | "REMINDER" | "APPOINTMENT" | "GROOMING_SESSION";
  category: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time?: string;
  status: "COMPLETED" | "UPCOMING" | "DUE_TODAY" | "OVERDUE" | "CONFIRMED" | "PENDING" | "CANCELLED";
  meta?: Record<string, string>;
  is_demo?: boolean;
}

export interface AIConversationMessage {
  id: string;
  pet_id?: string;
  role: "user" | "assistant";
  content: string;
  is_demo_mode: boolean;
  created_at: string;
}
