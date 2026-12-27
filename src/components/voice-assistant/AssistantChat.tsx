"use client";

import { useEffect, useRef } from "react";
import { AssistantMessage } from "@/hooks/useVoiceAssistant";

const SUGGESTION_CHIPS = [
  "Find a nearby vet",
  "Book grooming",
  "Pet nutrition advice",
  "Vaccination reminders",
  "Emergency pet care",
  "My pet's profile",
];

export function AssistantChat({
  messages,
  onSelectSuggestion,
}: {
  messages: AssistantMessage[];
  onSelectSuggestion: (text: string) => void;
}) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      {/* Contextual Suggestion Chips */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => onSelectSuggestion(chip)}
            className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-cyan-400/20 border border-white/15 hover:border-cyan-300/50 text-xs font-medium text-cyan-100 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Transcript / Spoken Response Display */}
      {messages.length > 0 && (
        <div
          aria-live="polite"
          className="max-h-48 sm:max-h-56 overflow-y-auto space-y-2.5 px-2 py-1"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === "user"
                    ? "bg-cyan-500/20 border border-cyan-400/30 text-cyan-50"
                    : "bg-white/10 backdrop-blur-md border border-white/15 text-slate-100"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      )}
    </div>
  );
}

