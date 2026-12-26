"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function HeroControls({
  totalSlides,
  activeIndex,
  onPrev,
  onNext,
  onSelect,
}: {
  totalSlides: number;
  activeIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (idx: number) => void;
}) {
  return (
    <div className="absolute bottom-5 sm:bottom-8 inset-x-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Slide Indicators */}
        <div
          role="tablist"
          aria-label="Hero slides"
          className="flex items-center gap-2"
        >
          {Array.from({ length: totalSlides }).map((_, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Go to slide ${idx + 1} of ${totalSlides}`}
                onClick={() => onSelect(idx)}
                className={`h-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isActive
                    ? "w-9 bg-[#5eead4]"
                    : "w-2.5 bg-white/45 hover:bg-white/75"
                }`}
              />
            );
          })}
          <span className="ml-2 text-xs font-mono font-semibold text-white/85">
            0{activeIndex + 1} / 0{totalSlides}
          </span>
        </div>

        {/* Previous / Next Navigation Arrows */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous slide"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/25 text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next slide"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/25 text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

