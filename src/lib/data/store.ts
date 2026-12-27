import {
  Appointment,
  AppointmentStatus,
  BusinessSettings,
  Customer,
  Groomer,
  GroomingSession,
  Pet,
  Profile,
  Service,
  Payment,
  UserRole,
  HealthRecord,
  Reminder,
  ReminderStatus,
  ServiceProvider,
  PetCaregiver,
  TimelineEvent,
  AIConversationMessage,
} from "../types";
import {
  initialAppointments,
  initialBusinessSettings,
  initialCustomers,
  initialGroomers,
  initialPets,
  initialProfiles,
  initialServices,
  initialSessions,
  initialHealthRecords,
  initialReminders,
  initialProviders,
  initialCaregivers,
} from "./mock-data";

export interface DemoCredential {
  role: UserRole;
  label: string;
  userId: string;
  email: string;
  password: string;
  name: string;
  redirectPath: string;
}

export const DEMO_CREDENTIALS: DemoCredential[] = [
  {
    role: "pet_parent",
    label: "Pet Parent",
    userId: "u-customer-1",
    email: "rohit@example.com",
    password: "PetCare@123",
    name: "Rohit Verma",
    redirectPath: "/account",
  },
  {
    role: "veterinarian",
    label: "Veterinarian",
    userId: "u-vet-1",
    email: "dr.meera@indiranagarvet.demo",
    password: "VetCare@123",
    name: "Dr. Meera Nair (BVSc)",
    redirectPath: "/vet",
  },
  {
    role: "provider",
    label: "Service Provider",
    userId: "u-groomer-1",
    email: "arjun@pawsomecare.com",
    password: "Provider@123",
    name: "Arjun Sharma (Pawsome Studio)",
    redirectPath: "/provider",
  },
  {
    role: "admin",
    label: "Platform Admin",
    userId: "u-admin-1",
    email: "admin@petcarecompanion.in",
    password: "Admin@123",
    name: "Platform Administrator",
    redirectPath: "/admin",
  },
];

// In-memory persistent state for zero-config demonstration and immediate test runs
class DataStore {
  private services: Service[] = [...initialServices];
  private groomers: Groomer[] = [...initialGroomers];
  private profiles: Profile[] = [...initialProfiles];
  private passwords: Map<string, string> = new Map(
    DEMO_CREDENTIALS.map((c) => [c.email.toLowerCase(), c.password])
  );
  private customers: Customer[] = [...initialCustomers];
  private pets: Pet[] = [...initialPets];
  private healthRecords: HealthRecord[] = [...initialHealthRecords];
  private reminders: Reminder[] = [...initialReminders];
  private providers: ServiceProvider[] = [...initialProviders];
  private caregivers: PetCaregiver[] = [...initialCaregivers];
  private appointments: Appointment[] = [...initialAppointments];
  private sessions: GroomingSession[] = [...initialSessions];
  private payments: Payment[] = [];
  private aiMessages: AIConversationMessage[] = [];
  private settings: BusinessSettings = { ...initialBusinessSettings };

  private currentRole: UserRole = "pet_parent";
  private currentUserId: string = "u-customer-1";
  private lastLoadedMtime = 0;

  constructor() {
    this.syncFromDisk();
  }

  private getStoragePath(): string | null {
    if (typeof window !== "undefined") return null;
    try {
      // eslint-disable-next-line no-eval
      const req = eval("require") as NodeRequire;
      const fs = req("node:fs") as typeof import("node:fs");
      const path = req("node:path") as typeof import("node:path");
      const localDir = path.join(process.cwd(), ".data");
      try {
        if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
        return path.join(localDir, "petcare-db.json");
      } catch {
        const tmpDir = "/tmp/petcare-data";
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
        return path.join(tmpDir, "petcare-db.json");
      }
    } catch {
      return null;
    }
  }

