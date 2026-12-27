"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { AssistantMessage } from "@/hooks/useVoiceAssistant";
import { FormattedResponse } from "./FormattedResponse";

const SUGGESTION_CHIPS = [
  "Show Milo's health report",
  "Book grooming",
  "Find a nearby vet",
  "What are Bruno's reminders?",
  "My appointments",
  "Pet nutrition advice",
];

export function AssistantChat({
  messages,
  onSelectSuggestion,
  onNavigate,
}: {
  messages: AssistantMessage[];
  onSelectSuggestion: (text: string) => void;
  onNavigate?: () => void;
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
          className="max-h-52 sm:max-h-60 overflow-y-auto space-y-2.5 px-2 py-1"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              } gap-1.5`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed text-left ${
                  msg.role === "user"
                    ? "bg-cyan-500/20 border border-cyan-400/30 text-cyan-50"
                    : "bg-white/10 backdrop-blur-md border border-white/15 text-slate-100"
                }`}
              >
                {msg.role === "assistant" ? (
                  <FormattedResponse content={msg.content} variant="dark" />
                ) : (
                  <p className="text-left">{msg.content}</p>
                )}
              </div>

              {msg.actionLinks && msg.actionLinks.length > 0 && (
                <div className="flex flex-wrap gap-1.5 px-1">
                  {msg.actionLinks.map((link) => (
                    <Link
                      key={link.href + link.label}
                      href={link.href}
                      onClick={onNavigate}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-500/20 hover:bg-cyan-400/30 border border-cyan-400/40 text-[11px] font-semibold text-cyan-200 transition-colors"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>
      )}
    </div>
  );
}
