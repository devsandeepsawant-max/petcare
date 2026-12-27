"use client";

import { AnimatePresence } from "framer-motion";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { AssistantLauncher } from "./AssistantLauncher";
import { AssistantOverlay } from "./AssistantOverlay";

export function VoiceAssistant() {
  const {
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
    hasUnreadHint,
    openAssistant,
    minimizeAssistant,
    closeAssistant,
    startListening,
    stopSpeaking,
    submitQuery,
    addBookingConfirmation,
    retryFromError,
  } = useVoiceAssistant();

  return (
    <>
      {state === "CLOSED" && (
        <AssistantLauncher
          onClick={openAssistant}
          hasNotification={hasUnreadHint}
        />
      )}

      <AnimatePresence>
        {state !== "CLOSED" && (
          <AssistantOverlay
            state={state}
            inputText={inputText}
            setInputText={setInputText}
            messages={messages}
            errorMessage={errorMessage}
            activeForm={activeForm}
            setActiveForm={setActiveForm}
            audioLevel={audioLevel}
            frequencyBands={frequencyBands}
            speechSupported={speechSupported}
            isDemoMode={isDemoMode}
            onMinimize={minimizeAssistant}
            onClose={closeAssistant}
            onToggleMic={startListening}
            onStopSpeaking={stopSpeaking}
            onSubmit={(query) => submitQuery(query)}
            onBookingConfirmed={addBookingConfirmation}
            onRetry={retryFromError}
          />
        )}
      </AnimatePresence>
    </>
  );
}

