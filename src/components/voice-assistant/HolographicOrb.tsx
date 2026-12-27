"use client";

import { motion } from "framer-motion";
import { AssistantState } from "@/hooks/useVoiceAssistant";

export function HolographicOrb({
  state,
  audioLevel,
}: {
  state: AssistantState;
  audioLevel: number;
}) {
  const isListening = state === "LISTENING";
  const isProcessing = state === "PROCESSING";
  const isSpeaking = state === "SPEAKING";
  const isError = state === "ERROR";

  const dynamicScale =
    isListening || isSpeaking ? 1 + audioLevel * 0.22 : 1;

  const coreGradient = isError
    ? "radial-gradient(circle at 32% 28%, #fed7aa 0%, #fb923c 28%, #ea580c 60%, #7c2d12 95%)"
    : isProcessing
    ? "radial-gradient(circle at 32% 28%, #ddd6fe 0%, #8b5cf6 30%, #2563eb 65%, #1e1b4b 95%)"
    : "radial-gradient(circle at 30% 28%, #cffafe 0%, #22d3ee 24%, #0284c7 55%, #6d28d9 85%, #0f172a 100%)";

  const outerShadow = isError
    ? "0 0 65px rgba(249,115,22,0.55), inset 0 0 40px rgba(251,146,60,0.6)"
    : isListening
    ? `0 0 ${70 + audioLevel * 60}px rgba(34,211,238,0.75), inset 0 0 45px rgba(56,189,248,0.75)`
    : isSpeaking
    ? `0 0 ${65 + audioLevel * 50}px rgba(56,189,248,0.7), inset 0 0 42px rgba(139,92,246,0.75)`
    : "0 0 55px rgba(34,211,238,0.45), inset 0 0 36px rgba(139,92,246,0.55)";

  return (
    <div className="relative flex items-center justify-center w-[180px] h-[180px] sm:w-[230px] sm:h-[230px] lg:w-[270px] lg:h-[270px]">
      {/* SVG Filter for subtle liquid energy distortion */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="orb-glow-blur">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* Outer Ambient Aura */}
      <motion.div
        aria-hidden="true"
        animate={{
          scale: isListening || isSpeaking ? [1, 1 + audioLevel * 0.3, 1] : [1, 1.07, 1],
          opacity: isListening || isSpeaking ? 0.85 : 0.55,
        }}
        transition={{
          duration: isListening || isSpeaking ? 0.25 : 4,
          repeat: isListening || isSpeaking ? 0 : Infinity,
          ease: "easeInOut",
        }}
        className={`absolute -inset-6 rounded-full blur-2xl ${
          isError
            ? "bg-gradient-to-tr from-orange-500/40 via-rose-500/30 to-amber-500/30"
            : isProcessing
            ? "bg-gradient-to-tr from-violet-500/45 via-blue-500/40 to-cyan-400/35"
            : "bg-gradient-to-tr from-cyan-400/40 via-blue-500/35 to-violet-500/40"
        }`}
      />

      {/* Rotating Energy Ring 1 */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{
          duration: isProcessing ? 2.4 : 10,
          repeat: Infinity,
          ease: "linear",
        }}
        className={`absolute inset-1 rounded-full border ${
          isError
            ? "border-orange-400/40 border-t-amber-300/80"
            : "border-cyan-300/30 border-t-cyan-300/85 border-r-violet-400/70"
        }`}
      />

      {/* Rotating Energy Ring 2 (Counter-rotating) */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: -360 }}
        transition={{
          duration: isProcessing ? 3.2 : 14,
          repeat: Infinity,
          ease: "linear",
        }}
        className={`absolute inset-3.5 rounded-full border border-dashed ${
          isError ? "border-rose-400/40" : "border-blue-400/35"
        }`}
      />

      {/* Flowing Orbit Particles (Processing / Speaking) */}
      {(isProcessing || isSpeaking || isListening) && (
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: isProcessing ? 2 : 5, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0"
        >
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee]" />
          <span className="absolute bottom-2 right-5 w-1.5 h-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_#a78bfa]" />
        </motion.div>
      )}

      {/* Main Concentric Holographic Sphere */}
      <motion.div
        animate={{
          scale: dynamicScale,
        }}
        transition={{
          type: "spring",
          stiffness: 220,
          damping: 18,
        }}
        className="relative w-[136px] h-[136px] sm:w-[172px] sm:h-[172px] lg:w-[205px] lg:h-[205px] rounded-full overflow-hidden"
        style={{
          background: coreGradient,
          boxShadow: outerShadow,
        }}
      >
        {/* Inner Rotating Plasma Layer */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
          className="absolute -inset-6 opacity-50 mix-blend-screen"
          style={{
            background:
              "conic-gradient(from 90deg, rgba(34,211,238,0.6), rgba(59,130,246,0.1), rgba(139,92,246,0.7), rgba(34,211,238,0.6))",
          }}
        />

        {/* Specular Reflections for 3D Depth */}
        <div
          aria-hidden="true"
          className="absolute top-4 left-6 w-14 h-7 rounded-full bg-white/35 blur-[4px] -rotate-25"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-5 right-6 w-16 h-6 rounded-full bg-cyan-200/20 blur-[6px] rotate-12"
        />
      </motion.div>
    </div>
  );
}