  private syncFromDisk(): void {
    const filePath = this.getStoragePath();
    if (!filePath) return;
    try {
      // eslint-disable-next-line no-eval
      const fs = eval("require")("node:fs") as typeof import("node:fs");
      if (!fs.existsSync(filePath)) return;
      const stat = fs.statSync(filePath);
      if (stat.mtimeMs <= this.lastLoadedMtime) return;
      const raw = fs.readFileSync(filePath, "utf-8");
      const data = JSON.parse(raw);
      if (Array.isArray(data.pets)) this.pets = data.pets;
      if (Array.isArray(data.healthRecords)) this.healthRecords = data.healthRecords;
      if (Array.isArray(data.reminders)) this.reminders = data.reminders;
      if (Array.isArray(data.appointments)) this.appointments = data.appointments;
      if (Array.isArray(data.customers)) this.customers = data.customers;
      if (Array.isArray(data.profiles)) this.profiles = data.profiles;
      if (Array.isArray(data.caregivers)) this.caregivers = data.caregivers;
      if (Array.isArray(data.providers)) this.providers = data.providers;
      if (Array.isArray(data.services)) this.services = data.services;
      if (Array.isArray(data.groomers)) this.groomers = data.groomers;
      if (Array.isArray(data.sessions)) this.sessions = data.sessions;
      if (Array.isArray(data.payments)) this.payments = data.payments;
      if (Array.isArray(data.passwords)) {
        this.passwords = new Map(data.passwords);
      }
      if (data.settings) this.settings = data.settings;
      this.lastLoadedMtime = stat.mtimeMs;
    } catch {
      // Ignore corrupt/unavailable local cache
    }
  }

  private persistToDisk(): void {
    const filePath = this.getStoragePath();
    if (!filePath) return;
    try {
      // eslint-disable-next-line no-eval
      const fs = eval("require")("node:fs") as typeof import("node:fs");
      const payload = JSON.stringify(
        {
          pets: this.pets,
          healthRecords: this.healthRecords,
          reminders: this.reminders,
          appointments: this.appointments,
          customers: this.customers,
          profiles: this.profiles,
          caregivers: this.caregivers,
          providers: this.providers,
          services: this.services,
          groomers: this.groomers,
          sessions: this.sessions,
          payments: this.payments,
          passwords: Array.from(this.passwords.entries()),
          settings: this.settings,
        },
        null,
        2
      );
      fs.writeFileSync(filePath, payload, "utf-8");
      this.lastLoadedMtime = fs.statSync(filePath).mtimeMs;
    } catch {
      // Ignore write failures on read-only environments
    }
  }

  public setSession(role: UserRole, userId?: string) {
    this.currentRole = role;
    if (userId) {
      this.currentUserId = userId;
    } else {
      if (role === "admin") this.currentUserId = "u-admin-1";
      else if (role === "veterinarian") this.currentUserId = "u-vet-1";
      else if (role === "provider" || role === "groomer")
        this.currentUserId = "u-groomer-1";
      else this.currentUserId = "u-customer-1";
    }
  }

  public getSession() {
    const profile =
      this.profiles.find((p) => p.id === this.currentUserId) ||
      this.profiles[0];
    return {
      userId: this.currentUserId,
      role: this.currentRole,
      profile,
    };
  }

  public getProfiles(): Profile[] {
    return this.profiles;
  }

  public authenticateWithCredentials(
    email: string,
    password: string
  ): { profile: Profile; redirectPath: string } {
    const normalized = email.trim().toLowerCase();
    const expectedPassword = this.passwords.get(normalized);
    const profile = this.profiles.find(
      (p) => p.email.toLowerCase() === normalized
    );

    if (!profile || !expectedPassword || expectedPassword !== password) {
      throw new Error(
        "Invalid email or password. Use one of the demo credentials below or create a new account."
      );
    }

    this.setSession(profile.role, profile.id);
    const redirectPath =
      profile.role === "admin"
        ? "/admin"
        : profile.role === "veterinarian"
        ? "/vet"
        : profile.role === "provider" || profile.role === "groomer"
        ? "/provider"
        : "/account";

    return { profile, redirectPath };
  }

