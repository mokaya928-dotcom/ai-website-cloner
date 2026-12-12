"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  DollarSign,
  ExternalLink,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AirbnbLogo } from "@/components/sites/airbnb/icons";
import type {
  BookingStatus,
  BusinessSettings,
  LeadStatus,
  StoredBooking,
  StoredLead,
} from "@/lib/airbnb/db";

interface AdminListingRow {
  id: string;
  title: string;
  city: string;
  state: string;
  priceUsd: number;
  image: string;
  active: boolean;
  isCustom: boolean;
  hasOverride: boolean;
}

interface AdminDashboardData {
  bookings: StoredBooking[];
  leads: StoredLead[];
  listings: AdminListingRow[];
  totalCatalogCount: number;
  settings: BusinessSettings;
  stats: {
    totalBookings: number;
    activeHolds: number;
    confirmedPaid: number;
    pendingDepositUsd: number;
    collectedRevenueUsd: number;
    totalLeads: number;
    newLeads: number;
  };
  health: {
    databaseMode: "kv" | "file";
    stripeConfigured: boolean;
    emailConfigured: boolean;
    emailProvider: string;
    customAdminPassword: boolean;
  };
}

type AdminTab = "bookings" | "leads" | "listings" | "channels";

function formatShortTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function AdminDashboardPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [customPasswordConfigured, setCustomPasswordConfigured] = useState(true);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("bookings");
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(
    null
  );

  // Payment instructions composer per booking
  const [openPayComposer, setOpenPayComposer] = useState<string | null>(null);
  const [customPayUrl, setCustomPayUrl] = useState("");
  const [customPayNote, setCustomPayNote] = useState("");
  const [busyCode, setBusyCode] = useState<string | null>(null);

  // Listing editor + Add Real Property state
  const [listingSearch, setListingSearch] = useState("");
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [titleDrafts, setTitleDrafts] = useState<Record<string, string>>({});
  const [newProp, setNewProp] = useState({
    title: "",
    city: "",
    state: "",
    priceUsd: "225",
    image: "/sites/airbnb/listings/us-0-0.webp",
    hostName: "HavenUSA Property Manager",
    guests: "4",
    bedrooms: "2",
    beds: "2",
    baths: "2",
    description: "",
  });

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<BusinessSettings | null>(
    null
  );

  const showToast = (kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/data", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as AdminDashboardData;
      setData(json);
      setSettingsDraft(json.settings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((res) => res.json())
      .then(
        (res: { authenticated?: boolean; customPasswordConfigured?: boolean }) => {
          setAuthenticated(Boolean(res.authenticated));
          setCustomPasswordConfigured(Boolean(res.customPasswordConfigured));
          setAuthChecked(true);
          if (res.authenticated) {
            void loadDashboard();
          }
        }
      )
      .catch(() => setAuthChecked(true));
  }, [loadDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        customPasswordConfigured?: boolean;
      };
      if (!res.ok || !json.ok) {
        setAuthError(json.error || "Invalid passcode.");
        return;
      }
      setAuthenticated(true);
      setCustomPasswordConfigured(Boolean(json.customPasswordConfigured));
      setPasswordInput("");
      await loadDashboard();
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  };

  const patchAdmin = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin/data", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      error?: string;
      emailSent?: boolean;
    };
    if (!res.ok) {
      throw new Error(json.error || "Action failed");
    }
    return json;
  };

  const handleBookingStatus = async (
    confirmationCode: string,
    status: BookingStatus,
    sendReceipt: boolean
  ) => {
    setBusyCode(confirmationCode);
    try {
      const res = await patchAdmin({
        action: "update_booking_status",
        confirmationCode,
        status,
        sendReceipt,
      });
      showToast(
        "ok",
        sendReceipt
          ? `Updated ${confirmationCode} to ${status}${res.emailSent ? " & emailed Paid Receipt!" : "."}`
          : `Updated ${confirmationCode} to ${status}.`
      );
      await loadDashboard();
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to update booking");
    } finally {
      setBusyCode(null);
    }
  };

  const handleGenerateStripeLink = async (confirmationCode: string) => {
    setBusyCode(confirmationCode);
    try {
      const res = await fetch("/api/payments/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmationCode, emailGuest: true }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        url?: string;
        emailed?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        showToast("err", json.error || "Could not generate Stripe link.");
        return;
      }
      showToast(
        "ok",
        `Stripe Checkout link generated for ${confirmationCode}${json.emailed ? " & emailed to guest!" : "."}`
      );
      await loadDashboard();
    } catch {
      showToast("err", "Network error generating Stripe link.");
    } finally {
      setBusyCode(null);
    }
  };

  const handleSendPaymentInstructions = async (confirmationCode: string) => {
    setBusyCode(confirmationCode);
    try {
      const res = await patchAdmin({
        action: "send_payment_instructions",
        confirmationCode,
        paymentUrl: customPayUrl.trim() || undefined,
        customInstructions: customPayNote.trim() || undefined,
      });
      showToast(
        res.emailSent ? "ok" : "err",
        res.emailSent
          ? `Payment instructions emailed for ${confirmationCode}!`
          : "Email credentials not configured or send failed."
      );
      setOpenPayComposer(null);
      setCustomPayUrl("");
      setCustomPayNote("");
      await loadDashboard();
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to email instructions");
    } finally {
      setBusyCode(null);
    }
  };

  const handleLeadStatusChange = async (leadId: string, status: LeadStatus) => {
    try {
      await patchAdmin({ action: "update_lead_status", leadId, status });
      showToast("ok", `Lead ${leadId} marked as ${status}.`);
      await loadDashboard();
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to update lead");
    }
  };

  const handleSaveListingRow = async (row: AdminListingRow, nextActive?: boolean) => {
    const parsedPrice = Number(priceDrafts[row.id] ?? row.priceUsd);
    const nextTitle = (titleDrafts[row.id] ?? row.title).trim();
    try {
      await patchAdmin({
        action: "update_listing",
        id: row.id,
        title: nextTitle || row.title,
        priceUsd: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : row.priceUsd,
        active: typeof nextActive === "boolean" ? nextActive : row.active,
      });
      showToast("ok", `Saved changes to "${nextTitle || row.title}".`);
      await loadDashboard();
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Could not save listing");
    }
  };

  const handleAddProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await patchAdmin({
        action: "add_custom_listing",
        title: newProp.title,
        city: newProp.city,
        state: newProp.state,
        priceUsd: Number(newProp.priceUsd) || 200,
        image: newProp.image,
        hostName: newProp.hostName,
        guests: Number(newProp.guests) || 4,
        bedrooms: Number(newProp.bedrooms) || 2,
        beds: Number(newProp.beds) || 2,
        baths: Number(newProp.baths) || 2,
        description: newProp.description,
      });
      showToast("ok", `Added real property "${newProp.title}"!`);
      setNewProp({
        ...newProp,
        title: "",
        city: "",
        state: "",
        description: "",
      });
      await loadDashboard();
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Could not add property");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    try {
      await patchAdmin({ action: "update_settings", settings: settingsDraft });
      showToast("ok", "Business channels & payment settings saved live!");
      await loadDashboard();
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to save settings");
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7F7] text-[#222222]">
        <div className="text-[14px] font-medium text-[#6A6A6A]">
          Loading HavenUSA Stays Admin...
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F7F7] px-4 text-[#222222]">
        <div className="w-full max-w-[420px] bg-white rounded-[20px] border border-[#E5E5E5] shadow-lg p-7 space-y-5">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-[#FF385C]">
              <AirbnbLogo className="w-[102px] h-[32px]" />
            </Link>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F7F8FA] text-[#484848] border border-[#E5E5E5]">
              <Lock className="w-3 h-3" />
              Admin Desk
            </span>
          </div>

          <div>
            <h1 className="text-[22px] font-bold tracking-tight">
              Property Manager Login
            </h1>
            <p className="text-[13px] text-[#6A6A6A] mt-1">
              Manage bookings, partial leads, Stripe payment links, real listings, and live support channels.
            </p>
          </div>

          {!customPasswordConfigured && (
            <div className="rounded-[12px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[12px] text-amber-900">
              <strong>Default setup passcode active:</strong>{" "}
              <code>haven2026</code>. Set <code>ADMIN_PASSWORD</code> in Vercel
              environment variables to lock this with your own private passcode.
            </div>
          )}

          <form onSubmit={(e) => void handleLogin(e)} className="space-y-3.5">
            <div>
              <label className="block text-[12px] font-semibold text-[#484848] mb-1">
                Admin Passcode
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter admin passcode"
                className="w-full h-11 px-3.5 rounded-[10px] border border-[#D4D4D4] text-[14px] focus:outline-none focus:border-[#222222]"
              />
            </div>

            {authError && (
              <div className="rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[12.5px] text-[#B91C1C]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full h-11 rounded-full bg-[#222222] hover:bg-black text-white text-[14px] font-semibold cursor-pointer disabled:opacity-60"
            >
              {loggingIn ? "Signing in..." : "Open Business Dashboard"}
            </button>
          </form>

          <div className="text-center">
            <Link
              href="/"
              className="text-[12.5px] text-[#6A6A6A] hover:text-[#222222] underline"
            >
              Back to HavenUSA Stays website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredListings = (data?.listings ?? []).filter((item) => {
    const q = listingSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#222222]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#EBEBEB]">
        <div className="max-w-[1280px] mx-auto px-5 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-[#FF385C]">
              <AirbnbLogo className="w-[96px] h-[30px]" />
            </Link>
            <span className="h-5 w-[1px] bg-[#E5E5E5]" />
            <span className="text-[14px] font-bold text-[#222222]">
              Business &amp; Booking Command Center
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#DDDDDD] hover:border-[#222222] text-[12.5px] font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#DDDDDD] hover:border-[#222222] text-[12.5px] font-semibold"
            >
              <span>View Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#222222] text-white text-[12.5px] font-semibold cursor-pointer hover:bg-black"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-5 py-7 space-y-6">
        {toast && (
          <div
            className={`rounded-[12px] px-4 py-3 text-[13.5px] font-medium flex items-center gap-2 border ${
              toast.kind === "ok"
                ? "bg-[#ECFDF5] border-[#BBF7D0] text-[#166534]"
                : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
            }`}
          >
            {toast.kind === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* System Health & Readiness Strip */}
        {data && (
          <div className="flex flex-wrap items-center gap-2 bg-white rounded-[14px] border border-[#E6E6EA] px-4 py-3 text-[12px]">
            <span className="font-bold text-[#222222] mr-1 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#137333]" />
              System Status:
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                data.health.databaseMode === "kv"
                  ? "bg-[#ECFDF5] text-[#137333] border-[#BBF7D0]"
                  : "bg-amber-50 text-amber-900 border-amber-200"
              }`}
            >
              DB:{" "}
              {data.health.databaseMode === "kv"
                ? "Persistent KV Connected"
                : "Local File (Add KV_REST_API_URL in Vercel for cloud DB)"}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                data.health.stripeConfigured
                  ? "bg-[#ECFDF5] text-[#137333] border-[#BBF7D0]"
                  : "bg-amber-50 text-amber-900 border-amber-200"
              }`}
            >
              Stripe:{" "}
              {data.health.stripeConfigured
                ? "Live Checkout Enabled"
                : "Add STRIPE_SECRET_KEY for 1-click links"}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                data.health.emailConfigured
                  ? "bg-[#ECFDF5] text-[#137333] border-[#BBF7D0]"
                  : "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
              }`}
            >
              Email: {data.health.emailProvider}
            </span>
          </div>
        )}

        {/* KPI Summary Cards */}
        {data && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-[16px] border border-[#E6E6EA] p-4">
              <div className="flex items-center justify-between text-[#6A6A6A] text-[12px] font-semibold">
                <span>Active 24h Holds</span>
                <CalendarCheck className="w-4 h-4 text-[#FF385C]" />
              </div>
              <div className="text-[26px] font-bold mt-1">
                {data.stats.activeHolds}
              </div>
              <div className="text-[12px] text-[#6A6A6A] mt-0.5">
                {data.stats.totalBookings} total reservations
              </div>
            </div>

            <div className="bg-white rounded-[16px] border border-[#E6E6EA] p-4">
              <div className="flex items-center justify-between text-[#6A6A6A] text-[12px] font-semibold">
                <span>Pending Deposits</span>
                <CreditCard className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-[26px] font-bold mt-1 text-amber-700">
                ${data.stats.pendingDepositUsd.toLocaleString()}
              </div>
              <div className="text-[12px] text-[#6A6A6A] mt-0.5">
                Ready to invoice guests
              </div>
            </div>

            <div className="bg-white rounded-[16px] border border-[#E6E6EA] p-4">
              <div className="flex items-center justify-between text-[#6A6A6A] text-[12px] font-semibold">
                <span>Collected Revenue</span>
                <DollarSign className="w-4 h-4 text-[#137333]" />
              </div>
              <div className="text-[26px] font-bold mt-1 text-[#137333]">
                ${data.stats.collectedRevenueUsd.toLocaleString()}
              </div>
              <div className="text-[12px] text-[#6A6A6A] mt-0.5">
                {data.stats.confirmedPaid} verified paid stay
                {data.stats.confirmedPaid === 1 ? "" : "s"}
              </div>
            </div>

            <div className="bg-white rounded-[16px] border border-[#E6E6EA] p-4">
              <div className="flex items-center justify-between text-[#6A6A6A] text-[12px] font-semibold">
                <span>Partial Leads &amp; Quotes</span>
                <Users className="w-4 h-4 text-[#2563EB]" />
              </div>
              <div className="text-[26px] font-bold mt-1 text-[#2563EB]">
                {data.stats.newLeads}
              </div>
              <div className="text-[12px] text-[#6A6A6A] mt-0.5">
                {data.stats.totalLeads} total captured contacts
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E6E6EA] pb-3">
          {[
            {
              id: "bookings" as const,
              label: `Bookings & Payments (${data?.bookings.length ?? 0})`,
              icon: CalendarCheck,
            },
            {
              id: "leads" as const,
              label: `Partial Leads & Quotes (${data?.leads.length ?? 0})`,
              icon: Users,
            },
            {
              id: "listings" as const,
              label: `Real Listings (${data?.totalCatalogCount ?? 0})`,
              icon: Building2,
            },
            {
              id: "channels" as const,
              label: "Channels & Bank Info",
              icon: Settings,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#222222] text-white"
                    : "bg-white border border-[#E0E0E0] text-[#484848] hover:border-[#222222]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: BOOKINGS & PAYMENTS */}
        {activeTab === "bookings" && data && (
          <div className="space-y-4">
            {data.bookings.length === 0 ? (
              <div className="bg-white rounded-[16px] border border-[#E6E6EA] p-12 text-center">
                <CalendarCheck className="w-10 h-10 text-[#FF385C] mx-auto mb-3" />
                <h2 className="text-[18px] font-semibold">
                  No bookings recorded yet
                </h2>
                <p className="text-[13.5px] text-[#6A6A6A] mt-1">
                  Every 24-hour hold placed on your site will appear here with the
                  guest&apos;s verified contact info, payment method, and 1-click
                  invoicing actions.
                </p>
              </div>
            ) : (
              data.bookings.map((b) => {
                const whatsappDigits = (b.guestPhone || "").replace(/\D/g, "");
                const isBusy = busyCode === b.confirmationCode;
                return (
                  <div
                    key={b.confirmationCode}
                    className="bg-white rounded-[16px] border border-[#E6E6EA] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-bold px-2.5 py-0.5 rounded-full bg-[#222222] text-white">
                            {b.confirmationCode}
                          </span>
                          <span
                            className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-full border ${
                              b.status === "deposit_paid" ||
                              b.status === "paid_in_full"
                                ? "bg-[#ECFDF5] text-[#137333] border-[#BBF7D0]"
                                : b.status === "cancelled"
                                  ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                                  : "bg-amber-50 text-amber-900 border-amber-200"
                            }`}
                          >
                            {b.statusLabel}
                          </span>
                          <span className="text-[12px] text-[#6A6A6A]">
                            {formatShortTimestamp(b.createdAt)}
                          </span>
                        </div>
                        <h3 className="text-[16px] font-bold mt-2">
                          {b.roomTitle} ·{" "}
                          <span className="font-normal text-[#6A6A6A]">
                            {b.city}
                          </span>
                        </h3>
                        <p className="text-[13px] text-[#484848] mt-0.5">
                          <strong>Dates:</strong> {b.checkInLabel} –{" "}
                          {b.checkOutLabel} ({b.nights} nights · {b.guests}{" "}
                          guests) · <strong>Method:</strong> {b.paymentMethod}
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="text-[18px] font-bold text-[#D70466]">
                          ${b.depositUsd.toLocaleString()} deposit ({b.depositPercent}
                          %)
                        </div>
                        <div className="text-[12.5px] text-[#6A6A6A]">
                          Total ${b.totalUsd.toLocaleString()} · Balance at
                          check-in ${b.balanceDueUsd.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {/* Guest Personal Contact Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 rounded-[12px] bg-[#F7F8FA] border border-[#EBEBEB] p-3 text-[12.5px]">
                      <div>
                        <span className="text-[#6A6A6A] block text-[11px]">
                          Guest Name
                        </span>
                        <strong>{b.guestName}</strong>
                      </div>
                      <div>
                        <span className="text-[#6A6A6A] block text-[11px]">
                          Email
                        </span>
                        <a
                          href={`mailto:${b.guestEmail}`}
                          className="font-semibold text-[#1574D8] hover:underline break-all"
                        >
                          {b.guestEmail}
                        </a>
                      </div>
                      <div>
                        <span className="text-[#6A6A6A] block text-[11px]">
                          Phone / WhatsApp
                        </span>
                        <strong>{b.guestPhone || "N/A"}</strong>
                      </div>
                      <div>
                        <span className="text-[#6A6A6A] block text-[11px]">
                          Home City &amp; Preferred Channel
                        </span>
                        <strong>
                          {b.guestLocation || "N/A"} · {b.preferredContact}
                        </strong>
                      </div>
                    </div>

                    {b.guestNotes && (
                      <div className="text-[12.5px] bg-[#FFFBEB] border border-[#FDE68A] rounded-[10px] px-3 py-2 text-[#78350F]">
                        <strong>Guest Note:</strong> {b.guestNotes}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {b.status === "held" && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleGenerateStripeLink(b.confirmationCode)
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#635BFF] hover:bg-[#5249F5] text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Create &amp; Email Stripe Link</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setOpenPayComposer(
                                openPayComposer === b.confirmationCode
                                  ? null
                                  : b.confirmationCode
                              );
                              setCustomPayUrl(b.stripePaymentUrl || "");
                              setCustomPayNote("");
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#222222] hover:bg-black text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Email Bank / Custom Link</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleBookingStatus(
                                b.confirmationCode,
                                "deposit_paid",
                                true
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#137333] hover:bg-[#0F5D29] text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Deposit Paid &amp; Send Receipt</span>
                          </button>
                        </>
                      )}

                      {b.status === "deposit_paid" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleBookingStatus(
                              b.confirmationCode,
                              "paid_in_full",
                              true
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#137333] text-white text-[12.5px] font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark 100% Paid in Full</span>
                        </button>
                      )}

                      {b.status !== "cancelled" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleBookingStatus(
                              b.confirmationCode,
                              "cancelled",
                              false
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] text-[12px] font-semibold cursor-pointer"
                        >
                          <span>Cancel &amp; Release Dates</span>
                        </button>
                      )}

                      {whatsappDigits && (
                        <a
                          href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                            `Hi ${b.guestName}, this is HavenUSA Stays regarding your reservation ${b.confirmationCode} for ${b.roomTitle} (${b.checkInLabel} – ${b.checkOutLabel}).`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] text-[#15803D] text-[12px] font-semibold"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>

                    {/* Inline Payment Instructions Composer */}
                    {openPayComposer === b.confirmationCode && (
                      <div className="rounded-[12px] bg-[#F7F8FA] border border-[#D4D4D4] p-4 space-y-3">
                        <div className="text-[13px] font-semibold">
                          Email Payment Link or Bank / Zelle Instructions to{" "}
                          {b.guestEmail}
                        </div>
                        <input
                          type="url"
                          value={customPayUrl}
                          onChange={(e) => setCustomPayUrl(e.target.value)}
                          placeholder="Optional Payment Link URL (Stripe, Square, PayPal invoice link...)"
                          className="w-full h-9 px-3 rounded-[9px] border border-[#D4D4D4] bg-white text-[13px]"
                        />
                        <textarea
                          rows={3}
                          value={customPayNote}
                          onChange={(e) => setCustomPayNote(e.target.value)}
                          placeholder="Optional Zelle, Cash App, or Bank ACH instructions (leave blank to auto-use your saved Channels & Bank Info)"
                          className="w-full px-3 py-2 rounded-[9px] border border-[#D4D4D4] bg-white text-[13px]"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleSendPaymentInstructions(
                                b.confirmationCode
                              )
                            }
                            className="px-4 py-2 rounded-full bg-[#E31C5F] text-white text-[12.5px] font-semibold cursor-pointer"
                          >
                            Send Payment Email Now
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenPayComposer(null)}
                            className="px-4 py-2 rounded-full border border-[#D4D4D4] text-[12.5px] font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: PARTIAL LEADS & QUOTES */}
        {activeTab === "leads" && data && (
          <div className="space-y-3">
            {data.leads.length === 0 ? (
              <div className="bg-white rounded-[16px] border border-[#E6E6EA] p-12 text-center">
                <Users className="w-10 h-10 text-[#2563EB] mx-auto mb-3" />
                <h2 className="text-[18px] font-semibold">No leads captured yet</h2>
                <p className="text-[13.5px] text-[#6A6A6A] mt-1">
                  Partial checkouts, quote/callback requests, and sign-up drop-offs
                  will automatically appear here for 1-click follow-up.
                </p>
              </div>
            ) : (
              data.leads.map((lead) => {
                const waDigits = (lead.guestPhone || "").replace(/\D/g, "");
                return (
                  <div
                    key={lead.id}
                    className="bg-white rounded-[16px] border border-[#E6E6EA] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#FFF0F3] text-[#D70466]">
                          {lead.kind.replace("_", " ")}
                        </span>
                        <span className="text-[12px] font-semibold text-[#222222]">
                          {lead.referenceId}
                        </span>
                        <span className="text-[12px] text-[#6A6A6A]">
                          {formatShortTimestamp(lead.createdAt)}
                        </span>
                      </div>
                      <div className="text-[15px] font-bold">
                        {lead.guestName}{" "}
                        {lead.guestLocation && (
                          <span className="font-normal text-[#6A6A6A]">
                            ({lead.guestLocation})
                          </span>
                        )}
                      </div>
                      <div className="text-[13px] text-[#484848] flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          <strong>Email:</strong> {lead.guestEmail || "N/A"}
                        </span>
                        <span>
                          <strong>Phone:</strong> {lead.guestPhone || "N/A"}
                        </span>
                        {lead.preferredContact && (
                          <span>
                            <strong>Prefers:</strong> {lead.preferredContact}
                          </span>
                        )}
                      </div>
                      {lead.roomTitle && (
                        <div className="text-[12.5px] text-[#6A6A6A]">
                          <strong>Listing:</strong> {lead.roomTitle}
                          {lead.checkInLabel
                            ? ` · ${lead.checkInLabel} – ${lead.checkOutLabel}`
                            : ""}
                          {lead.depositUsd
                            ? ` · Deposit $${lead.depositUsd.toLocaleString()}`
                            : ""}
                          {lead.paymentMethod ? ` · ${lead.paymentMethod}` : ""}
                        </div>
                      )}
                      {lead.notes && (
                        <div className="text-[12.5px] text-[#78350F] bg-[#FFFBEB] border border-[#FDE68A] rounded-[8px] px-2.5 py-1.5 mt-1">
                          Note: {lead.notes}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {lead.guestEmail && (
                        <a
                          href={`mailto:${lead.guestEmail}?subject=${encodeURIComponent(
                            `Following up on your HavenUSA Stays inquiry (${lead.referenceId})`
                          )}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DDDDDD] hover:border-[#222222] text-[12px] font-semibold"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email</span>
                        </a>
                      )}
                      {lead.guestPhone && (
                        <a
                          href={`tel:${lead.guestPhone}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DDDDDD] hover:border-[#222222] text-[12px] font-semibold"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call</span>
                        </a>
                      )}
                      {waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] text-[#15803D] text-[12px] font-semibold"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      <select
                        value={lead.status}
                        onChange={(e) =>
                          void handleLeadStatusChange(
                            lead.id,
                            e.target.value as LeadStatus
                          )
                        }
                        className="h-8 px-2.5 rounded-full border border-[#D4D4D4] text-[12px] font-semibold bg-white cursor-pointer"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="converted">Converted</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: REAL LISTINGS MANAGER */}
        {activeTab === "listings" && data && (
          <div className="space-y-6">
            {/* Add New Real Property Form */}
            <form
              onSubmit={(e) => void handleAddProperty(e)}
              className="bg-white rounded-[16px] border border-[#E6E6EA] p-5 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#FF385C]" />
                <h2 className="text-[16px] font-bold">Add a Real Property</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={newProp.title}
                  onChange={(e) =>
                    setNewProp({ ...newProp, title: e.target.value })
                  }
                  placeholder="Property Title *"
                  className="h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                />
                <input
                  type="text"
                  required
                  value={newProp.city}
                  onChange={(e) =>
                    setNewProp({ ...newProp, city: e.target.value })
                  }
                  placeholder="City (e.g. Miami) *"
                  className="h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                />
                <input
                  type="text"
                  value={newProp.state}
                  onChange={(e) =>
                    setNewProp({ ...newProp, state: e.target.value })
                  }
                  placeholder="State (e.g. FL)"
                  className="h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                />
                <input
                  type="number"
                  required
                  min={25}
                  value={newProp.priceUsd}
                  onChange={(e) =>
                    setNewProp({ ...newProp, priceUsd: e.target.value })
                  }
                  placeholder="Nightly USD *"
                  className="h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newProp.image}
                  onChange={(e) =>
                    setNewProp({ ...newProp, image: e.target.value })
                  }
                  placeholder="Photo URL (https://... or /sites/airbnb/listings/...)"
                  className="h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                />
                <input
                  type="text"
                  value={newProp.description}
                  onChange={(e) =>
                    setNewProp({ ...newProp, description: e.target.value })
                  }
                  placeholder="Short description & check-in notes"
                  className="h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#222222] hover:bg-black text-white text-[13px] font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Property to Catalog</span>
              </button>
            </form>

            {/* Edit Existing Listings */}
            <div className="bg-white rounded-[16px] border border-[#E6E6EA] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[16px] font-bold">
                  Edit Live Prices, Titles &amp; Availability
                </h2>
                <input
                  type="text"
                  value={listingSearch}
                  onChange={(e) => setListingSearch(e.target.value)}
                  placeholder="Filter by city, title, or ID..."
                  className="h-9 px-3 rounded-full border border-[#D4D4D4] text-[13px] w-full sm:w-[260px]"
                />
              </div>

              <div className="divide-y divide-[#EBEBEB]">
                {filteredListings.map((row) => (
                  <div
                    key={row.id}
                    className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={row.image}
                        alt={row.title}
                        className="w-12 h-12 rounded-[8px] object-cover shrink-0 bg-[#F2F2F2]"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <input
                          type="text"
                          value={titleDrafts[row.id] ?? row.title}
                          onChange={(e) =>
                            setTitleDrafts((prev) => ({
                              ...prev,
                              [row.id]: e.target.value,
                            }))
                          }
                          className="w-full h-8 px-2.5 rounded-[7px] border border-[#E0E0E0] text-[13px] font-semibold"
                        />
                        <div className="text-[11.5px] text-[#6A6A6A]">
                          ID: {row.id} · {row.city}
                          {row.state ? `, ${row.state}` : ""}
                          {row.isCustom ? " · Custom Real Listing" : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center border border-[#D4D4D4] rounded-[8px] px-2 h-9">
                        <span className="text-[12px] text-[#6A6A6A] mr-1">$</span>
                        <input
                          type="number"
                          min={20}
                          value={priceDrafts[row.id] ?? String(row.priceUsd)}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [row.id]: e.target.value,
                            }))
                          }
                          className="w-16 text-[13px] font-semibold focus:outline-none"
                        />
                        <span className="text-[11px] text-[#6A6A6A]">/nt</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleSaveListingRow(row)}
                        className="inline-flex items-center gap-1 px-3 h-9 rounded-[8px] bg-[#222222] text-white text-[12px] font-semibold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSaveListingRow(row, !row.active)}
                        className={`px-3 h-9 rounded-[8px] border text-[12px] font-semibold cursor-pointer ${
                          row.active
                            ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#137333]"
                            : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                        }`}
                      >
                        {row.active ? "Active" : "Paused"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CHANNELS & BANK PAYMENT SETTINGS */}
        {activeTab === "channels" && settingsDraft && (
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="bg-white rounded-[16px] border border-[#E6E6EA] p-6 space-y-5 max-w-[780px]"
          >
            <div>
              <h2 className="text-[18px] font-bold">
                Live Support Channels &amp; Business Payment Details
              </h2>
              <p className="text-[13px] text-[#6A6A6A] mt-0.5">
                Changes saved here sync automatically to your website&apos;s Live
                Support hub and your 1-click payment instruction emails.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-semibold mb-1">
                  Business Name
                </label>
                <input
                  type="text"
                  value={settingsDraft.businessName}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      businessName: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">
                  Public Support Email
                </label>
                <input
                  type="email"
                  value={settingsDraft.supportEmail}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      supportEmail: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">
                  Business WhatsApp Number (with country code)
                </label>
                <input
                  type="tel"
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      whatsappNumber: e.target.value,
                    })
                  }
                  placeholder="+15552345678"
                  className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">
                  Business Phone Number
                </label>
                <input
                  type="tel"
                  value={settingsDraft.supportPhone}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      supportPhone: e.target.value,
                    })
                  }
                  placeholder="+1 (555) 234-5678"
                  className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13.5px]"
                />
              </div>
            </div>

            <div className="p-4 rounded-[12px] bg-[#F7F8FA] border border-[#EBEBEB] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold">
                  Telegram Channel in Support Widget
                </span>
                <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.telegramEnabled}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        telegramEnabled: e.target.checked,
                      })
                    }
                  />
                  <span>Show Telegram</span>
                </label>
              </div>
              <input
                type="text"
                value={settingsDraft.telegramUsername}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    telegramUsername: e.target.value.replace(/^@/, ""),
                  })
                }
                placeholder="your_real_telegram_username"
                className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] bg-white text-[13.5px]"
              />
            </div>

            <div className="pt-2 border-t border-[#EBEBEB] space-y-3">
              <h3 className="text-[15px] font-bold">
                Default Business Payment Handles (used in 1-click payment emails)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">
                    Zelle Email / Phone
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.zelleHandle}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        zelleHandle: e.target.value,
                      })
                    }
                    placeholder="payments@yourdomain.com"
                    className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">
                    PayPal Business Email
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.paypalBusinessEmail}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        paypalBusinessEmail: e.target.value,
                      })
                    }
                    placeholder="billing@yourdomain.com"
                    className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">
                    Cash App $Cashtag
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.cashAppTag}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        cashAppTag: e.target.value,
                      })
                    }
                    placeholder="$HavenUSAStays"
                    className="w-full h-10 px-3 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">
                  Bank Transfer / Wire Instructions Note
                </label>
                <textarea
                  rows={2}
                  value={settingsDraft.bankWireNote}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      bankWireNote: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-[10px] border border-[#D4D4D4] text-[13px]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] text-white text-[14px] font-semibold cursor-pointer hover:opacity-95"
            >
              <Save className="w-4 h-4" />
              <span>Save Live Channels &amp; Payment Settings</span>
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
