"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CloseIcon } from "./icons";
import { HOST_FIGURINE_ICON } from "@/data/airbnb/catalog";
import { CURRENCIES } from "@/lib/airbnb/currency";
import { useAirbnbStore, type LocalUser } from "./AirbnbStoreProvider";
import type { CurrencyOption } from "@/types/airbnb";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  reason?: string;
  onAuthenticated?: (user: LocalUser) => void;
}

export function AuthModal({
  open,
  onClose,
  reason,
  onAuthenticated,
}: AuthModalProps) {
  const { user, signIn, signOut } = useAirbnbStore();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[700] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create account or log in"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] bg-white rounded-[20px] shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        <div className="relative flex items-center justify-center h-[64px] border-b border-[#EBEBEB] px-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute left-5 w-8 h-8 rounded-full hover:bg-[#F7F7F7] flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
          <span className="text-[16px] font-semibold text-[#222222]">
            {user
              ? "Your account"
              : mode === "signup"
                ? "Create your account"
                : "Log in to your account"}
          </span>
        </div>

        <div className="p-6">
          {reason && !user && (
            <div className="mb-4 rounded-[12px] bg-[#FFF0F3] border border-[#FFD4DD] px-4 py-3 text-[13px] text-[#9F1239] font-medium">
              {reason}
            </div>
          )}

          {!user && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-[12px] bg-[#F2F2F2] mb-5">
              <button
                type="button"
                onClick={() => setMode("signup")}
                className={`h-9 rounded-[9px] text-[13.5px] font-semibold transition-all cursor-pointer ${
                  mode === "signup"
                    ? "bg-white text-[#222222] shadow-xs"
                    : "text-[#6A6A6A] hover:text-[#222222]"
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`h-9 rounded-[9px] text-[13.5px] font-semibold transition-all cursor-pointer ${
                  mode === "login"
                    ? "bg-white text-[#222222] shadow-xs"
                    : "text-[#6A6A6A] hover:text-[#222222]"
                }`}
              >
                Log In
              </button>
            </div>
          )}

          <h2 className="text-[21px] font-semibold text-[#222222] mb-4">
            {user
              ? `Welcome back, ${user.name}`
              : mode === "signup"
                ? "Join Airbnb USA in 15 seconds"
                : "Welcome back"}
          </h2>

          {user ? (
            <div className="rounded-[12px] border border-[#DDDDDD] bg-[#F7F7F7] p-5 text-[14px] text-[#222222] space-y-3">
              <p className="font-semibold">Signed in as {user.name}</p>
              <p className="text-[#6A6A6A]">
                Email / Contact: {user.email || user.contact}. Your wishlists,
                currency preference, and booked trips are saved automatically in
                this browser.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <Link
                  href="/trips"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-[8px] bg-[#222222] text-white font-semibold"
                >
                  View Trips
                </Link>
                <Link
                  href="/wishlists"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-[8px] border border-[#222222] font-semibold"
                >
                  View Wishlists
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    onClose();
                  }}
                  className="ml-auto text-[14px] font-semibold text-[#C13515] hover:underline cursor-pointer"
                >
                  Log out
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleanEmail = email.trim();
                const derivedName =
                  name.trim() ||
                  (cleanEmail.includes("@")
                    ? cleanEmail.split("@")[0]
                    : "Traveler");
                const newUser: LocalUser = {
                  name: derivedName,
                  contact: cleanEmail || phone.trim() || "+1 (555) 010-2026",
                  email: cleanEmail || undefined,
                  phone: phone.trim() || undefined,
                };
                signIn(newUser);
                onClose();
                onAuthenticated?.(newUser);
              }}
              className="space-y-4"
            >
              <div className="rounded-[12px] border border-[#B0B0B0] overflow-hidden divide-y divide-[#DDDDDD]">
                {mode === "signup" && (
                  <div className="px-3.5 py-2.5">
                    <label className="block text-[11.5px] font-medium text-[#6A6A6A]">
                      Full name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full text-[15px] text-[#222222] placeholder:text-[#999999] focus:outline-none mt-0.5"
                    />
                  </div>
                )}

                <div className="px-3.5 py-2.5">
                  <label className="block text-[11.5px] font-medium text-[#6A6A6A]">
                    Email address * (for booking confirmation & deposit receipt)
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full text-[15px] text-[#222222] placeholder:text-[#999999] focus:outline-none mt-0.5"
                  />
                </div>

                {mode === "signup" && (
                  <div className="px-3.5 py-2.5">
                    <label className="block text-[11.5px] font-medium text-[#6A6A6A]">
                      Phone number (United States +1)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 234-5678"
                      className="w-full text-[15px] text-[#222222] placeholder:text-[#999999] focus:outline-none mt-0.5"
                    />
                  </div>
                )}

                <div className="px-3.5 py-2.5">
                  <label className="block text-[11.5px] font-medium text-[#6A6A6A]">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "signup"
                        ? "Create a password (4+ chars)"
                        : "Enter your password"
                    }
                    className="w-full text-[15px] text-[#222222] placeholder:text-[#999999] focus:outline-none mt-0.5"
                  />
                </div>
              </div>

              <p className="text-[12px] leading-[17px] text-[#6A6A6A]">
                Your account secures your 80% deposit reservation, confirmation
                code, wishlists, and trip receipts across devices and refreshes.
              </p>

              <button
                type="submit"
                className="w-full h-[48px] rounded-[10px] bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] text-white text-[15.5px] font-semibold cursor-pointer hover:opacity-95 transition-opacity"
              >
                {mode === "signup"
                  ? reason
                    ? "Create Account & Continue to 80% Deposit"
                    : "Create Account"
                  : reason
                    ? "Log In & Continue to 80% Deposit"
                    : "Log In"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

interface CurrencyModalProps {
  open: boolean;
  currency: CurrencyOption;
  onSelectCurrency: (c: CurrencyOption) => void;
  onClose: () => void;
}

export function LanguageCurrencyModal({
  open,
  currency,
  onSelectCurrency,
  onClose,
}: CurrencyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Languages and currency"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] bg-white rounded-[16px] shadow-2xl overflow-hidden"
      >
        <div className="relative flex items-center justify-center h-[64px] border-b border-[#EBEBEB] px-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute left-5 w-8 h-8 rounded-full hover:bg-[#F7F7F7] flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
          <span className="text-[16px] font-semibold text-[#222222]">
            Choose a currency
          </span>
        </div>

        <div className="p-6">
          <p className="text-[14px] text-[#6A6A6A] mb-4">
            Switch display prices across all listings on this page.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CURRENCIES.map((c) => {
              const active = c.code === currency.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    onSelectCurrency(c);
                    onClose();
                  }}
                  className={`flex flex-col items-start px-4 py-3 rounded-[10px] border text-left transition-colors cursor-pointer ${
                    active
                      ? "border-[#222222] bg-[#F7F7F7]"
                      : "border-transparent hover:bg-[#F7F7F7]"
                  }`}
                >
                  <span className="text-[14px] font-medium text-[#222222]">{c.name}</span>
                  <span className="text-[14px] text-[#6A6A6A]">
                    {c.code} – {c.symbol.trim()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface HostModalProps {
  open: boolean;
  onClose: () => void;
}

export function BecomeHostModal({ open, onClose }: HostModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Become a host"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] bg-white rounded-[20px] shadow-2xl overflow-hidden p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <span className="text-[16px] font-semibold text-[#222222]">
            What would you like to host?
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full hover:bg-[#F7F7F7] flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: "Home", icon: "/sites/airbnb/icons/nav-icon-0.webp", href: "/info/airbnb-your-home" },
            { label: "Experience", icon: "/sites/airbnb/icons/nav-icon-3.webp", href: "/info/airbnb-your-experience" },
            { label: "Service", icon: "/sites/airbnb/icons/nav-icon-2.webp", href: "/info/airbnb-your-service" },
          ].map((opt) => (
            <Link
              key={opt.label}
              href={opt.href}
              onClick={onClose}
              className="flex flex-col items-center justify-center gap-3 p-5 rounded-[16px] border border-[#DDDDDD] hover:border-[#222222] transition-colors"
            >
              <img src={opt.icon} alt="" className="w-14 h-14 object-contain" />
              <span className="text-[15px] font-semibold text-[#222222]">{opt.label}</span>
            </Link>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-[14px] bg-[#F7F7F7] px-4 py-3">
          <div className="text-[13px] text-[#6A6A6A]">
            It&apos;s easy to start hosting and earn extra income.
          </div>
          <img src={HOST_FIGURINE_ICON} alt="" className="w-10 h-10 object-contain shrink-0" />
        </div>
      </div>
    </div>
  );
}