  public registerAccount(input: {
    fullName: string;
    email: string;
    phone: string;
    city?: string;
    password: string;
    role: UserRole;
  }): { profile: Profile; redirectPath: string } {
    const normalized = input.email.trim().toLowerCase();
    if (this.profiles.some((p) => p.email.toLowerCase() === normalized)) {
      throw new Error("An account with this email already exists.");
    }

    const userId = `u-${Date.now()}`;
    const newProfile: Profile = {
      id: userId,
      email: normalized,
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      role: input.role,
      city: input.city?.trim() || "Bangalore",
      created_at: new Date().toISOString(),
    };

    this.profiles.push(newProfile);
    this.passwords.set(normalized, input.password);

    if (input.role === "pet_parent" || input.role === "customer") {
      this.customers.push({
        id: `c-${Date.now()}`,
        user_id: userId,
        full_name: newProfile.full_name,
        email: newProfile.email,
        phone: newProfile.phone || "",
        is_demo: true,
        created_at: newProfile.created_at,
      });
    }

    this.setSession(input.role, userId);

    const redirectPath =
      input.role === "admin"
        ? "/admin"
        : input.role === "veterinarian"
        ? "/vet"
        : input.role === "provider" || input.role === "groomer"
        ? "/provider"
        : "/account/pets/new";

    return { profile: newProfile, redirectPath };
  }

  public getServices(activeOnly = true): Service[] {
    return activeOnly ? this.services.filter((s) => s.is_active) : this.services;
  }

  public getServiceBySlug(slug: string): Service | undefined {
    return this.services.find((s) => s.slug === slug);
  }

  public saveService(service: Service): Service {
    const idx = this.services.findIndex((s) => s.id === service.id);
    if (idx >= 0) {
      this.services[idx] = service;
    } else {
      this.services.push(service);
    }
    return service;
  }

  public getGroomers(activeOnly = true): Groomer[] {
    return activeOnly ? this.groomers.filter((g) => g.is_active) : this.groomers;
  }

  public saveGroomer(groomer: Groomer): Groomer {
    const idx = this.groomers.findIndex((g) => g.id === groomer.id);
    if (idx >= 0) {
      this.groomers[idx] = groomer;
    } else {
      this.groomers.push(groomer);
    }
    return groomer;
  }

  public getCustomers(): Customer[] {
    return this.customers;
  }

  public getCustomerByUserId(userId: string): Customer | undefined {
    return this.customers.find((c) => c.user_id === userId);
  }

  public getPetsByCustomerId(customerId: string): Pet[] {
    this.syncFromDisk();
    return this.pets.filter((p) => p.customer_id === customerId);
  }

  public getAllPets(): Pet[] {
    this.syncFromDisk();
    return this.pets;
  }

  public getPetById(id: string): Pet | undefined {
    this.syncFromDisk();
    return this.pets.find((p) => p.id === id);
  }

  public savePet(pet: Pet): Pet {
    this.syncFromDisk();
    const idx = this.pets.findIndex((p) => p.id === pet.id);
    if (idx >= 0) {
      this.pets[idx] = pet;
    } else {
      this.pets.push(pet);
    }
    this.persistToDisk();
    return pet;
  }

  public deletePet(id: string): void {
    this.syncFromDisk();
    this.pets = this.pets.filter((p) => p.id !== id);
    this.persistToDisk();
  }

  // --- HEALTH RECORDS ---
  public getHealthRecords(filter?: {
    petId?: string;
    category?: string;
  }): HealthRecord[] {
    this.syncFromDisk();
    return this.healthRecords
      .filter((hr) => {
        if (filter?.petId && filter.petId !== "ALL" && hr.pet_id !== filter.petId)
          return false;
        if (
          filter?.category &&
          filter.category !== "ALL" &&
          hr.category !== filter.category
        )
          return false;
        return true;
      })
      .sort((a, b) => b.record_date.localeCompare(a.record_date));
  }

  public saveHealthRecord(record: HealthRecord): HealthRecord {
    this.syncFromDisk();
    const idx = this.healthRecords.findIndex((r) => r.id === record.id);
    if (idx >= 0) {
      this.healthRecords[idx] = record;
    } else {
      this.healthRecords.unshift(record);
    }
    this.persistToDisk();
    return record;
  }

  public deleteHealthRecord(id: string): void {
    this.syncFromDisk();
    this.healthRecords = this.healthRecords.filter((r) => r.id !== id);
    this.persistToDisk();
  }

  // --- SMART REMINDERS ---
  public getReminders(filter?: {
    petId?: string;
    status?: string;
  }): Reminder[] {
    const today = new Date().toISOString().split("T")[0];
    return this.reminders
      .map((rem) => {
        // Dynamically compute status for non-completed/non-snoozed reminders
        if (rem.status !== "COMPLETED" && rem.status !== "SNOOZED") {
          if (rem.due_date < today) rem.status = "OVERDUE";
          else if (rem.due_date === today) rem.status = "DUE_TODAY";
          else rem.status = "UPCOMING";
        }
        return rem;
      })
      .filter((rem) => {
        if (filter?.petId && filter.petId !== "ALL" && rem.pet_id !== filter.petId)
          return false;
        if (filter?.status && filter.status !== "ALL" && rem.status !== filter.status)
          return false;
        return true;
      })
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }

