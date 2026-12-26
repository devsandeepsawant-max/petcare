import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  Activity,
  Bell,
  Calendar,
  FileText,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Star,
  Users,
} from "lucide-react";
import globalStore from "@/lib/data/store";
import { formatCurrency } from "@/lib/utils";

export default function HomePage() {
  const providers = globalStore.getProviders().slice(0, 4);

  const features = [
    {
      icon: Activity,
      title: "Unified Pet Health Timeline",
      desc: "Every vaccination, vet visit, medication, grooming session, and upcoming reminder in one chronological feed.",
      href: "/account/timeline",
      badge: "Signature Feature",
    },
    {
      icon: FileText,
      title: "Centralised Health Vault",
      desc: "Store rabies certificates, prescriptions, lab reports, deworming logs, and allergy details securely.",
      href: "/account/health",
    },
    {
      icon: Bell,
      title: "Smart Care Reminders",
      desc: "Never miss a booster shot, monthly tick chewable, or grooming appointment with overdue & due-today tracking.",
      href: "/account/reminders",
    },
    {
      icon: Stethoscope,
      title: "Verified Care Marketplace",
      desc: "Discover trusted veterinary clinics, fear-free groomers, boarding homestays, walkers, and trainers near you.",
      href: "/marketplace",
    },
    {
      icon: Sparkles,
      title: "AI Pet Care Assistant",
      desc: "Ask questions grounded in your pet's stored health records, prepare vet visit questions, and review vaccine history.",
      href: "/assistant",
    },
    {
      icon: Users,
      title: "Caregiver & Vet Sharing",
      desc: "Share authorised pet summaries and emergency contacts with family members, pet sitters, or your veterinarian.",
      href: "/account/pets",
    },
  ];

  return (
    <>
      <Navbar />

      <main className="flex-1">
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-slate-50 pt-12 pb-20 lg:pt-20 lg:pb-24 border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 text-teal-800 text-xs font-semibold tracking-wide border border-teal-200">
                  <HeartPulse className="w-3.5 h-3.5 text-teal-600" />
                  <span>One Platform. Every Aspect of Your Pet&apos;s Care.</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold text-slate-900 tracking-tight leading-[1.12]">
                  Your Pet&apos;s Complete{" "}
                  <span className="text-teal-600">Health & Care</span>{" "}
                  Companion.
                </h1>

                <p className="text-lg text-slate-600 leading-relaxed max-w-2xl">
                  Manage digital pet profiles, track vaccinations and medications,
                  explore a chronological Pet Health Timeline, book trusted vets and
                  groomers, and get record-aware guidance from an AI Pet Care Assistant.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                  <Link
                    href="/account/timeline"
                    className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-soft hover:shadow-hover transition-all"
                  >
                    <Activity className="w-4 h-4" />
                    <span>Explore Pet Health Timeline</span>
                  </Link>

                  <Link
                    href="/account"
                    className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-slate-200 text-slate-800 font-semibold text-sm hover:bg-slate-50 transition-colors shadow-sm"
                  >
                    <span>Open Pet Parent Hub</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href="/marketplace"
                    className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 font-semibold text-sm hover:bg-sky-100 transition-colors"
                  >
                    <span>Find Services</span>
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200">
                  <div>
                    <div className="text-xl sm:text-2xl font-bold font-serif text-teal-700">
                      Unified
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      Health Timeline
                    </div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-bold font-serif text-teal-700">
                      Smart
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      Vaccine Reminders
                    </div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-bold font-serif text-teal-700">
                      RLS-Secured
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      Private Pet Vault
                    </div>
                  </div>
                </div>
              </div>

              {/* Hero Visual Card */}
              <div className="lg:col-span-5">
                <div className="relative bg-white p-4 rounded-3xl shadow-hover border border-slate-200">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden relative">
                    <img
                      src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=900"
                      alt="Happy healthy dogs"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          Milo • Shih Tzu (6.2 kg)
                        </div>
                        <div className="text-[11px] text-teal-700 font-medium flex items-center gap-1 mt-0.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Rabies & DHPPi Up-to-Date
                        </div>
                      </div>
                      <Link
                        href="/account/timeline"
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-teal-600 text-white"
                      >
                        Timeline →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. CORE PLATFORM CAPABILITIES */}
        <section className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
                Complete Pet Care Ecosystem
              </span>
              <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900">
                Everything Your Pet Needs, Connected
              </h2>
              <p className="text-sm text-slate-600">
                Designed around real pet-parent workflows — no more scattered WhatsApp PDFs or missed booster shots.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((f) => {
                const Icon = f.icon;
                return (
                  <Link
                    key={f.title}
                    href={f.href}
                    className="p-6 rounded-2xl bg-slate-50 hover:bg-sky-50/50 border border-slate-200 hover:border-teal-300 transition-all space-y-3 group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
                        <Icon className="w-5 h-5" />
                      </div>
                      {f.badge && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-100 text-teal-800">
                          {f.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                      {f.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {f.desc}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. FEATURED MARKETPLACE PROVIDERS */}
        <section className="py-16 lg:py-20 bg-slate-50 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                  Trusted Care Network
                </span>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 mt-1">
                  Discover Vets, Groomers & Care Providers
                </h2>
              </div>
              <Link
                href="/marketplace"
                className="text-sm font-semibold text-teal-700 hover:text-teal-900 flex items-center gap-1"
              >
                <span>Browse all 8+ providers</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {providers.map((provider) => (
                <Link
                  key={provider.id}
                  href={`/marketplace/${provider.id}`}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-soft hover:shadow-hover transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/10] relative overflow-hidden">
                      <img
                        src={provider.image_url}
                        alt={provider.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/95 text-slate-800 shadow-sm">
                        {provider.is_demo ? "Demo Seeded" : "Verified"}
                      </span>
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                        {provider.category.replace("_", " ")}
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 line-clamp-1">
                        {provider.name}
                      </h3>
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{provider.city}</span>
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 font-semibold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      {provider.rating} ({provider.review_count})
                    </span>
                    <span className="font-bold text-slate-900">
                      From {formatCurrency(provider.starting_price_inr)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 4. CTA BANNER */}
        <section className="py-16 bg-teal-900 text-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <h2 className="text-3xl font-serif font-bold">
              Ready to Organise Your Pet&apos;s Entire Care Journey?
            </h2>
            <p className="text-sm text-teal-100 max-w-2xl mx-auto">
              Start by viewing Milo &amp; Bruno&apos;s live Pet Health Timeline, or add your own pet profile and vaccination records in seconds.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/account"
                className="px-6 py-3 rounded-xl bg-white text-teal-900 font-bold text-sm hover:bg-teal-50 transition-colors"
              >
                Go to Pet Parent Dashboard
              </Link>
              <Link
                href="/assistant"
                className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-semibold text-sm border border-teal-500 transition-colors"
              >
                Ask AI Pet Care Assistant
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
