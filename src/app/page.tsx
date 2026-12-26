import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { HeroCarousel } from "@/components/hero/HeroCarousel";
import {
  Activity,
  Bell,
  FileText,
  Sparkles,
  Stethoscope,
  ArrowRight,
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

      <main id="main-content" className="flex-1">
        {/* 1. HERO SECTION */}
        <HeroCarousel />

        {/* 2. CORE PLATFORM CAPABILITIES */}
        <section id="features" className="py-16 lg:py-20 bg-white scroll-mt-20">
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
