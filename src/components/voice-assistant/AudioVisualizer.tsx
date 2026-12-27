"use client";

import { AssistantState } from "@/hooks/useVoiceAssistant";

export function AudioVisualizer({
  state,
  frequencyBands,
  audioLevel,
}: {
  state: AssistantState;
  frequencyBands: number[];
  audioLevel: number;
}) {
  const isListening = state === "LISTENING";
  const isSpeaking = state === "SPEAKING";
  const isProcessing = state === "PROCESSING";
  const isError = state === "ERROR";

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Radio-frequency waveform bars */}
      <div
        aria-hidden="true"
        className="flex items-center justify-center gap-1 sm:gap-1.5 h-10 px-4"
      >
        {frequencyBands.map((band, idx) => {
          const activeHeight =
            isListening || isSpeaking
              ? Math.max(6, Math.round(band * 38))
              : isProcessing
              ? 10 + Math.round(Math.abs(Math.sin(idx * 0.6)) * 14)
              : 6 + Math.round(Math.abs(Math.sin(idx * 0.45)) * 6);

          const barColor = isError
            ? "bg-orange-400/80"
            : isProcessing
            ? "bg-violet-400/85"
            : isListening
            ? "bg-cyan-300"
            : isSpeaking
            ? "bg-sky-300"
            : "bg-cyan-400/40";

          return (
            <span
              key={idx}
              className={`w-1 rounded-full transition-all duration-75 ${barColor}`}
              style={{
                height: `${activeHeight}px`,
                opacity:
                  isListening || isSpeaking
                    ? Math.max(0.45, band)
                    : isProcessing
                    ? 0.75
                    : 0.45,
              }}
            />
          );
        })}
      </div>

      {/* Accessible Status Pill */}
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-semibold tracking-wide text-cyan-100">
        <span
          className={`w-2 h-2 rounded-full ${
            isError
              ? "bg-orange-400"
              : isListening
              ? "bg-cyan-300 animate-ping"
              : isProcessing
              ? "bg-violet-400 animate-pulse"
              : isSpeaking
              ? "bg-sky-300 animate-pulse"
              : "bg-cyan-400/70"
          }`}
        />
        <span>
          {state === "IDLE" && "Ready • Tap mic or type below"}
          {state === "LISTENING" &&
            `Listening… (${Math.round(audioLevel * 100)}% input)`}
          {state === "PROCESSING" && "Thinking & checking pet records…"}
          {state === "SPEAKING" && "Speaking response…"}
          {state === "ERROR" && "Action needed"}
        </span>
      </div>
    </div>
  );
}

