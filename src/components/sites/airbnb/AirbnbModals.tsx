"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CloseIcon } from "./icons";
import { HOST_FIGURINE_ICON } from "@/data/airbnb/catalog";
import { CURRENCIES } from "@/lib/airbnb/currency";
import { useAirbnbStore } from "./AirbnbStoreProvider";
import type { CurrencyOption } from "@/types/airbnb";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { user, signIn, signOut } = useAirbnbStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[700] bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Log in or sign up"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[568px] bg-white rounded-[16px] shadow-2xl overflow-hidden"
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
            {user ? "Your account" : "Log in or sign up"}
          </span>
        </div>

        <div className="p-6">
          <h2 className="text-[22px] font-semibold text-[#222222] mb-5">
            {user ? `Welcome back, ${user.name}` : "Welcome to Airbnb"}
          </h2>

          {user ? (
            <div className="rounded-[12px] border border-[#DDDDDD] bg-[#F7F7F7] p-5 text-[14px] text-[#222222] space-y-3">
              <p className="font-semibold">Signed in as {user.name}</p>
              <p className="text-[#6A6A6A]">
                Contact: {user.contact}. Your wishlists, currency preference, and booked trips are saved automatically in this browser.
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
                signIn({
                  name: name.trim() || "Traveler",
                  contact: phone.trim() || "+1 (555) 010-2026",
                });
                onClose();
              }}
              className="space-y-4"
            >
              <div className="rounded-[8px] border border-[#B0B0B0] overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-[#B0B0B0]">
                  <div className="text-[12px] text-[#6A6A6A]">Your name</div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full text-[15px] text-[#222222] placeholder:text-[#6A6A6A] focus:outline-none mt-0.5"
                  />
                </div>
                <div className="px-3.5 py-2.5 border-b border-[#B0B0B0]">
                  <div className="text-[12px] text-[#6A6A6A]">Country/Region</div>
                  <div className="text-[15px] text-[#222222]">United States (+1)</div>
                </div>
                <div className="px-3.5 py-3">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone number or email"
                    className="w-full text-[15px] text-[#222222] placeholder:text-[#6A6A6A] focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-[12px] leading-[16px] text-[#6A6A6A]">
                Your session, wishlists, and booked trips stay saved locally across pages and refreshes.
              </p>
              <button
                type="submit"
                className="w-full h-[48px] rounded-[8px] bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] text-white text-[16px] font-semibold cursor-pointer hover:opacity-95 transition-opacity"
              >
                Continue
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
