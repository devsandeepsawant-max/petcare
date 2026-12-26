"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { HeroSlideData } from "./hero-data";

export function HeroSlide({
  slide,
  isActive,
  index,
}: {
  slide: HeroSlideData;
  isActive: boolean;
  index: number;
}) {
  return (
    <div
      aria-hidden={!isActive}
      className={`absolute inset-0 transition-opacity duration-700 ease-out ${
        isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
      }`}
    >
      {/* Background Pet Photography with subtle zoom-in */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={slide.imageUrl}
          alt={slide.imageAlt}
          loading={index === 0 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "auto"}
          className={`w-full h-full object-cover ${slide.objectPosition} hero-ken-burns ${
            isActive ? "scale-105" : "scale-100"
          }`}
        />
        {/* Readability gradient overlay: keeps pet hero bright on right while ensuring high-contrast text on left */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0d2422]/85 via-[#113633]/60 to-[#0d2422]/20"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0d2422]/65 via-transparent to-transparent lg:hidden"
          aria-hidden="true"
        />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center py-12 sm:py-16 lg:py-20">
        <div className="max-w-3xl space-y-5 sm:space-y-6">
          {/* Eyebrow Tag */}
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[#E5F5EF] text-xs font-semibold tracking-wide ${
              isActive ? "hero-fade-up" : "opacity-0"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#5eead4]" aria-hidden="true" />
            <span>{slide.tag}</span>
          </div>

          {/* Oversized Responsive Headline */}
          <h1
            className={`font-serif font-bold text-white tracking-tight leading-[1.05] text-[clamp(2.5rem,6vw,5.25rem)] drop-shadow-sm ${
              isActive ? "hero-fade-up hero-delay-1" : "opacity-0"
            }`}
          >
            {slide.headlineStart}
            <span className="text-[#5eead4]">{slide.headlineAccent}</span>
            {slide.headlineEnd}
          </h1>

          {/* Supporting Text */}
          <p
            className={`text-base sm:text-lg lg:text-xl text-[#FFF9F1]/90 leading-relaxed max-w-xl ${
              isActive ? "hero-fade-up hero-delay-2" : "opacity-0"
            }`}
          >
            {slide.description}
          </p>

          {/* CTA Buttons */}
          <div
            className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2 ${
              isActive ? "hero-fade-up hero-delay-3" : "opacity-0"
            }`}
          >
            <Link
              href={slide.primaryCta.href}
              tabIndex={isActive ? 0 : -1}
              className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-[#16A394] hover:bg-[#116B64] text-white font-semibold text-sm sm:text-base shadow-lg transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>{slide.primaryCta.label}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              href={slide.secondaryCta.href}
              tabIndex={isActive ? 0 : -1}
              className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white font-semibold text-sm sm:text-base transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>{slide.secondaryCta.label}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

