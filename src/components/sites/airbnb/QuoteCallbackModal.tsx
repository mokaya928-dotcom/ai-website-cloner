"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, PhoneCall, ShieldCheck } from "lucide-react";
import { CloseIcon, StarIcon } from "./icons";
import type { LocalUser } from "./AirbnbStoreProvider";

export const CONTACT_CHANNELS = [
  "Email",
  "Text / SMS",
  "WhatsApp",
  "Phone Call",
  "Live Chat",
] as const;

interface QuoteCallbackModalProps {
  open: boolean;
  onClose: () => void;
  user: LocalUser | null;
  roomId: string;
  roomTitle: string;
  roomImage: string;
  rating: string;
  reviewCount: number;
  city: string;
  checkInLabel: string;
  checkOutLabel: string;
  nights: number;
  guests: number;
  totalUsd: number;
  totalFormatted: string;
  depositPercent: number;
  depositFormatted: string;
  paymentMethod: string;
}

export function QuoteCallbackModal({
  open,
  onClose,
  user,
  roomId,
  roomTitle,
  roomImage,
  rating,
  reviewCount,
  city,
  checkInLabel,
  checkOutLabel,
  nights,
  guests,
  totalUsd,
  totalFormatted,
  depositPercent,
  depositFormatted,
  paymentMethod,
}: QuoteCallbackModalProps) {
  const [guestName, setGuestName] = useState(user?.name || "");
  const [guestEmail, setGuestEmail] = useState(
    user?.email || (user?.contact?.includes("@") ? user.contact : "") || ""
  );
  const [guestPhone, setGuestPhone] = useState(user?.phone || "");
  const [guestLocation, setGuestLocation] = useState("");
  const [preferredContact, setPreferredContact] = useState<string>("Text / SMS");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = (guestName || user?.name || "").trim();
    const cleanEmail = (
      guestEmail ||
      user?.email ||
      (user?.contact?.includes("@") ? user.contact : "") ||
      ""
    ).trim();
    const cleanPhone = (guestPhone || user?.phone || "").trim();
    const cleanLocation = guestLocation.trim();

    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 7) {
      setError("Please enter a valid phone or WhatsApp number.");
      return;
    }
    if (cleanLocation.length < 2) {
      setError("Please enter your home city and state/country.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "quote_callback",
          guestName: cleanName,
          guestEmail: cleanEmail,
          guestPhone: cleanPhone,
          guestLocation: cleanLocation,
          preferredContact,
          notes: notes.trim() || undefined,
          roomId,
          roomTitle,
          city,
          checkInLabel,
          checkOutLabel,
          nights,
          guests,
          totalUsd,
          depositPercent,
          depositUsd: Math.round((totalUsd * depositPercent) / 100),
          paymentMethod,
          sourcePage:
            typeof window !== "undefined" ? window.location.pathname : `/rooms/${roomId}`,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        referenceId?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not send quote right now. Please try again.");
        return;
      }
      setSubmittedRef(data.referenceId ?? "LD-QUOTE");
    } catch {
      setError("Network error while sending quote. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[720] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Email me this stay quote or request a callback"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[500px] max-h-[90vh] overflow-y-auto bg-white rounded-[20px] shadow-2xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#EBEBEB]">
          <div>
            <h3 className="text-[18px] font-semibold text-[#222222] flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-[#FF385C]" />
              <span>Email Quote & Callback</span>
            </h3>
            <p className="text-[12.5px] text-[#6A6A6A] mt-0.5">
              Save this stay & get a direct Property Manager follow-up — no account needed
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full hover:bg-[#F7F7F7] flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Listing Summary */}
        <div className="flex items-center gap-3.5 py-4 border-b border-[#EBEBEB]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={roomImage}
            alt={roomTitle}
            className="w-16 h-16 rounded-[10px] object-cover shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold text-[#222222] line-clamp-1">
              {roomTitle}
            </div>
            <div className="text-[12px] text-[#6A6A6A] mt-0.5">
              {checkInLabel} – {checkOutLabel} · {nights} night
              {nights > 1 ? "s" : ""} · {guests} guest{guests > 1 ? "s" : ""}
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="inline-flex items-center gap-1 text-[12px] font-medium">
                <StarIcon className="w-2.5 h-2.5" />
                <span>{rating}</span>
                <span className="text-[#6A6A6A]">({reviewCount})</span>
              </span>
              <span className="text-[12.5px] font-semibold text-[#222222]">
                {totalFormatted} total ({depositPercent}%: {depositFormatted})
              </span>
            </div>
          </div>
        </div>

        {submittedRef ? (
          <div className="py-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#137333] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="text-[18px] font-semibold text-[#222222]">
              Quote Saved & Manager Notified!
            </h4>
            <p className="text-[13.5px] text-[#484848] leading-relaxed">
              Reference <strong>{submittedRef}</strong> has been emailed to you
              and sent to your Property Manager. We&apos;ll follow up via{" "}
              <strong>{preferredContact}</strong> shortly.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  window.openAirbnbLiveChat?.(
                    `Hi Property Manager! I just saved stay quote ${submittedRef} for "${roomTitle}" (${checkInLabel} – ${checkOutLabel}). Preferred contact: ${preferredContact}.`
                  );
                }}
                className="flex-1 h-[44px] rounded-full bg-[#222222] hover:bg-black text-white text-[13.5px] font-semibold cursor-pointer"
              >
                Chat with Manager Now
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 h-[44px] rounded-full border border-[#DDDDDD] hover:border-[#222222] text-[#222222] text-[13.5px] font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="pt-4 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#222222] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Alex Johnson"
                  className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13.5px] text-[#222222] focus:outline-none focus:border-[#222222]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#222222] mb-1">
                  Phone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13.5px] text-[#222222] focus:outline-none focus:border-[#222222]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#222222] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13.5px] text-[#222222] focus:outline-none focus:border-[#222222]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#222222] mb-1">
                  Home City &amp; State / Country *
                </label>
                <input
                  type="text"
                  required
                  value={guestLocation}
                  onChange={(e) => setGuestLocation(e.target.value)}
                  placeholder="e.g. Dallas, TX"
                  className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13.5px] text-[#222222] focus:outline-none focus:border-[#222222]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#222222] mb-1.5">
                How should our Property Manager reach you?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CONTACT_CHANNELS.map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => setPreferredContact(channel)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                      preferredContact === channel
                        ? "bg-[#222222] text-white border-[#222222]"
                        : "bg-white text-[#484848] border-[#DDDDDD] hover:border-[#222222]"
                    }`}
                  >
                    {channel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#222222] mb-1">
                Questions or arrival details (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Flexible dates, early check-in, parking, or preferred bank/card method..."
                className="w-full px-3 py-2 rounded-[10px] border border-[#D4D4D4] text-[13px] text-[#222222] focus:outline-none focus:border-[#222222] resize-none"
              />
            </div>

            {error && (
              <div className="rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[12.5px] text-[#B91C1C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-[46px] rounded-full bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] hover:opacity-95 text-white text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Mail className="w-4 h-4" />
              <span>
                {submitting ? "Sending your quote..." : "Email Me This Quote & Request Follow-Up"}
              </span>
            </button>

            <p className="text-[11px] text-[#6A6A6A] flex items-center justify-center gap-1.5 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#137333] shrink-0" />
              <span>
                Your contact details are only shared with your verified Property Manager for this stay.
              </span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
