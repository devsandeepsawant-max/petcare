"use client";

import { Bell, HeartPulse, PawPrint, Stethoscope } from "lucide-react";

export function FloatingPetCards() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      {/* Subtle Decorative Paw Prints */}
      <PawPrint className="hidden lg:block w-8 h-8 text-white/15 absolute top-14 right-24 rotate-12 hero-float-slow" />
      <PawPrint className="hidden md:block w-6 h-6 text-[#5eead4]/25 absolute bottom-28 right-12 -rotate-12 hero-float-delayed" />

      {/* Floating Card 1: Vaccination Reminder (visible on md+ and positioned cleanly on right) */}
      <div className="hidden md:flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/90 backdrop-blur-md border border-white/70 shadow-lg absolute top-16 right-8 lg:top-24 lg:right-12 hero-float-slow max-w-[250px]">
        <div className="w-9 h-9 rounded-xl bg-[#E5F5EF] text-[#116B64] flex items-center justify-center shrink-0">
          <Bell className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-[#183B38] truncate">
            Vaccination Reminder
          </div>
          <div className="text-[11px] text-slate-600 truncate">
            Bruno&apos;s next checkup
          </div>
        </div>
      </div>

      {/* Floating Card 2: Happy & Healthy (visible on mobile bottom-right & desktop middle-right) */}
      <div className="hidden sm:flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/90 backdrop-blur-md border border-white/70 shadow-lg absolute bottom-24 right-4 sm:right-8 lg:bottom-44 lg:right-16 hero-float-delayed max-w-[260px]">
        <div className="w-9 h-9 rounded-xl bg-[#16A394] text-white flex items-center justify-center shrink-0">
          <HeartPulse className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-[#183B38] truncate">
            Happy &amp; Healthy
          </div>
          <div className="text-[11px] text-slate-600 truncate">
            Your pet&apos;s care, organised
          </div>
        </div>
      </div>

      {/* Floating Card 3: Pet Care Services (desktop only to avoid crowding) */}
      <div className="hidden lg:flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#183B38]/90 backdrop-blur-md border border-white/20 shadow-lg absolute bottom-20 right-44 hero-float-slow max-w-[270px]">
        <div className="w-9 h-9 rounded-xl bg-white/15 text-[#5eead4] flex items-center justify-center shrink-0">
          <Stethoscope className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-white truncate">
            Pet Care Services
          </div>
          <div className="text-[11px] text-[#E5F5EF]/85 truncate">
            Grooming • Veterinary • Boarding
          </div>
        </div>
      </div>
    </div>
  );
}

