"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AirbnbLogo } from "./icons";
import { AuthFormPanel } from "./AirbnbModals";

interface AuthPageClientProps {
  initialMode: "signup" | "login";
}

export function AuthPageClient({ initialMode }: AuthPageClientProps) {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col">
      <header className="h-[72px] bg-white border-b border-[#EBEBEB] px-6 flex items-center justify-between">
        <Link href="/" aria-label="Airbnb USA Stays home" className="flex items-center">
          <AirbnbLogo className="h-8 text-[#FF385C]" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#222222] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to stays
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[520px] bg-white rounded-[20px] border border-[#EBEBEB] shadow-lg overflow-hidden">
          <div className="flex items-center justify-center h-[60px] border-b border-[#EBEBEB] px-6">
            <span className="text-[16px] font-semibold text-[#222222]">
              {initialMode === "signup"
                ? "Create your Airbnb USA Stays account"
                : "Log in to Airbnb USA Stays"}
            </span>
          </div>
          <div className="p-6 sm:p-7">
            <AuthFormPanel
              initialMode={initialMode}
              onAuthenticated={() => {
                router.push("/");
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
