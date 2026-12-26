"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { Sparkles, Send, ShieldAlert, Bot, User } from "lucide-react";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  isDemoMode?: boolean;
}

export default function AIAssistantPage() {
  const pets = globalStore.getAllPets();
  const [selectedPetId, setSelectedPetId] = useState(pets[0]?.id || "");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      isDemoMode: true,
      content:
        "Hello! I am your **PetCare Companion AI Assistant**. Select a pet above and ask me to summarise stored health records, explain vaccination history, check upcoming reminders, or help prepare questions for your vet.\n\n*Safety Reminder: I provide educational guidance based on your stored records only — I never diagnose or prescribe medication.*",
    },
  ]);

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
        body: JSON.stringify({ message: text, petId: selectedPetId }),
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

      <main className="flex-1 py-8 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          {/* Header & Safety Banner */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-soft space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-serif font-bold text-slate-900">
                    AI Pet Care Assistant
                  </h1>
                  <p className="text-xs text-slate-500">
                    Record-aware guidance grounded in your authorised pet vault
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                    isDemoMode
                      ? "bg-amber-100 text-amber-800 border border-amber-200"
                      : "bg-teal-100 text-teal-800 border border-teal-200"
                  }`}
                >
                  {isDemoMode
                    ? "Demo Assistant (No Live OpenAI Key)"
                    : "Live OpenAI Connected"}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-xs text-sky-900">
              <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <span>
                <strong>Medical Safety Guardrail:</strong> This assistant cannot diagnose illnesses, prescribe medications, or alter dosages. For emergencies, contact a veterinarian immediately.
              </span>
            </div>

            {/* Pet Context Selector */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="text-xs font-semibold text-slate-600">
                Active Pet Context:
              </span>
              <select
                value={selectedPetId}
                onChange={(e) => setSelectedPetId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.breed})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Chat Window */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-soft flex flex-col h-[500px] overflow-hidden">
            <div className="flex-1 p-5 overflow-y-auto space-y-4">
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
                      <User className="w-4 h-4" />
                    ) : (
                      <Bot className="w-4 h-4" />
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
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about vaccinations, reminders, vet visit prep, or services..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

