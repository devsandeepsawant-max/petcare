"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minimize2, X, AlertTriangle, RotateCcw } from "lucide-react";
import {
  AssistantState,
  AssistantMessage,
} from "@/hooks/useVoiceAssistant";
import { ContextualFormType } from "@/services/petCareAIService";
import { HolographicOrb } from "./HolographicOrb";
import { AudioVisualizer } from "./AudioVisualizer";
import { AssistantChat } from "./AssistantChat";
import { VoiceControls } from "./VoiceControls";
import {
  ContextualForm,
  BookingConfirmedPayload,
} from "./ContextualForm";

export function AssistantOverlay({
  state,
  inputText,
  setInputText,
  messages,
  errorMessage,
  activeForm,
  setActiveForm,
  audioLevel,
  frequencyBands,
  speechSupported,
  isDemoMode,
  onMinimize,
  onClose,
  onToggleMic,
  onStopSpeaking,
  onSubmit,
  onBookingConfirmed,
  onRetry,
}: {
  state: AssistantState;
  inputText: string;
  setInputText: (val: string) => void;
  messages: AssistantMessage[];
  errorMessage: string;
  activeForm: ContextualFormType;
  setActiveForm: (form: ContextualFormType) => void;
  audioLevel: number;
  frequencyBands: number[];
  speechSupported: boolean;
  isDemoMode: boolean;
  onMinimize: () => void;
  onClose: () => void;
  onToggleMic: () => void;
  onStopSpeaking: () => void;
  onSubmit: (query: string) => void;
  onBookingConfirmed: (booking: BookingConfirmedPayload) => void;
  onRetry: () => void;
}) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Pawlix Holographic Voice Assistant"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="fixed inset-0 z-[100] flex flex-col justify-between overflow-y-auto bg-slate-950/92 backdrop-blur-2xl text-white"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 28%, rgba(34,211,238,0.12), transparent 55%), radial-gradient(circle at 80% 75%, rgba(139,92,246,0.12), transparent 50%)",
      }}
    >
      {/* Screen-reader live state announcement */}
      <div className="sr-only" aria-live="polite">
        Pawlix state: {state}
      </div>

      {/* Top Bar: Identity + Minimize / Close */}
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
          <span className="text-xs font-bold uppercase tracking-widest text-cyan-200">
            Pawlix
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-slate-300 border border-white/15">
            {isDemoMode ? "Demo Knowledge Mode" : "Live AI"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize assistant"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Minimize2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/30 text-slate-200 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Center Stage: Holographic Orb, Visualizer, Headings & Contextual Info */}
      <div className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-col items-center justify-center text-center gap-5">
        <HolographicOrb state={state} audioLevel={audioLevel} />

        <AudioVisualizer
          state={state}
          frequencyBands={frequencyBands}
          audioLevel={audioLevel}
        />

        {/* Welcome Headline & Subtitle */}
        <div className="space-y-1.5 max-w-xl">
          <h2 className="text-xl sm:text-3xl font-serif font-bold tracking-tight text-white">
            How can I help your furry friend today?
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Ask me anything about pet care, grooming, health, nutrition or
            appointments.
          </p>
        </div>

        {/* Error Alert with Retry */}
        {state === "ERROR" && errorMessage && (
          <div
            role="alert"
            className="w-full max-w-lg rounded-2xl bg-orange-950/60 border border-orange-400/40 p-3.5 text-xs text-orange-100 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 text-left">
              <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1.5 rounded-lg bg-orange-500/30 hover:bg-orange-500/50 text-white font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Dynamic Contextual Form (Glassmorphism) */}
        <AnimatePresence>
          {activeForm && (
            <ContextualForm
              formType={activeForm}
              onClose={() => setActiveForm(null)}
              onSubmitSummary={(summary) => onSubmit(summary)}
              onBookingConfirmed={onBookingConfirmed}
            />
          )}
        </AnimatePresence>

        {/* Suggestion Chips & Chat Transcript */}
        <AssistantChat
          messages={messages}
          onSelectSuggestion={(chip) => onSubmit(chip)}
          onNavigate={onMinimize}
        />
      </div>

      {/* Bottom Interaction Panel */}
      <div className="w-full px-4 sm:px-6 pb-6 pt-2 shrink-0">
        <VoiceControls
          state={state}
          inputText={inputText}
          onChangeInput={setInputText}
          onSubmit={() => onSubmit(inputText)}
          onToggleMic={onToggleMic}
          onStopSpeaking={onStopSpeaking}
          speechSupported={speechSupported}
        />
      </div>
    </motion.div>
  );
}

