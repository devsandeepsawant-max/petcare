"use client";

import { useEffect, useRef, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormattedResponse } from "@/components/voice-assistant/FormattedResponse";
import {
  normalizeSpokenTranscript,
  pickBestSpeechAlternative,
} from "@/lib/ai/speech-normalizer";
import {
  Sparkles,
  Send,
  ShieldAlert,
  Bot,
  User,
  RotateCcw,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  BookOpen,
} from "lucide-react";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  spokenSummary?: string;
  sources?: string[];
  isDemoMode?: boolean;
}

interface AuthorizedPetOption {
  id: string;
  name: string;
  breed: string;
  species: string;
}

const WELCOME_MSG: ChatMsg = {
  id: "welcome",
  role: "assistant",
  isDemoMode: true,
  spokenSummary:
    "Hello! I am Pawlix, your PetCare Companion AI Voice and Text Assistant. You can type or tap the microphone to ask about stored health records, vaccination history, upcoming reminders, or pet care services.",
  content:
    "Hello! I am **Pawlix**, your PetCare Companion AI Voice & Text Assistant. Type a question or tap the **Microphone** to speak.\n\nI answer using your authorised pet records and the Pawlix Knowledge Base.\n\n*Safety Reminder: I provide educational guidance only — I never diagnose, prescribe, or alter medication dosages.*",
};

