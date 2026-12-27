"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AIActionLink,
  ContextualFormType,
  queryPetCareAI,
} from "@/services/petCareAIService";
import {
  normalizeSpokenTranscript,
  pickBestSpeechAlternative,
} from "@/lib/ai/speech-normalizer";

export type AssistantState =
  | "CLOSED"
  | "IDLE"
  | "LISTENING"
  | "PROCESSING"
  | "SPEAKING"
  | "ERROR";

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  spokenSummary?: string;
  sources?: string[];
  actionLinks?: AIActionLink[];
}

const BAND_COUNT = 24;
const ZERO_BANDS = Array.from({ length: BAND_COUNT }, () => 0);

export function useVoiceAssistant() {
  const [state, setState] = useState<AssistantState>("CLOSED");
  const [inputText, setInputText] = useState("");
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeForm, setActiveForm] = useState<ContextualFormType>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [frequencyBands, setFrequencyBands] = useState<number[]>(ZERO_BANDS);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [hasUnreadHint, setHasUnreadHint] = useState(true);

  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const speakingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isListeningLockRef = useRef(false);
  const submitQueryRef = useRef<(query: string, shouldSpeak?: boolean) => Promise<void>>(
    async () => {}
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));
    setTtsSupported("speechSynthesis" in window);
  }, []);

  const stopAudioMonitor = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setAudioLevel(0);
    setFrequencyBands(ZERO_BANDS);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (speakingIntervalRef.current) {
      clearInterval(speakingIntervalRef.current);
      speakingIntervalRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioLevel(0);
    setFrequencyBands(ZERO_BANDS);
    setState((prev) => (prev === "SPEAKING" ? "IDLE" : prev));
  }, []);

  const stopRecognition = useCallback(() => {
    isListeningLockRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
  }, []);

  const cleanupAllMedia = useCallback(() => {
    stopRecognition();
    stopAudioMonitor();
    stopSpeaking();
  }, [stopRecognition, stopAudioMonitor, stopSpeaking]);

  useEffect(() => {
    return () => {
      cleanupAllMedia();
    };
  }, [cleanupAllMedia]);

  const openAssistant = useCallback(() => {
    setHasUnreadHint(false);
    setErrorMessage("");
    setState("IDLE");
  }, []);

  const minimizeAssistant = useCallback(() => {
    cleanupAllMedia();
    setState("CLOSED");
  }, [cleanupAllMedia]);

  const closeAssistant = useCallback(() => {
    cleanupAllMedia();
    setState("CLOSED");
  }, [cleanupAllMedia]);

  const speakResponse = useCallback(
    (text: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setState("IDLE");
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-IN";
      utterance.rate = 1.02;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.includes("en-IN")) ||
        voices.find((v) => v.lang.startsWith("en"));
      if (preferred) utterance.voice = preferred;

      utterance.onstart = () => {
        setState("SPEAKING");
        if (speakingIntervalRef.current) {
          clearInterval(speakingIntervalRef.current);
        }
        let tick = 0;
        speakingIntervalRef.current = setInterval(() => {
          tick += 1;
          const level = 0.35 + Math.abs(Math.sin(tick * 0.45)) * 0.45;
          setAudioLevel(level);
          setFrequencyBands(
            Array.from({ length: BAND_COUNT }, (_, idx) => {
              const wave = Math.abs(Math.sin(tick * 0.35 + idx * 0.5));
              return Math.min(1, 0.18 + wave * 0.72);
            })
          );
        }, 70);
      };

      const finishSpeech = () => {
        if (speakingIntervalRef.current) {
          clearInterval(speakingIntervalRef.current);
          speakingIntervalRef.current = null;
        }
        setAudioLevel(0);
        setFrequencyBands(ZERO_BANDS);
        setState((prev) => (prev === "CLOSED" ? "CLOSED" : "IDLE"));
      };

      utterance.onend = finishSpeech;
      utterance.onerror = finishSpeech;

      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const submitQuery = useCallback(
    async (rawQuery: string, shouldSpeak = true) => {
      const text = rawQuery.trim();
      if (!text) return;

      stopRecognition();
      stopAudioMonitor();
      stopSpeaking();

      setErrorMessage("");
      setInputText("");
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: "user", content: text },
      ]);
      setState("PROCESSING");

      try {
        const recentHistory = messages.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        }));
        const result = await queryPetCareAI(text, undefined, recentHistory);
        setIsDemoMode(result.isDemoMode);
        if (result.contextualForm) {
          setActiveForm(result.contextualForm);
        }

        const aiMsg: AssistantMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: result.reply,
          spokenSummary: result.spokenSummary,
          sources: result.sources,
          actionLinks: result.actionLinks,
        };
        setMessages((prev) => [...prev, aiMsg]);

        if (shouldSpeak && ttsSupported) {
          speakResponse(result.spokenSummary);
        } else {
          setState("IDLE");
        }
      } catch (err: any) {
        setErrorMessage(
          err.message || "Something went wrong while processing your request."
        );
        setState("ERROR");
      }
    },
    [
      messages,
      stopRecognition,
      stopAudioMonitor,
      stopSpeaking,
      ttsSupported,
      speakResponse,
    ]
  );

  useEffect(() => {
    submitQueryRef.current = submitQuery;
  }, [submitQuery]);

  const startRealAudioVisualizer = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return;
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    mediaStreamRef.current = stream;

    const AudioCtx =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);
    analyserRef.current = analyser;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const updateFrame = () => {
      if (!analyserRef.current) return;
      analyserRef.current.getByteFrequencyData(dataArray);

      let sum = 0;
      const bands: number[] = [];
      const step = Math.max(1, Math.floor(dataArray.length / BAND_COUNT));

      for (let i = 0; i < BAND_COUNT; i++) {
        const val = dataArray[Math.min(dataArray.length - 1, i * step)] / 255;
        bands.push(val);
        sum += val;
      }

      setAudioLevel(Math.min(1, (sum / BAND_COUNT) * 1.8));
      setFrequencyBands(bands);
      rafRef.current = requestAnimationFrame(updateFrame);
    };

    rafRef.current = requestAnimationFrame(updateFrame);
  }, []);

  const startListening = useCallback(async () => {
    if (isListeningLockRef.current || state === "LISTENING") {
      isListeningLockRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          stopRecognition();
        }
      }
      stopAudioMonitor();
      return;
    }

    if (!speechSupported) {
      setErrorMessage(
        "Speech recognition is not supported in this browser. Please type your question below."
      );
      setState("ERROR");
      return;
    }

    stopSpeaking();
    setErrorMessage("");
    isListeningLockRef.current = true;
    setState("LISTENING");

    try {
      await startRealAudioVisualizer();
    } catch {
      isListeningLockRef.current = false;
      stopAudioMonitor();
      setErrorMessage(
        "Microphone permission was denied. Please enable microphone access or type your question."
      );
      setState("ERROR");
      return;
    }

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

    let finalTranscript = "";
    let latestTranscript = "";
    let silenceTimer: ReturnType<typeof setTimeout> | null = null;

    const clearSilenceTimer = () => {
      if (silenceTimer) {
        clearTimeout(silenceTimer);
        silenceTimer = null;
      }
    };

    const scheduleAutoSubmit = () => {
      clearSilenceTimer();
      silenceTimer = setTimeout(() => {
        if (recognitionRef.current === recognition) {
          try {
            recognition.stop();
          } catch {
            // ignore
          }
        }
      }, 1400);
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const resultItem = event.results[i];
        if (resultItem.isFinal) {
          const best = pickBestSpeechAlternative(resultItem);
          finalTranscript += best + " ";
        } else {
          interim += resultItem[0]?.transcript || "";
        }
      }
      latestTranscript = normalizeSpokenTranscript(
        (finalTranscript + interim).trim()
      );
      setInputText(latestTranscript);
      if (latestTranscript.length > 0) {
        scheduleAutoSubmit();
      }
    };

    recognition.onerror = (event: any) => {
      clearSilenceTimer();
      isListeningLockRef.current = false;
      stopAudioMonitor();
      if (event.error === "not-allowed") {
        setErrorMessage(
          "Microphone access denied. Please allow microphone permissions or use text input."
        );
        setState("ERROR");
      } else if (event.error === "no-speech") {
        setState("IDLE");
      } else if (event.error !== "aborted") {
        setErrorMessage(`Voice capture error (${event.error}). Please try again.`);
        setState("ERROR");
      } else {
        setState("IDLE");
      }
    };

    recognition.onend = () => {
      clearSilenceTimer();
      isListeningLockRef.current = false;
      stopAudioMonitor();
      const spoken = normalizeSpokenTranscript(
        (finalTranscript.trim() || latestTranscript).trim()
      );
      if (spoken) {
        submitQueryRef.current(spoken, true);
      } else {
        setState((prev) => (prev === "LISTENING" ? "IDLE" : prev));
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [
    state,
    speechSupported,
    stopRecognition,
    stopAudioMonitor,
    stopSpeaking,
    startRealAudioVisualizer,
  ]);

  const retryFromError = useCallback(() => {
    setErrorMessage("");
    setState("IDLE");
  }, []);

  const addBookingConfirmation = useCallback(
    (booking: {
      referenceCode: string;
      petName: string;
      serviceName: string;
      date: string;
      time: string;
      totalAmount: number;
    }) => {
      const confirmText = `**Booking Confirmed!**\n• Reference: **${booking.referenceCode}**\n• Pet: **${booking.petName}**\n• Service: ${booking.serviceName}\n• Date & Time: ${booking.date} at ${booking.time}\n• Estimated Total: ₹${booking.totalAmount}`;
      const spoken = `Your booking for ${booking.petName} is confirmed! Reference code is ${booking.referenceCode}, on ${booking.date} at ${booking.time}.`;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-book-${Date.now()}`,
          role: "assistant",
          content: confirmText,
          spokenSummary: spoken,
          actionLinks: [
            { label: "View Booking History", href: "/account/bookings" },
            { label: "View Pet Health Timeline", href: "/account/timeline" },
          ],
        },
      ]);
      if (ttsSupported) speakResponse(spoken);
    },
    [ttsSupported, speakResponse]
  );

  return {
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
    ttsSupported,
    isDemoMode,
    hasUnreadHint,
    openAssistant,
    minimizeAssistant,
    closeAssistant,
    startListening,
    stopSpeaking,
    submitQuery,
    addBookingConfirmation,
    retryFromError,
  };
}

