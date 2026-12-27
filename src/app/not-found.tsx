import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { PawPrint } from "lucide-react";

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main
        id="main-content"
        className="flex-1 flex items-center justify-center py-20 px-4 bg-slate-50"
      >
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-soft text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto">
            <PawPrint className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-slate-900">
            Page Not Found
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            The page you are looking for could not be found. Return to PetCare
            Companion to explore your pet&apos;s health timeline or services.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
            >
              Go Home
            </Link>
            <Link
              href="/account"
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              Pet Parent Hub
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

