import Link from "next/link";
import { HeartPulse, MapPin, Phone, Mail, ShieldCheck, Heart, Sparkles } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-14 pb-10 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-slate-800">
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center text-white">
                <HeartPulse className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold font-serif text-white">
                PetCare Companion
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              One Platform. Every Aspect of Your Pet&apos;s Care. Unified health records,
              chronological medical timelines, smart reminders, and trusted care services.
            </p>
            <div className="flex items-center gap-2 text-xs text-teal-200 bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
              <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
              <span>Privacy-First Row-Level Security & Caregiver Controls</span>
            </div>
          </div>

          {/* Pet Parent Hub */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Pet Parent Hub
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/account" className="hover:text-teal-400 transition-colors">
                  Pet Parent Dashboard
                </Link>
              </li>
              <li>
                <Link href="/account/timeline" className="hover:text-teal-400 transition-colors">
                  Pet Health Timeline
                </Link>
              </li>
              <li>
                <Link href="/account/health" className="hover:text-teal-400 transition-colors">
                  Health Records & Vaccines
                </Link>
              </li>
              <li>
                <Link href="/account/reminders" className="hover:text-teal-400 transition-colors">
                  Smart Care Reminders
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="hover:text-teal-400 transition-colors flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                  AI Pet Care Assistant
                </Link>
              </li>
            </ul>
          </div>

          {/* Services & Marketplace */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Care Marketplace
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/marketplace" className="hover:text-teal-400 transition-colors">
                  Discover All Providers
                </Link>
              </li>
              <li>
                <Link href="/marketplace?category=VETERINARY_CLINIC" className="hover:text-teal-400 transition-colors">
                  Veterinary Clinics
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-teal-400 transition-colors">
                  Pawsome Grooming Packages
                </Link>
              </li>
              <li>
                <Link href="/booking" className="hover:text-teal-400 transition-colors">
                  Book Grooming Appointment
                </Link>
              </li>
              <li>
                <Link href="/provider" className="hover:text-teal-400 transition-colors">
                  Service Provider Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Support & Operations
            </h4>
            <div className="flex items-start gap-2.5 text-sm text-slate-400">
              <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span>124 Green Glen Park, Bellandur, Bangalore 560103</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-slate-400">
              <Phone className="w-4 h-4 text-teal-400 shrink-0" />
              <span>+91 98765 43210</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-slate-400">
              <Mail className="w-4 h-4 text-teal-400 shrink-0" />
              <span>care@petcarecompanion.in</span>
            </div>
          </div>
        </div>

        {/* Bottom Note */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} PetCare Companion. Built for Pet Parents & Vets across India.</p>
          <div className="flex items-center gap-4">
            <span className="text-slate-400">
              Crafted with <Heart className="w-3.5 h-3.5 text-teal-400 inline mx-0.5 fill-teal-400" /> for healthier, happier pets.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
