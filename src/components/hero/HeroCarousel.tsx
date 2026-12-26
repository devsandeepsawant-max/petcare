"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HERO_SLIDES } from "./hero-data";
import { HeroSlide } from "./HeroSlide";
import { HeroControls } from "./HeroControls";
import { FloatingPetCards } from "./FloatingPetCards";

const AUTOPLAY_INTERVAL_MS = 5500;

export function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const totalSlides = HERO_SLIDES.length;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Pause autoplay when browser tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Autoplay timer (respects hover, focus, tab visibility, and prefers-reduced-motion)
  useEffect(() => {
    if (isPaused || isTabHidden) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const timer = setInterval(goNext, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isPaused, isTabHidden, goNext]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="PetCare Companion featured highlights"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full min-h-[calc(100svh-5.75rem)] overflow-hidden bg-[#183B38] focus:outline-none"
    >
      {/* Slides */}
      {HERO_SLIDES.map((slide, idx) => (
        <HeroSlide
          key={slide.id}
          slide={slide}
          index={idx}
          isActive={idx === activeIndex}
        />
      ))}

      {/* Subtle Floating UI Cards & Paw Accents */}
      <FloatingPetCards />

      {/* Carousel Indicators & Prev/Next Arrows */}
      <HeroControls
        totalSlides={totalSlides}
        activeIndex={activeIndex}
        onPrev={goPrev}
        onNext={goNext}
        onSelect={setActiveIndex}
      />
    </section>
  );
}

