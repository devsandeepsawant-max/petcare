"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

export function AssistantLauncher({
  onClick,
  hasNotification,
}: {
  onClick: () => void;
  hasNotification: boolean;
}) {
  return (
    <div className="fixed bottom-6 right-6 z-50 group">
      {/* Tooltip */}
      <div
        role="tooltip"
        className="pointer-events-none absolute bottom-full right-0 mb-3 whitespace-nowrap rounded-xl bg-slate-950/90 px-3 py-1.5 text-xs font-semibold text-cyan-200 border border-cyan-500/30 shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all"
      >
        Ask PetCare AI
      </div>

      {/* Glowing 3D Orb Launcher (64x64px) */}
      <motion.button
        type="button"
        onClick={onClick}
        aria-label="Ask PetCare AI"
        whileHover={{ scale: 1.09 }}
        whileTap={{ scale: 0.95 }}
        className="relative w-16 h-16 rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
      >
        {/* Outer Breathing Glow */}
        <span
          aria-hidden="true"
          className="absolute -inset-2 rounded-full bg-gradient-to-tr from-cyan-400/40 via-blue-500/35 to-violet-500/40 blur-md group-hover:blur-lg group-hover:opacity-100 opacity-80 animate-pulse transition-all"
        />

        {/* Rotating Light Ring */}
        <span
          aria-hidden="true"
          className="absolute -inset-1 rounded-full border border-cyan-300/45 border-t-violet-400/80 border-r-blue-400/70 animate-spin"
          style={{ animationDuration: "7s" }}
        />

        {/* Core 3D Sphere */}
        <span
          aria-hidden="true"
          className="relative w-16 h-16 rounded-full overflow-hidden shadow-[0_0_25px_rgba(34,211,238,0.55),inset_0_0_18px_rgba(139,92,246,0.65)]"
          style={{
            background:
              "radial-gradient(circle at 30% 28%, #a5f3fc 0%, #22d3ee 22%, #2563eb 58%, #6d28d9 88%, #1e1b4b 100%)",
          }}
        >
          {/* Specular Light Reflection */}
          <span className="absolute top-1.5 left-2.5 w-6 h-3.5 rounded-full bg-white/45 blur-[2px] -rotate-20" />
          <span className="absolute inset-0 flex items-center justify-center text-white">
            <Sparkles className="w-6 h-6 drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
          </span>
        </span>

        {/* Subtle Notification Indicator */}
        {hasNotification && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-cyan-400 border-2 border-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.9)]"
          />
        )}
      </motion.button>
    </div>
  );
}

