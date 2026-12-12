"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronLeft, ShieldCheck, Sparkles } from "lucide-react";
import {
  AirbnbLogo,
  HamburgerIcon,
  ProfileIcon,
} from "./icons";
import { AirbnbFooter } from "./AirbnbFooter";
import {
  AuthModal,
  BecomeHostModal,
  LanguageCurrencyModal,
} from "./AirbnbModals";
import { CURRENCIES } from "@/lib/airbnb/currency";
import type { InfoPageData } from "@/data/airbnb/info-pages";
import type { CurrencyOption } from "@/types/airbnb";

interface InfoPageProps {
  page: InfoPageData;
}

const GIFT_AMOUNTS = [50, 100, 250, 500];

export function InfoPage({ page }: InfoPageProps) {
  const [currency, setCurrency] = useState<CurrencyOption>(CURRENCIES[0]);
  const [authOpen, setAuthOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [hostOpen, setHostOpen] = useState(false);

  // Interactive Hosting estimator
  const [nightsPerMonth, setNightsPerMonth] = useState(10);
  const [nightlyRate] = useState(285);

  // Interactive Gift card selector
  const [giftAmount, setGiftAmount] = useState(100);

  // Backend-powered inquiry form (POST /api/inquiries)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceId: string;
    summary: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: page.title,
          name,
          email,
          message,
          metadata:
            page.interactiveMode === "hosting"
              ? { nightsPerMonth, estimatedUsd: nightsPerMonth * nightlyRate }
              : page.interactiveMode === "gift-card"
                ? { giftAmountUsd: giftAmount }
                : undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        referenceId?: string;
        summary?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not submit your request. Please check your details.");
      } else {
        setConfirmation({
          referenceId: data.referenceId ?? "AB-OK",
          summary: data.summary ?? "Request received.",
        });
        setName("");
        setEmail("");
        setMessage("");
      }
    } catch {
      setError("Network error while contacting backend.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#222222]">
      {/* Compact Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#EBEBEB]">
        <div className="max-w-[1120px] mx-auto px-6 h-[80px] flex items-center justify-between gap-4">
          <Link href="/" aria-label="HavenUSA Stays homepage" className="text-[#FF385C] shrink-0">
            <AirbnbLogo className="w-[102px] h-[32px]" />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-full text-[14px] font-medium text-[#222222] hover:bg-[#F2F2F2]"
            >
              Explore USA stays
            </Link>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              aria-label="Log in or sign up"
              className="w-10 h-10 rounded-full bg-[#F2F2F2] hover:bg-[#EBEBEB] flex items-center justify-center cursor-pointer"
            >
              <ProfileIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setCurrencyOpen(true)}
              aria-label="Languages and currency"
              className="w-10 h-10 rounded-full bg-[#F2F2F2] hover:bg-[#EBEBEB] flex items-center justify-center cursor-pointer"
            >
              <HamburgerIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-6 py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Explore</span>
        </Link>

        {/* Hero Section */}
        <div className="max-w-[760px] mb-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF0F3] text-[#FF385C] text-[12px] font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            {page.category}
          </span>
          <h1 className="text-[32px] sm:text-[42px] font-semibold leading-[1.12] tracking-[-0.02em] text-[#222222]">
            {page.tagline}
          </h1>
          <p className="text-[17px] leading-[26px] text-[#6A6A6A] mt-4">
            {page.description}
          </p>
        </div>

        {/* Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {page.highlights.map((item) => (
            <div
              key={item.title}
              className="rounded-[16px] border border-[#EBEBEB] bg-[#FAFAFA] p-6"
            >
              <ShieldCheck className="w-6 h-6 text-[#FF385C] mb-3" />
              <h2 className="text-[17px] font-semibold text-[#222222] mb-2">
                {item.title}
              </h2>
              <p className="text-[14px] leading-[21px] text-[#6A6A6A]">{item.body}</p>
            </div>
          ))}
        </div>

        {/* Interactive Backend Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start mb-14">
          {/* Left: Interactive Calculator or FAQs */}
          <div className="space-y-6">
            {page.interactiveMode === "hosting" && (
              <div className="rounded-[20px] border border-[#DDDDDD] p-7 bg-white shadow-sm">
                <div className="text-[14px] font-semibold text-[#FF385C] mb-1">
                  USA Host Earnings Estimator
                </div>
                <div className="text-[44px] font-semibold tracking-[-0.02em] text-[#222222]">
                  ${(nightsPerMonth * nightlyRate).toLocaleString("en-US")}
                </div>
                <p className="text-[14px] text-[#6A6A6A] mb-5">
                  <span className="font-semibold text-[#222222] underline">
                    {nightsPerMonth} nights
                  </span>{" "}
                  at an estimated ${nightlyRate}/night in top USA cities
                </p>
                <input
                  type="range"
                  min={1}
                  max={30}
                  value={nightsPerMonth}
                  onChange={(e) => setNightsPerMonth(Number(e.target.value))}
                  aria-label="Nights hosted per month"
                  className="w-full accent-[#FF385C] cursor-pointer"
                />
                <div className="flex justify-between text-[12px] text-[#6A6A6A] mt-2">
                  <span>1 night / mo</span>
                  <span>15 nights / mo</span>
                  <span>30 nights / mo</span>
                </div>
              </div>
            )}

            {page.interactiveMode === "gift-card" && (
              <div className="rounded-[20px] border border-[#DDDDDD] p-7 bg-gradient-to-br from-[#FF385C] to-[#BD1E59] text-white shadow-sm">
                <div className="text-[13px] font-semibold uppercase tracking-wider opacity-90 mb-2">
                  Digital HavenUSA Stays Gift Card
                </div>
                <div className="text-[42px] font-semibold mb-4">${giftAmount} USD</div>
                <div className="flex flex-wrap gap-2">
                  {GIFT_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setGiftAmount(amt)}
                      className={`px-4 py-2 rounded-full text-[14px] font-semibold cursor-pointer transition-colors ${
                        giftAmount === amt
                          ? "bg-white text-[#222222]"
                          : "bg-white/20 text-white hover:bg-white/30"
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-[22px] font-semibold text-[#222222] mb-4">
                Frequently asked questions
              </h2>
              <div className="divide-y divide-[#EBEBEB] border-y border-[#EBEBEB]">
                {page.faqs.map((faq) => (
                  <div key={faq.q} className="py-5">
                    <h3 className="text-[16px] font-semibold text-[#222222] mb-1.5">
                      {faq.q}
                    </h3>
                    <p className="text-[14px] leading-[22px] text-[#6A6A6A]">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Backend Form (POST /api/inquiries) */}
          <div className="rounded-[20px] border border-[#DDDDDD] p-7 bg-white shadow-[0_6px_16px_rgba(0,0,0,0.08)]">
            <h2 className="text-[20px] font-semibold text-[#222222] mb-1">
              {page.interactiveMode === "hosting"
                ? `Get started with ${page.title}`
                : page.interactiveMode === "gift-card"
                  ? `Reserve a $${giftAmount} Gift Card`
                  : `Contact us about ${page.title}`}
            </h2>
            <p className="text-[14px] text-[#6A6A6A] mb-5">
              Handled directly by our Next.js backend (<code className="font-mono text-[12px]">/api/inquiries</code>).
            </p>

            {confirmation ? (
              <div className="rounded-[12px] bg-[#F2FBF4] border border-[#B7E4C7] p-5 space-y-2">
                <div className="flex items-center gap-2 text-[#1B4332] font-semibold text-[15px]">
                  <CheckCircle2 className="w-5 h-5 text-[#2D6A4F]" />
                  <span>Request Confirmed ({confirmation.referenceId})</span>
                </div>
                <p className="text-[14px] text-[#2D6A4F]">{confirmation.summary}</p>
                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="mt-2 text-[14px] font-semibold underline text-[#222222] cursor-pointer"
                >
                  Submit another request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Taylor"
                    className="w-full h-11 px-3.5 rounded-[10px] border border-[#B0B0B0] text-[14px] focus:outline-none focus:border-[#222222]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full h-11 px-3.5 rounded-[10px] border border-[#B0B0B0] text-[14px] focus:outline-none focus:border-[#222222]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Details
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Tell us how we can help with ${page.title.toLowerCase()}...`}
                    className="w-full p-3.5 rounded-[10px] border border-[#B0B0B0] text-[14px] focus:outline-none focus:border-[#222222]"
                  />
                </div>

                {error && <p className="text-[13px] text-[#C13515]">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-[48px] rounded-full bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] text-white text-[15px] font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Submitting..." : "Submit request"}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <AirbnbFooter
        currency={currency}
        onOpenCurrency={() => setCurrencyOpen(true)}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <LanguageCurrencyModal
        open={currencyOpen}
        currency={currency}
        onSelectCurrency={setCurrency}
        onClose={() => setCurrencyOpen(false)}
      />
      <BecomeHostModal open={hostOpen} onClose={() => setHostOpen(false)} />
    </div>
  );
}