  public saveReminder(reminder: Reminder): Reminder {
    this.syncFromDisk();
    const idx = this.reminders.findIndex((r) => r.id === reminder.id);
    if (idx >= 0) {
      this.reminders[idx] = reminder;
    } else {
      this.reminders.unshift(reminder);
    }
    this.persistToDisk();
    return reminder;
  }

  public updateReminderStatus(
    id: string,
    status: ReminderStatus,
    snoozeDays?: number
  ): Reminder | undefined {
    this.syncFromDisk();
    const rem = this.reminders.find((r) => r.id === id);
    if (!rem) return undefined;
    rem.status = status;
    if (status === "COMPLETED") {
      rem.completed_at = new Date().toISOString();
    } else if (status === "SNOOZED" && snoozeDays) {
      const nextDate = new Date(Date.now() + snoozeDays * 86400000)
        .toISOString()
        .split("T")[0];
      rem.due_date = nextDate;
      rem.snoozed_until = nextDate;
      rem.status = "UPCOMING";
    }
    this.persistToDisk();
    return rem;
  }

  public deleteReminder(id: string): void {
    this.syncFromDisk();
    this.reminders = this.reminders.filter((r) => r.id !== id);
    this.persistToDisk();
  }

  // --- CAREGIVERS ---
  public getCaregivers(petId?: string): PetCaregiver[] {
    if (petId && petId !== "ALL") {
      return this.caregivers.filter((c) => c.pet_id === petId);
    }
    return this.caregivers;
  }

  public saveCaregiver(cg: PetCaregiver): PetCaregiver {
    const idx = this.caregivers.findIndex((c) => c.id === cg.id);
    if (idx >= 0) this.caregivers[idx] = cg;
    else this.caregivers.push(cg);
    return cg;
  }

  public removeCaregiver(id: string): void {
    this.caregivers = this.caregivers.filter((c) => c.id !== id);
  }