export default function AIAssistantPage() {
  const [authorizedPets, setAuthorizedPets] = useState<AuthorizedPetOption[]>([]);
  const [selectedPetId, setSelectedPetId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [messages, setMessages] = useState<ChatMsg[]>([WELCOME_MSG]);

  // Voice states
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadContext() {
      try {
        const res = await fetch("/api/ai/assistant");
        if (!res.ok) return;
        const data = await res.json();
        setAuthorizedPets(data.authorizedPets || []);
        if (data.authorizedPets?.[0]?.id) {
          setSelectedPetId(data.authorizedPets[0].id);
        }
        setIsDemoMode(!data.isLiveAI);
      } catch {
        // fallback handled by state defaults
      }
    }
    loadContext();

    const SpeechRec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      setVoiceSupported(true);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 1.02;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.includes("en-IN")) ||
      voices.find((v) => v.lang.startsWith("en"));
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const sendMessage = async (text: string, shouldSpeak = autoSpeak) => {
    if (!text.trim() || loading) return;

    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text.trim(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setInterimTranscript("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text.trim(),
          petId: selectedPetId || undefined,
        }),
      });
      const data = await res.json();
      setIsDemoMode(Boolean(data.isDemoMode));
      const replyText = data.reply || data.error || "Unable to respond.";
      const spokenText = data.spokenSummary || replyText;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: replyText,
          spokenSummary: spokenText,
          sources: data.sources || [],
          isDemoMode: data.isDemoMode,
        },
      ]);

      if (shouldSpeak) {
        speakText(spokenText);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Network error reaching AI assistant endpoint.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceListening = () => {
    setVoiceError("");
    if (!voiceSupported) {
      setVoiceError(
        "Voice recognition is not supported in this browser. Please type your question or use Chrome / Edge."
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    stopSpeaking();

    const SpeechRec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRec();
    recognition.lang =
      typeof navigator !== "undefined" && navigator.language?.startsWith("en")
        ? navigator.language
        : "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;

    let finalSpoken = "";
    let latestSpoken = "";
    let silenceTimer: ReturnType<typeof setTimeout> | null = null;

    const clearSilence = () => {
      if (silenceTimer) {
        clearTimeout(silenceTimer);
        silenceTimer = null;
      }
    };

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript("");
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const resultItem = event.results[i];
        if (resultItem.isFinal) {
          finalSpoken += pickBestSpeechAlternative(resultItem) + " ";
        } else {
          interim += resultItem[0]?.transcript || "";
        }
      }
      latestSpoken = normalizeSpokenTranscript((finalSpoken + interim).trim());
      setInterimTranscript(latestSpoken);
      if (latestSpoken.length > 0) {
        clearSilence();
        silenceTimer = setTimeout(() => {
          try {
            recognition.stop();
          } catch {
            // ignore
          }
        }, 1400);
      }
    };

    recognition.onerror = (event: any) => {
      clearSilence();
      setIsListening(false);
      if (event.error === "not-allowed") {
        setVoiceError(
          "Microphone permission denied. Please allow mic access or type your question."
        );
      } else if (event.error !== "aborted") {
        setVoiceError(`Voice input error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      clearSilence();
      setIsListening(false);
      const query = normalizeSpokenTranscript(
        (finalSpoken.trim() || latestSpoken).trim()
      );
      if (query) {
        sendMessage(query, true);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const quickPrompts = [
    "Explain vaccination history",
    "What reminders are due or overdue?",
    "What is the grooming pricing and how do I book?",
    "Tell me about deworming and tick prevention",
    "Help prepare questions for a vet visit",
  ];

  return (
    <>
      <Navbar />

      <main id="main-content" className="flex-1 py-8 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <PageHeader
            backHref="/account"
            title="Pawlix — AI Voice & Text Assistant"
            subtitle="Speak or type any question — answered from your authorised pet records & Pawlix Knowledge Base."
            icon={Sparkles}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={isDemoMode ? "amber" : "teal"}>
                  {isDemoMode
                    ? "Demo Knowledge Agent"
                    : "Live OpenAI Voice Agent"}
                </Badge>
                <Button
                  variant={autoSpeak ? "secondary" : "outline"}
                  size="sm"
                  type="button"
                  onClick={() => {
                    if (autoSpeak) stopSpeaking();
                    setAutoSpeak(!autoSpeak);
                  }}
                  title="Toggle automatic voice replies"
                >
                  {autoSpeak ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span>{autoSpeak ? "Voice Reply On" : "Voice Reply Off"}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setMessages([WELCOME_MSG]);
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </Button>
              </div>
            }
          />

          <Card className="p-5 space-y-4">
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-xs text-sky-900">
              <ShieldAlert
                className="w-4 h-4 text-sky-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>Medical Safety Guardrail:</strong> This voice &amp; text
                assistant cannot diagnose illnesses, prescribe medications, or
                alter dosages. For emergencies, contact a veterinarian
                immediately.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor="ai-pet-select"
                  className="text-xs font-semibold text-slate-600"
                >
                  Authorised Pet Context:
                </label>
                {authorizedPets.length > 0 ? (
                  <select
                    id="ai-pet-select"
                    value={selectedPetId}
                    onChange={(e) => setSelectedPetId(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    {authorizedPets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.breed})
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs text-amber-700 font-medium">
                    No authorised pets for current role.
                  </span>
                )}
              </div>

              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold animate-pulse"
                >
                  <Square className="w-3 h-3 fill-rose-600" />
                  <span>Speaking… Tap to Stop</span>
                </button>
              )}
            </div>
          </Card>

          {voiceError && (
            <div className="p-3 rounded-2xl bg-amber-50 text-amber-800 border border-amber-200 text-xs">
              {voiceError}
            </div>
          )}

          {/* Chat Window */}
          <Card className="flex flex-col h-[500px] overflow-hidden">
            <div
              aria-live="polite"
              className="flex-1 p-5 overflow-y-auto space-y-4"
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-3 ${
                    m.role === "user" ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      m.role === "user"
                        ? "bg-slate-800 text-white"
                        : "bg-teal-600 text-white"
                    }`}
                  >
                    {m.role === "user" ? (
                      <User className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Bot className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>

                  <div className="max-w-[82%] space-y-1.5">
                    <div
                      className={`p-4 rounded-2xl text-xs leading-relaxed text-left ${
                        m.role === "user"
                          ? "bg-teal-600 text-white rounded-tr-none"
                          : "bg-slate-100 text-slate-800 rounded-tl-none"
                      }`}
                    >
                      {m.role === "assistant" ? (
                        <FormattedResponse content={m.content} variant="light" />
                      ) : (
                        <p className="text-left">{m.content}</p>
                      )}
                    </div>

                    {m.role === "assistant" && (
                      <div className="flex flex-wrap items-center gap-2 px-1">
                        <button
                          type="button"
                          onClick={() =>
                            speakText(m.spokenSummary || m.content)
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-900"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Listen</span>
                        </button>
                        {m.sources && m.sources.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                            <BookOpen className="w-3 h-3" />
                            <span>Sources: {m.sources.join(", ")}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="text-xs text-slate-400 italic pl-11">
                  Searching knowledge base &amp; authorised pet records...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-5 py-2.5 border-t border-slate-100 bg-slate-50 flex overflow-x-auto gap-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendMessage(qp)}
                  className="px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-teal-400 text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Live Voice Listening Bar */}
            {isListening && (
              <div className="px-4 py-2 bg-teal-50 border-t border-teal-200 flex items-center justify-between text-xs text-teal-900">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  <span className="font-semibold">
                    Listening…{" "}
                    {interimTranscript
                      ? `"${interimTranscript}"`
                      : "Speak your pet-care question now"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleVoiceListening}
                  className="text-rose-700 font-bold hover:underline"
                >
                  Stop
                </button>
              </div>
            )}

            {/* Input Bar with Mic + Send */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-4 border-t border-slate-200 flex items-center gap-2 bg-white"
            >
              <button
                type="button"
                onClick={toggleVoiceListening}
                aria-label={
                  isListening ? "Stop voice input" : "Start voice input"
                }
                title={
                  voiceSupported
                    ? "Speak your question"
                    : "Voice input requires Chrome or Edge"
                }
                className={`p-2.5 rounded-xl border transition-all shrink-0 ${
                  isListening
                    ? "bg-rose-600 text-white border-rose-600 animate-pulse"
                    : "bg-slate-50 hover:bg-teal-50 text-teal-700 border-slate-300"
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              <input
                type="text"
                aria-label="Ask the AI Pet Care Assistant"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type or tap the mic to ask about your pet..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />

              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </Card>
        </div>
      </main>

      <Footer />
    </>
  );
}
