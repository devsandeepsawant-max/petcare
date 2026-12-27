"use client";

import { Mic, MicOff, Send, Square } from "lucide-react";
import { AssistantState } from "@/hooks/useVoiceAssistant";

export function VoiceControls({
  state,
  inputText,
  onChangeInput,
  onSubmit,
  onToggleMic,
  onStopSpeaking,
  speechSupported,
}: {
  state: AssistantState;
  inputText: string;
  onChangeInput: (val: string) => void;
  onSubmit: () => void;
  onToggleMic: () => void;
  onStopSpeaking: () => void;
  speechSupported: boolean;
}) {
  const isListening = state === "LISTENING";
  const isProcessing = state === "PROCESSING";
  const isSpeaking = state === "SPEAKING";

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="flex items-center gap-2 p-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_0_30px_rgba(15,23,42,0.5)]"
      >
        {/* Microphone Button */}
        <button
          type="button"
          onClick={onToggleMic}
          aria-label={isListening ? "Stop listening" : "Start voice input"}
          title={
            speechSupported
              ? "Speak your question"
              : "Speech recognition unsupported in this browser"
          }
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            isListening
              ? "bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.8)] animate-pulse"
              : "bg-white/10 hover:bg-white/20 text-cyan-200"
          }`}
        >
          {isListening ? (
            <MicOff className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Mic className="w-5 h-5" aria-hidden="true" />
          )}
        </button>

        {/* Editable Text / Transcription Input */}
        <input
          type="text"
          aria-label="Ask PetCare AI by typing or editing voice transcription"
          value={inputText}
          onChange={(e) => onChangeInput(e.target.value)}
          placeholder={
            isListening
              ? "Listening… speak now or edit transcript"
              : speechSupported
              ? "Tap mic to speak or type a pet-care question..."
              : "Type a pet-care question (voice unsupported in this browser)..."
          }
          className="flex-1 bg-transparent px-2 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
        />

        {/* Stop Speaking Button */}
        {isSpeaking && (
          <button
            type="button"
            onClick={onStopSpeaking}
            aria-label="Stop speaking"
            className="px-3 py-2.5 rounded-xl bg-rose-500/80 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Square className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
            <span className="hidden sm:inline">Stop</span>
          </button>
        )}

        {/* Send Button */}
        <button
          type="submit"
          disabled={isProcessing || !inputText.trim()}
          aria-label="Send message"
          className="w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 disabled:opacity-40 text-slate-950 font-bold flex items-center justify-center shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

