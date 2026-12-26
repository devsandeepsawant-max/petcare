"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Sparkles, Send, ShieldAlert, Bot, User, RotateCcw } from "lucide-react";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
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
  content:
    "Hello! I am your **PetCare Companion AI Assistant**. Select an authorised pet below and ask me to summarise stored health records, explain vaccination history, identify upcoming or overdue reminders, or prepare questions for your vet.\n\n*Safety Reminder: I provide educational guidance based on stored records only — I never diagnose, prescribe, or alter medication dosages.*",
};

export default function AIAssistantPage() {
  const [authorizedPets, setAuthorizedPets] = useState<AuthorizedPetOption[]>([]);
  const [selectedPetId, setSelectedPetId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [messages, setMessages] = useState<ChatMsg[]>([WELCOME_MSG]);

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
  }, []);

  const quickPrompts = [
    "Summarise stored health records",
    "Explain vaccination history",
    "What reminders are due or overdue?",
    "Help prepare questions for a vet visit",
    "Find relevant grooming & vet services",
  ];

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          petId: selectedPetId || undefined,
        }),
      });
      const data = await res.json();
      setIsDemoMode(Boolean(data.isDemoMode));
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply || data.error || "Unable to respond.",
          isDemoMode: data.isDemoMode,
        },
      ]);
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

  return (
    <>
      <Navbar />

      <main id="main-content" className="flex-1 py-8 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <PageHeader
            backHref="/account"
            title="AI Pet Care Assistant"
            subtitle="Record-aware guidance grounded in your authorised pet vault."
            icon={Sparkles}
            actions={
              <div className="flex items-center gap-2">
                <Badge variant={isDemoMode ? "amber" : "teal"}>
                  {isDemoMode
                    ? "Demo Assistant (No Live OpenAI Key)"
                    : "Live OpenAI Connected"}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setMessages([WELCOME_MSG])}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </Button>
              </div>
            }
          />

          <Card className="p-5 space-y-4">
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-xs text-sky-900">
              <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Medical Safety Guardrail:</strong> This assistant cannot
                diagnose illnesses, prescribe medications, or alter dosages.
                Stored pet facts are separated from general educational guidance.
                For emergencies, contact a veterinarian immediately.
              </span>
            </div>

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
                  No authorised pets for current role (switch to Pet Parent or add a pet).
                </span>
              )}
            </div>
          </Card>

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
                  <div
                    className={`max-w-[80%] p-4 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                      m.role === "user"
                        ? "bg-teal-600 text-white rounded-tr-none"
                        : "bg-slate-100 text-slate-800 rounded-tl-none"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="text-xs text-slate-400 italic pl-11">
                  Reviewing authorised pet records...
                </div>
              )}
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

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-4 border-t border-slate-200 flex items-center gap-2 bg-white"
            >
              <input
                type="text"
                aria-label="Ask the AI Pet Care Assistant"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about vaccinations, reminders, vet visit prep, or services..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="w-4 h-4" />
                <span>Send</span>
              </Button>
            </form>
          </Card>
        </div>
      </main>

      <Footer />
    </>
  );
}
