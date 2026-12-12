"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { CloseIcon } from "./icons";
import { HOST_FIGURINE_ICON } from "@/data/airbnb/catalog";
import { CURRENCIES } from "@/lib/airbnb/currency";
import { useAirbnbStore, type LocalUser } from "./AirbnbStoreProvider";
import type { CurrencyOption } from "@/types/airbnb";

interface AuthFormPanelProps {
  initialMode?: "signup" | "login";
  reason?: string;
  onAuthenticated?: (user: LocalUser) => void;
  onClose?: () => void;
}

interface SendCodeResponse {
  ok?: boolean;
  error?: string;
  deliveryMode?: "smtp" | "preview";
  sender?: string;
  previewCode?: string;
  message?: string;
}

interface AuthApiResponse {
  ok?: boolean;
  error?: string;
  emailSent?: boolean;
  user?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    verified?: boolean;
  };
}

function GoogleLogoIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.94H1.29v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.29a12 12 0 0 0 0 10.8l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4 3.1c.94-2.83 3.59-4.94 6.71-4.94z"
      />
    </svg>
  );
}

export function AuthFormPanel({
  initialMode = "signup",
  reason,
  onAuthenticated,
  onClose,
}: AuthFormPanelProps) {
  const { user, googleConfigured, signIn, signOut } = useAirbnbStore();
  const [mode, setMode] = useState<"signup" | "login">(initialMode);
  const [signupStep, setSignupStep] = useState<"details" | "verify">("details");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleSetupNotice, setGoogleSetupNotice] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return (
      params.get("google_setup") === "1" ||
      params.get("auth_error") === "google_not_configured"
    );
  });
  const [error, setError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const authErr = new URLSearchParams(window.location.search).get(
      "auth_error"
    );
    if (!authErr || authErr === "google_not_configured") return null;
    if (authErr === "google_cancelled") {
      return "Google sign-in was cancelled. You can try again or use email below.";
    }
    return "Could not complete Google sign-in. Please try again.";
  });
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);

  const handleGoogleContinue = () => {
    setError(null);
    if (!googleConfigured) {
      setGoogleSetupNotice(true);
      return;
    }
    setGoogleLoading(true);
    const currentPath =
      typeof window !== "undefined"
        ? window.location.pathname === "/login" ||
          window.location.pathname === "/signup"
          ? "/"
          : `${window.location.pathname}${window.location.search}`
        : "/";
    const targetUrl = new URL("/api/auth/google", window.location.origin);
    targetUrl.searchParams.set("next", currentPath);
    window.location.assign(targetUrl.toString());
  };

  const switchMode = (nextMode: "signup" | "login") => {
    setMode(nextMode);
    setSignupStep("details");
    setError(null);
    setInfoMessage(null);
    setPreviewCode(null);
    setVerificationCode("");
  };

  const handleRequestCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 7) {
      setError("Please enter a valid phone or WhatsApp number.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: cleanEmail,
          name: cleanName,
          phone: phone.trim() || undefined,
          sourcePage:
            typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      });
      const data = (await res.json()) as SendCodeResponse;
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not send verification code.");
        return;
      }

      setPreviewCode(
        data.deliveryMode === "preview" && data.previewCode
          ? data.previewCode
          : null
      );
      setInfoMessage(
        data.message ||
          `We sent a 6-digit verification code to ${cleanEmail}.`
      );
      setSignupStep("verify");
    } catch {
      setError("Network error while sending verification code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanCode = verificationCode.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          password,
          code: cleanCode,
        }),
      });
      const data = (await res.json()) as AuthApiResponse;
      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || "Could not complete account creation.");
        return;
      }

      const authedUser: LocalUser = {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        contact: data.user.email,
        phone: data.user.phone,
        verified: Boolean(data.user.verified),
      };
      signIn(authedUser);
      onClose?.();
      onAuthenticated?.(authedUser);
    } catch {
      setError("Network error while creating your account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await res.json()) as AuthApiResponse;
      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || "Invalid email or password.");
        return;
      }

      const authedUser: LocalUser = {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        contact: data.user.email,
        phone: data.user.phone,
        verified: Boolean(data.user.verified),
      };
      signIn(authedUser);
      onClose?.();
      onAuthenticated?.(authedUser);
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {reason && !user && (
        <div className="mb-4 rounded-[12px] bg-[#FFF0F3] border border-[#FFD4DD] px-4 py-3 text-[13px] text-[#9F1239] font-medium">
          {reason}
        </div>
      )}

      {!user && (
        <div className="grid grid-cols-2 gap-1 p-1 rounded-[12px] bg-[#F2F2F2] mb-5">
          <button
            type="button"
            onClick={() => switchMode("signup")}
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
            onClick={() => switchMode("login")}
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
            ? signupStep === "verify"
              ? "Verify your email"
              : "Join HavenUSA Stays"
            : "Welcome back"}
      </h2>

      {user ? (
        <div className="rounded-[12px] border border-[#DDDDDD] bg-[#F7F7F7] p-5 text-[14px] text-[#222222] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {user.avatar && (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-9 h-9 rounded-full object-cover border border-[#DDDDDD]"
                />
              )}
              <p className="font-semibold">Signed in as {user.name}</p>
            </div>
            {user.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11.5px] font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {user.provider === "google" ? "Google Verified" : "Verified"}
              </span>
            )}
          </div>
          <p className="text-[#6A6A6A]">
            Email: {user.email || user.contact}
            {user.phone ? ` · Phone: ${user.phone}` : ""}. Your session cookie,
            wishlists, currency preference, and booked trips are saved
            automatically.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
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
                onClose?.();
              }}
              className="ml-auto text-[14px] font-semibold text-[#C13515] hover:underline cursor-pointer"
            >
              Log out
            </button>
          </div>
        </div>
      ) : mode === "signup" && signupStep === "verify" ? (
        <form onSubmit={handleVerifySignup} className="space-y-4">
          {infoMessage && (
            <div className="rounded-[12px] bg-[#F7F7F7] border border-[#DDDDDD] px-4 py-3 text-[13px] text-[#222222] flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#E31C5F] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>{infoMessage}</p>
                <p className="text-[12px] text-[#6A6A6A]">
                  Sent by{" "}
                  <span className="font-semibold text-[#222222]">
                    USA Stays Concierge
                  </span>{" "}
                  · Check Inbox or Spam if it takes a moment.
                </p>
              </div>
            </div>
          )}

          {previewCode && (
            <div className="rounded-[12px] bg-amber-50 border border-amber-200 px-4 py-3 text-[13px] text-amber-950 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">
                  Preview code:{" "}
                  <span className="font-mono tracking-[0.2em] text-[15px]">
                    {previewCode}
                  </span>
                </p>
                <p className="text-[11.5px] text-amber-800 mt-0.5">
                  Add Gmail App Password (<code className="font-mono">SMTP_PASS</code>) in{" "}
                  <code className="font-mono">.env.local</code> for live Gmail delivery.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerificationCode(previewCode)}
                className="shrink-0 px-3 py-1.5 rounded-[8px] bg-amber-900 text-white text-[12px] font-semibold cursor-pointer hover:bg-amber-800"
              >
                Auto-fill
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-[10px] bg-red-50 border border-red-200 px-3.5 py-2.5 text-[13px] text-red-700 font-medium">
              {error}
            </div>
          )}

          <div className="rounded-[12px] border border-[#B0B0B0] px-3.5 py-3">
            <label className="block text-[11.5px] font-medium text-[#6A6A6A]">
              6-digit verification code sent to {email}
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              autoFocus
              value={verificationCode}
              onChange={(e) =>
                setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="123456"
              className="w-full text-[22px] tracking-[0.35em] font-mono font-semibold text-[#222222] placeholder:text-[#CCCCCC] focus:outline-none mt-1"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[48px] rounded-[10px] bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] text-white text-[15.5px] font-semibold cursor-pointer hover:opacity-95 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {reason
              ? "Verify & Continue to 80% Deposit"
              : "Verify & Create Account"}
          </button>

          <div className="flex items-center justify-between text-[13px] pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setSignupStep("details");
                setError(null);
              }}
              className="text-[#6A6A6A] hover:text-[#222222] underline cursor-pointer"
            >
              Edit email / details
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleRequestCode()}
              className="font-semibold text-[#222222] hover:underline cursor-pointer"
            >
              Resend code
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <button
            type="button"
            disabled={googleLoading || submitting}
            onClick={handleGoogleContinue}
            className="w-full h-[48px] rounded-[10px] border border-[#222222] bg-white hover:bg-[#F7F7F7] text-[#222222] text-[15px] font-semibold cursor-pointer transition-colors disabled:opacity-60 flex items-center justify-center gap-3 relative"
          >
            <span className="absolute left-4 flex items-center">
              {googleLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#222222]" />
              ) : (
                <GoogleLogoIcon className="w-5 h-5" />
              )}
            </span>
            <span>
              {googleLoading ? "Connecting to Google..." : "Continue with Google"}
            </span>
          </button>

          {googleSetupNotice && (
            <div className="rounded-[10px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[12.5px] text-amber-950 space-y-1">
              <p className="font-semibold">
                Finish 1-minute Google OAuth activation:
              </p>
              <p>
                Add <code className="font-mono">GOOGLE_CLIENT_ID</code> and{" "}
                <code className="font-mono">GOOGLE_CLIENT_SECRET</code> in Vercel /{" "}
                <code className="font-mono">.env.local</code> with callback URI{" "}
                <code className="font-mono break-all">
                  https://haven-usa-stays.vercel.app/api/auth/google/callback
                </code>
                .
              </p>
            </div>
          )}

          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-[#EBEBEB]" />
            <span className="mx-3 text-[12px] font-medium text-[#717171]">or</span>
            <div className="flex-grow border-t border-[#EBEBEB]" />
          </div>

        <form
          onSubmit={mode === "signup" ? handleRequestCode : handleLogin}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-[10px] bg-red-50 border border-red-200 px-3.5 py-2.5 text-[13px] text-red-700 font-medium">
              {error}
            </div>
          )}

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
                Email address * (verification &amp; booking receipts)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full text-[15px] text-[#222222] placeholder:text-[#999999] focus:outline-none mt-0.5"
              />
            </div>

            {mode === "signup" && (
              <div className="px-3.5 py-2.5">
                <label className="block text-[11.5px] font-medium text-[#6A6A6A]">
                  Phone / WhatsApp number *
                </label>
                <input
                  type="tel"
                  required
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
              <div className="flex items-center gap-2 mt-0.5">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "signup"
                      ? "Create a password (6+ characters)"
                      : "Enter your password"
                  }
                  className="w-full text-[15px] text-[#222222] placeholder:text-[#999999] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="text-[#6A6A6A] hover:text-[#222222] cursor-pointer p-1"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 text-[12px] leading-[17px] text-[#6A6A6A]">
            <ShieldCheck className="w-4 h-4 text-[#222222] shrink-0 mt-0.5" />
            <span>
              {mode === "signup"
                ? "We'll email a 6-digit verification code to confirm your account and encrypt your password securely on the server."
                : "Signed sessions are protected with encrypted HTTP-only cookies and scrypt password verification."}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[48px] rounded-[10px] bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] text-white text-[15.5px] font-semibold cursor-pointer hover:opacity-95 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "signup"
              ? "Send 6-Digit Verification Code"
              : reason
                ? "Log In & Continue to 80% Deposit"
                : "Log In"}
          </button>
        </form>
        </div>
      )}
    </div>
  );
}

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
  const { user } = useAirbnbStore();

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
            {user ? "Your account" : "Log in or sign up"}
          </span>
        </div>

        <div className="p-6">
          <AuthFormPanel
            reason={reason}
            onAuthenticated={onAuthenticated}
            onClose={onClose}
          />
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
                  <span className="text-[14px] font-medium text-[#222222]">
                    {c.name}
                  </span>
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
            {
              label: "Home",
              icon: "/sites/airbnb/icons/nav-icon-0.webp",
              href: "/info/airbnb-your-home",
            },
            {
              label: "Experience",
              icon: "/sites/airbnb/icons/nav-icon-3.webp",
              href: "/info/airbnb-your-experience",
            },
            {
              label: "Service",
              icon: "/sites/airbnb/icons/nav-icon-2.webp",
              href: "/info/airbnb-your-service",
            },
          ].map((opt) => (
            <Link
              key={opt.label}
              href={opt.href}
              onClick={onClose}
              className="flex flex-col items-center justify-center gap-3 p-5 rounded-[16px] border border-[#DDDDDD] hover:border-[#222222] transition-colors"
            >
              <img src={opt.icon} alt="" className="w-14 h-14 object-contain" />
              <span className="text-[15px] font-semibold text-[#222222]">
                {opt.label}
              </span>
            </Link>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-[14px] bg-[#F7F7F7] px-4 py-3">
          <div className="text-[13px] text-[#6A6A6A]">
            It&apos;s easy to start hosting and earn extra income.
          </div>
          <img
            src={HOST_FIGURINE_ICON}
            alt=""
            className="w-10 h-10 object-contain shrink-0"
          />
        </div>
      </div>
    </div>
  );
}
