import type { Metadata } from "next";
import "./globals.css";
import { VoiceAssistant } from "@/components/voice-assistant/VoiceAssistant";

export const metadata: Metadata = {
  title: "PetCare Companion | One Platform. Every Aspect of Your Pet's Care.",
  description:
    "Unified digital pet health profiles, vaccination & medication reminders, chronological Pet Health Timeline, verified service marketplace, and AI Pet Care Assistant.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Poppins:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 selection:bg-teal-100 selection:text-teal-900">
        {children}
        <VoiceAssistant />
      </body>
    </html>
  );
}