  // --- MARKETPLACE PROVIDERS ---
  public getProviders(filter?: {
    category?: string;
    city?: string;
    search?: string;
  }): ServiceProvider[] {
    return this.providers.filter((p) => {
      if (!p.is_active) return false;
      if (
        filter?.category &&
        filter.category !== "ALL" &&
        p.category !== filter.category
      )
        return false;
      if (filter?.city && filter.city !== "ALL" && p.city !== filter.city)
        return false;
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        const match =
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.services.some((s) => s.name.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }

  public getProviderById(id: string): ServiceProvider | undefined {
    return this.providers.find((p) => p.id === id);
  }

  public saveProvider(provider: ServiceProvider): ServiceProvider {
    const idx = this.providers.findIndex((p) => p.id === provider.id);
    if (idx >= 0) this.providers[idx] = provider;
    else this.providers.push(provider);
    return provider;
  }

  // --- UNIFIED PET HEALTH TIMELINE ---
  public getTimelineEvents(petId?: string): TimelineEvent[] {
    const events: TimelineEvent[] = [];
    const petNameMap = new Map(this.pets.map((p) => [p.id, p.name]));

    // 1. Health Records
    this.getHealthRecords({ petId }).forEach((hr) => {
      events.push({
        id: `tl-hr-${hr.id}`,
        pet_id: hr.pet_id,
        pet_name: petNameMap.get(hr.pet_id) || "Pet",
        source: "HEALTH_RECORD",
        category: hr.category,
        title: hr.title,
        description:
          hr.notes ||
          (hr.vet_or_clinic_name ? `Recorded at ${hr.vet_or_clinic_name}` : "Health record logged"),
        date: hr.record_date,
        status: "COMPLETED",
        meta: {
          ...(hr.vet_or_clinic_name ? { Clinic: hr.vet_or_clinic_name } : {}),
          ...(hr.dosage ? { Dosage: hr.dosage } : {}),
          ...(hr.attachment_name ? { Attachment: hr.attachment_name } : {}),
        },
        is_demo: hr.is_demo,
      });
    });

    // 2. Reminders
    this.getReminders({ petId }).forEach((rem) => {
      events.push({
        id: `tl-rem-${rem.id}`,
        pet_id: rem.pet_id,
        pet_name: petNameMap.get(rem.pet_id) || "Pet",
        source: "REMINDER",
        category: rem.category,
        title: rem.title,
        description: rem.description || "Scheduled care reminder",
        date: rem.due_date,
        time: rem.due_time,
        status:
          rem.status === "SNOOZED"
            ? "UPCOMING"
            : (rem.status as TimelineEvent["status"]),
        meta: {
          Repeat: rem.repeat_interval,
        },
        is_demo: rem.is_demo,
      });
    });

    // 3. Appointments & Grooming Sessions
    this.getAppointments()
      .filter((apt) => !petId || petId === "ALL" || apt.pet_id === petId)
      .forEach((apt) => {
        const sess = this.getSessionByAppointmentId(apt.id);
        events.push({
          id: `tl-apt-${apt.id}`,
          pet_id: apt.pet_id,
          pet_name: apt.pet?.name || petNameMap.get(apt.pet_id) || "Pet",
          source: sess && apt.status === "COMPLETED" ? "GROOMING_SESSION" : "APPOINTMENT",
          category: "APPOINTMENT",
          title: apt.service_name_override || apt.service?.name || "Care Appointment",
          description:
            sess?.coat_condition_notes ||
            apt.special_instructions ||
            `Provider: ${apt.provider_name_override || apt.groomer?.name || "Studio Team"}`,
          date: apt.scheduled_date,
          time: apt.start_time,
          status:
            apt.status === "COMPLETED"
              ? "COMPLETED"
              : apt.status === "CANCELLED"
              ? "CANCELLED"
              : apt.status === "CONFIRMED"
              ? "CONFIRMED"
              : "PENDING",
          meta: {
            Reference: apt.reference_code,
            Provider: apt.provider_name_override || apt.groomer?.name || "Assigned",
          },
          is_demo: apt.is_demo,
        });
      });

    return events.sort((a, b) => b.date.localeCompare(a.date));
  }

  // --- APPOINTMENTS & GROOMING ---
  public getAppointments(filter?: {
    customerId?: string;
    groomerId?: string;
    status?: AppointmentStatus;
    date?: string;
  }): Appointment[] {
    return this.appointments
      .filter((apt) => {
        if (filter?.customerId && apt.customer_id !== filter.customerId)
          return false;
        if (filter?.groomerId && apt.groomer_id !== filter.groomerId)
          return false;
        if (filter?.status && apt.status !== filter.status) return false;
        if (filter?.date && apt.scheduled_date !== filter.date) return false;
        return true;
      })
      .map((apt) => this.hydrateAppointment(apt))
      .sort((a, b) =>
        (b.scheduled_date + b.start_time).localeCompare(
          a.scheduled_date + a.start_time
        )
      );
  }

  public getAppointmentById(id: string): Appointment | undefined {
    const apt = this.appointments.find((a) => a.id === id);
    return apt ? this.hydrateAppointment(apt) : undefined;
  }

  public getAppointmentByRef(ref: string): Appointment | undefined {
    const apt = this.appointments.find((a) => a.reference_code === ref);
    return apt ? this.hydrateAppointment(apt) : undefined;
  }

  public createAppointment(
    data: Omit<Appointment, "id" | "created_at">
  ): Appointment {
    const isConflict = this.appointments.some((existing) => {
      if (existing.status === "CANCELLED") return false;
      if (existing.scheduled_date !== data.scheduled_date) return false;
      if (data.provider_id && existing.provider_id === data.provider_id) {
        if (data.groomer_id && existing.groomer_id !== data.groomer_id) {
          return false;
        }
        return (
          data.start_time < existing.end_time && data.end_time > existing.start_time
        );
      }
      if (data.groomer_id && existing.groomer_id === data.groomer_id) {
        return (
          data.start_time < existing.end_time && data.end_time > existing.start_time
        );
      }
      return false;
    });

    if (isConflict) {
      throw new Error(
        "Double-booking conflict: The selected provider/groomer already has an appointment during this time slot."
      );
    }

    const newApt: Appointment = {
      ...data,
      id: `apt-${Date.now()}`,
      created_at: new Date().toISOString(),
      is_demo: true,
    };
    this.appointments.unshift(newApt);

    this.sessions.push({
      id: `sess-${Date.now()}`,
      appointment_id: newApt.id,
      groomer_id: newApt.groomer_id || "d0000000-0000-0000-0000-000000000001",
      pet_id: newApt.pet_id,
      status: "SCHEDULED",
      vet_referral_flag: false,
    });

    this.persistToDisk();
    return this.hydrateAppointment(newApt);
  }

  public updateAppointmentStatus(
    id: string,
    status: AppointmentStatus,
    reason?: string
  ): Appointment {
    this.syncFromDisk();
    const apt = this.appointments.find((a) => a.id === id);
    if (!apt) throw new Error("Appointment not found");

    const allowedTransitions: Record<AppointmentStatus, AppointmentStatus[]> = {
      PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"],
      CONFIRMED: ["CHECKED_IN", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"],
      CHECKED_IN: ["IN_PROGRESS", "COMPLETED", "CANCELLED"],
      IN_PROGRESS: ["COMPLETED", "CANCELLED"],
      COMPLETED: [],
      REJECTED: [],
      CANCELLED: [],
      NO_SHOW: [],
    };

    if (apt.status !== status && !allowedTransitions[apt.status]?.includes(status)) {
      throw new Error(
        `Invalid booking transition from ${apt.status} to ${status}.`
      );
    }

    apt.status = status;
    if (reason) apt.cancellation_reason = reason;

    const sess = this.sessions.find((s) => s.appointment_id === id);
    if (sess) {
      if (status === "CHECKED_IN") sess.status = "CHECKED_IN";
      else if (status === "IN_PROGRESS") sess.status = "IN_PROGRESS";
      else if (status === "COMPLETED") sess.status = "COMPLETED";
    }

    this.persistToDisk();
    return this.hydrateAppointment(apt);
  }

  public assignGroomer(appointmentId: string, groomerId: string): Appointment {
    const apt = this.appointments.find((a) => a.id === appointmentId);
    if (!apt) throw new Error("Appointment not found");

    const conflict = this.appointments.some((other) => {
      if (other.id === appointmentId || other.status === "CANCELLED") return false;
      if (other.groomer_id !== groomerId) return false;
      if (other.scheduled_date !== apt.scheduled_date) return false;
      return apt.start_time < other.end_time && apt.end_time > other.start_time;
    });

    if (conflict) {
      throw new Error("Groomer already booked at this time.");
    }

    apt.groomer_id = groomerId;
    return this.hydrateAppointment(apt);
  }

  public getSessionByAppointmentId(
    appointmentId: string
  ): GroomingSession | undefined {
    return this.sessions.find((s) => s.appointment_id === appointmentId);
  }

  public saveSession(session: GroomingSession): GroomingSession {
    const idx = this.sessions.findIndex((s) => s.id === session.id);
    if (idx >= 0) {
      this.sessions[idx] = session;
    } else {
      this.sessions.push(session);
    }
    return session;
  }

  public getPayments(): Payment[] {
    return this.payments;
  }

  public recordPayment(payment: Omit<Payment, "id" | "created_at">): Payment {
    const newPayment: Payment = {
      ...payment,
      id: `pay-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    this.payments.unshift(newPayment);
    return newPayment;
  }

  public getAIMessages(): AIConversationMessage[] {
    return this.aiMessages;
  }

  public addAIMessage(msg: AIConversationMessage) {
    this.aiMessages.push(msg);
  }

  public getSettings(): BusinessSettings {
    return this.settings;
  }

  public updateSettings(updates: Partial<BusinessSettings>): BusinessSettings {
    this.settings = { ...this.settings, ...updates };
    return this.settings;
  }

  private hydrateAppointment(apt: Appointment): Appointment {
    return {
      ...apt,
      customer: this.customers.find((c) => c.id === apt.customer_id),
      pet: this.pets.find((p) => p.id === apt.pet_id),
      groomer: this.groomers.find((g) => g.id === apt.groomer_id),
      service: this.services.find((s) => s.id === apt.service_id),
    };
  }
}

const globalForStore = globalThis as unknown as {
  __petcareStore?: DataStore;
};

const globalStore = globalForStore.__petcareStore ?? new DataStore();
if (!globalForStore.__petcareStore) {
  globalForStore.__petcareStore = globalStore;
}

export default globalStore;
