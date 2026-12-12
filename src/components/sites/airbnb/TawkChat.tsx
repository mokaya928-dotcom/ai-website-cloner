"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Headphones,
  Home,
  Mail,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { CloseIcon } from "./icons";
import { useAirbnbStore } from "./AirbnbStoreProvider";
import type {
  AiChatResponse,
  ChatRecommendation,
} from "@/lib/airbnb/aiSupport";

interface TawkApi {
  onLoad?: () => void;
  onChatMinimized?: () => void;
  onChatEnded?: () => void;
  maximize?: () => void;
  minimize?: () => void;
  toggle?: () => void;
  hideWidget?: () => void;
  showWidget?: () => void;
  setAttributes?: (
    attributes: Record<string, string>,
    callback?: (error?: unknown) => void
  ) => void;
  addEvent?: (
    eventName: string,
    metadata?: Record<string, string>,
    callback?: (error?: unknown) => void
  ) => void;
}

declare global {
  interface Window {
    Tawk_API?: TawkApi;
    Tawk_LoadStart?: Date;
    openAirbnbLiveChat?: (prefillMessage?: string) => void;
  }
}

type WidgetTab = "home" | "chat" | "email";

interface ChatMessage {
  id: string;
  sender: "ai" | "guest";
  text: string;
  time: string;
  recommendations?: ChatRecommendation[];
  suggestHandoff?: boolean;
}

const DEFAULT_TAWK_PROPERTY_ID = "6b1c6dd61e9aa04404b587a7";
const DEFAULT_TAWK_WIDGET_ID = "1k9jgq4ej";

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() ||
  "support@usastays-concierge.com";
const TELEGRAM_USERNAME = (
  process.env.NEXT_PUBLIC_TELEGRAM_USERNAME?.trim() || "usastays_support"
).replace(/^@/, "");

function parseTawkConfig(): { propertyId: string; widgetId: string } | null {
  const rawProperty =
    process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID?.trim() || DEFAULT_TAWK_PROPERTY_ID;
  const rawWidget =
    process.env.NEXT_PUBLIC_TAWK_WIDGET_ID?.trim() || DEFAULT_TAWK_WIDGET_ID;

  if (!rawProperty) return null;

  const cleaned = rawProperty
    .replace(/^https?:\/\/embed\.tawk\.to\//i, "")
    .replace(/^\/+|\/+$/g, "");

  if (cleaned.includes("/")) {
    const [prop, wid] = cleaned.split("/");
    if (prop && wid) {
      return { propertyId: prop, widgetId: wid };
    }
  }

  return {
    propertyId: cleaned,
    widgetId: rawWidget || "default",
  };
}

const TAWK_CONFIG = parseTawkConfig();

const DEFAULT_QUICK_REPLIES = [
  "Stays in Miami",
  "Stays in New York",
  "Check-in & cancellation policy",
  "Talk to a live agent",
];

const HOME_HELP_TOPICS = [
  {
    title: "Find top USA stays by city",
    subtitle: "Search 224 Superhost homes across 28 US hubs",
    prompt: "Recommend top USA stays in Miami or New York",
  },
  {
    title: "Estimate total trip cost & discounts",
    subtitle: "Nightly rates, fees & 7+ night stays",
    prompt: "How much does a 3-night stay cost and are there discounts?",
  },
  {
    title: "Self check-in, parking & amenities",
    subtitle: "Smart lockbox times, Wi-Fi & pet policy",
    prompt: "Tell me about check-in times, parking, and amenities",
  },
  {
    title: "Free cancellation & HavenShield",
    subtitle: "48-hour flexible cancellation & booking protection",
    prompt: "What is your cancellation policy and HavenShield protection?",
  },
];

function TelegramGlyph({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M21.94 4.66c.29-1.22-.44-1.7-1.24-1.4L2.63 10.23c-1.23.48-1.22 1.18-.21 1.49l4.62 1.44 10.72-6.77c.51-.31.97-.14.59.19l-8.68 7.84-.33 4.86c.48 0 .69-.22.96-.48l2.31-2.25 4.8 3.55c.88.49 1.52.24 1.74-.82l3.79-14.62z" />
    </svg>
  );
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const segments = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <React.Fragment key={lineIdx}>
        {lineIdx > 0 && <br />}
        {segments.map((seg, segIdx) => {
          if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
            return (
              <strong key={segIdx} className="font-semibold">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={segIdx}>{seg}</React.Fragment>;
        })}
      </React.Fragment>
    );
  });
}

export function TawkChat() {
  const pathname = usePathname();
  const { user, currency, wishlistedIds, trips } = useAirbnbStore();

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<WidgetTab>("home");
  const [liveAgentOpen, setLiveAgentOpen] = useState(false);

  // Shared guest identity
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");

  // AI Chat state
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [handingOff, setHandingOff] = useState(false);
  const [quickReplies, setQuickReplies] = useState<string[]>(
    DEFAULT_QUICK_REPLIES
  );
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Hi! 👋 Welcome to **Customer Support**. I'm your AI booking concierge—ask me about any USA stay, pricing, dates, or check-in, or switch to **Live Agent**, **Email**, or **Telegram** anytime.",
      time: "Just now",
    },
  ]);

  // Direct Email Composer state
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailReceipt, setEmailReceipt] = useState<{
    referenceId: string;
    email: string;
  } | null>(null);

  const listEndRef = useRef<HTMLDivElement>(null);
  const msgSeqRef = useRef(1);
  const tawkReadyRef = useRef(false);
  const pendingHandoffRef = useRef<{
    name: string;
    email: string;
    summary: string;
    page: string;
  } | null>(null);

  const latestContextRef = useRef({
    pathname: pathname || "/",
    currencyCode: currency.code,
    wishlistedCount: String(wishlistedIds.size),
    tripsCount: String(trips.length),
    userName: user?.name || "",
    userEmail: user?.contact?.includes("@") ? user.contact : "",
  });

  useEffect(() => {
    latestContextRef.current = {
      pathname: pathname || "/",
      currencyCode: currency.code,
      wishlistedCount: String(wishlistedIds.size),
      tripsCount: String(trips.length),
      userName: user?.name || "",
      userEmail: user?.contact?.includes("@") ? user.contact : "",
    };
  }, [pathname, currency.code, wishlistedIds.size, trips.length, user]);

  // Live business channels synced from /admin settings
  const [liveChannels, setLiveChannels] = useState({
    supportEmail: SUPPORT_EMAIL,
    whatsappNumber: "",
    telegramUsername: TELEGRAM_USERNAME,
    telegramEnabled: true,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            supportEmail?: string;
            whatsappNumber?: string;
            telegramUsername?: string;
            telegramEnabled?: boolean;
          } | null
        ) => {
          if (!active || !data) return;
          setLiveChannels((prev) => ({
            supportEmail: data.supportEmail?.trim() || prev.supportEmail,
            whatsappNumber: data.whatsappNumber?.trim() || "",
            telegramUsername: (data.telegramUsername || "").replace(/^@/, ""),
            telegramEnabled:
              typeof data.telegramEnabled === "boolean"
                ? data.telegramEnabled
                : Boolean(data.telegramUsername),
          }));
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const effectiveName = guestName.trim() || user?.name || "";
  const effectiveEmail =
    guestEmail.trim() || (user?.contact?.includes("@") ? user.contact : "");

  const telegramHref = `https://t.me/${liveChannels.telegramUsername || TELEGRAM_USERNAME}?text=${encodeURIComponent(
    `Hi Customer Support! I'm browsing ${pathname || "/"} and would like help with a USA booking.`
  )}`;

  const cleanWhatsappDigits = liveChannels.whatsappNumber.replace(/\D/g, "");
  const whatsappHref = cleanWhatsappDigits
    ? `https://wa.me/${cleanWhatsappDigits}?text=${encodeURIComponent(
        `Hi! I'm browsing ${pathname || "/"} on HavenUSA Stays and would like help with a booking.`
      )}`
    : "";

  const mailtoHref = `mailto:${liveChannels.supportEmail}?subject=${encodeURIComponent(
    emailSubject.trim() || `Booking Inquiry (${pathname || "/"})`
  )}&body=${encodeURIComponent(
    emailBody.trim() ||
      `Hi Customer Support,\n\nI'm currently viewing ${pathname || "/"} and would love help with my stay.\n\nName: ${effectiveName || "(your name)"}\nDates & Guests: `
  )}`;

  const triggerTawkOpen = useCallback(
    (payload: {
      name: string;
      email: string;
      summary: string;
      page: string;
    }) => {
      const api = window.Tawk_API;
      if (!api) return;

      const attrs: Record<string, string> = {
        current_page: payload.page,
        currency: latestContextRef.current.currencyCode,
        wishlisted_stays: latestContextRef.current.wishlistedCount,
        booked_trips: latestContextRef.current.tripsCount,
        ai_summary: payload.summary.slice(0, 240),
      };
      if (payload.name) attrs.name = payload.name;
      if (payload.email) attrs.email = payload.email;

      api.setAttributes?.(attrs, () => {});
      api.addEvent?.(
        "ai-handoff",
        {
          page: payload.page,
          summary: payload.summary.slice(0, 240),
        },
        () => {}
      );

      api.showWidget?.();
      api.maximize?.();
      setOpen(false);
      setLiveAgentOpen(true);
    },
    []
  );

  // 1. Load Tawk.to silently in the background (hidden until visitor escalates to Live Agent)
  useEffect(() => {
    if (!TAWK_CONFIG) return;

    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    window.Tawk_API.onLoad = () => {
      tawkReadyRef.current = true;
      const api = window.Tawk_API;
      if (!api) return;

      const ctx = latestContextRef.current;
      const attrs: Record<string, string> = {
        current_page: ctx.pathname,
        currency: ctx.currencyCode,
        wishlisted_stays: ctx.wishlistedCount,
        booked_trips: ctx.tripsCount,
      };
      if (ctx.userName) attrs.name = ctx.userName;
      if (ctx.userEmail) attrs.email = ctx.userEmail;
      api.setAttributes?.(attrs, () => {});

      if (pendingHandoffRef.current) {
        const queued = pendingHandoffRef.current;
        pendingHandoffRef.current = null;
        triggerTawkOpen(queued);
      } else {
        api.hideWidget?.();
      }
    };

    window.Tawk_API.onChatMinimized = () => {
      window.Tawk_API?.hideWidget?.();
      setLiveAgentOpen(false);
    };

    window.Tawk_API.onChatEnded = () => {
      setLiveAgentOpen(false);
    };

    if (!document.getElementById("tawk-chat-script")) {
      const s1 = document.createElement("script");
      const s0 = document.getElementsByTagName("script")[0];
      s1.id = "tawk-chat-script";
      s1.async = true;
      s1.src = `https://embed.tawk.to/${TAWK_CONFIG.propertyId}/${TAWK_CONFIG.widgetId}`;
      s1.charset = "UTF-8";
      s1.setAttribute("crossorigin", "*");
      if (s0?.parentNode) {
        s0.parentNode.insertBefore(s1, s0);
      } else {
        document.head.appendChild(s1);
      }
    }
  }, [triggerTawkOpen]);

  // 2. Sync live browsing context to Tawk.to
  useEffect(() => {
    if (
      !TAWK_CONFIG ||
      !tawkReadyRef.current ||
      !window.Tawk_API?.setAttributes
    ) {
      return;
    }
    const attrs: Record<string, string> = {
      current_page: pathname || "/",
      currency: currency.code,
      wishlisted_stays: String(wishlistedIds.size),
      booked_trips: String(trips.length),
    };
    if (user?.name) attrs.name = user.name;
    if (user?.contact?.includes("@")) attrs.email = user.contact;
    window.Tawk_API.setAttributes(attrs, () => {});
  }, [pathname, currency.code, wishlistedIds.size, trips.length, user]);

  const sendMessage = useCallback(
    async (textToSend: string) => {
      const trimmed = textToSend.trim();
      if (!trimmed || sending) return;

      setActiveTab("chat");
      msgSeqRef.current += 1;
      const guestMsg: ChatMessage = {
        id: `g-${msgSeqRef.current}`,
        sender: "guest",
        text: trimmed,
        time: nowTimeLabel(),
      };

      const historySnapshot = messages.slice(-8).map((m) => ({
        sender: m.sender,
        text: m.text,
      }));

      setMessages((prev) => [...prev, guestMsg]);
      setInput("");
      setSending(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            pathname: latestContextRef.current.pathname,
            history: historySnapshot,
            guestName: guestName.trim() || latestContextRef.current.userName,
            guestEmail: guestEmail.trim() || latestContextRef.current.userEmail,
          }),
        });

        const data = (await res.json()) as Partial<AiChatResponse>;

        msgSeqRef.current += 1;
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${msgSeqRef.current}`,
            sender: "ai",
            text:
              data.reply ||
              "I'm here to help! Would you like to connect with a live agent, send a direct email, or continue on Telegram?",
            time: nowTimeLabel(),
            recommendations: data.recommendations ?? [],
            suggestHandoff: Boolean(data.suggestHandoff),
          },
        ]);

        if (Array.isArray(data.quickReplies) && data.quickReplies.length > 0) {
          setQuickReplies(data.quickReplies);
        }
      } catch {
        msgSeqRef.current += 1;
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${msgSeqRef.current}`,
            sender: "ai",
            text: "Our AI assistant had a quick hiccup — you can connect directly with a **Live Agent**, **Email us**, or **Chat on Telegram** below!",
            time: nowTimeLabel(),
            suggestHandoff: true,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [guestEmail, guestName, messages, sending]
  );

  // 3. Global trigger for "Message host" and "Chat with us before booking" buttons on /rooms/[id]
  useEffect(() => {
    window.openAirbnbLiveChat = (prefillMessage?: string) => {
      setLiveAgentOpen(false);
      window.Tawk_API?.hideWidget?.();
      setOpen(true);
      if (prefillMessage) {
        setActiveTab("chat");
        void sendMessage(prefillMessage);
      } else {
        setActiveTab("home");
      }
    };
    return () => {
      delete window.openAirbnbLiveChat;
    };
  }, [sendMessage]);

  useEffect(() => {
    if (open && activeTab === "chat") {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, activeTab, sending]);

  const handoffToLiveAgent = async () => {
    if (handingOff) return;
    setHandingOff(true);

    const finalName =
      guestName.trim() || latestContextRef.current.userName || "Website Guest";
    const finalEmail =
      guestEmail.trim() || latestContextRef.current.userEmail || "";
    const page = latestContextRef.current.pathname;

    const guestLines = messages
      .filter((m) => m.sender === "guest")
      .slice(-4)
      .map((m) => m.text);
    const summary =
      guestLines.length > 0
        ? `AI chat on ${page}: ${guestLines.join(" | ")}`
        : `Guest requested live Customer Support from ${page}`;

    try {
      await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: `Customer Support Live Handoff (${page})`,
          name: finalName,
          email: finalEmail,
          message: summary,
        }),
      });
    } catch {
      // Non-blocking
    }

    const payload = {
      name: finalName,
      email: finalEmail,
      summary,
      page,
    };

    if (TAWK_CONFIG && tawkReadyRef.current && window.Tawk_API) {
      triggerTawkOpen(payload);
    } else if (TAWK_CONFIG) {
      pendingHandoffRef.current = payload;
      setActiveTab("chat");
      msgSeqRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `handoff-${msgSeqRef.current}`,
          sender: "ai",
          text: "Connecting you to a live Customer Support agent right now — your live chat window will pop open in just a second!",
          time: nowTimeLabel(),
        },
      ]);
    }

    setHandingOff(false);
  };

  const submitDirectEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (emailSending || !emailBody.trim()) return;
    setEmailSending(true);

    const senderName = effectiveName || "Website Guest";
    const senderEmail = effectiveEmail;
    const subject =
      emailSubject.trim() || `Direct Email Inquiry (${pathname || "/"})`;

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: subject,
          name: senderName,
          email: senderEmail,
          message: emailBody.trim(),
        }),
      });
      const data = (await res.json()) as { referenceId?: string };

      // Also notify Tawk.to inbox so the host gets an immediate email notification
      if (tawkReadyRef.current && window.Tawk_API) {
        window.Tawk_API.setAttributes?.(
          {
            name: senderName,
            email: senderEmail,
            current_page: pathname || "/",
          },
          () => {}
        );
        window.Tawk_API.addEvent?.(
          "direct-email-inquiry",
          {
            subject: subject.slice(0, 100),
            message: emailBody.trim().slice(0, 220),
          },
          () => {}
        );
      }

      setEmailReceipt({
        referenceId: data.referenceId ?? "SUP-EMAIL",
        email: senderEmail,
      });
      setEmailBody("");
    } catch {
      setEmailReceipt({
        referenceId: "SUP-EMAIL",
        email: senderEmail,
      });
    } finally {
      setEmailSending(false);
    }
  };

  if (liveAgentOpen) {
    return null;
  }

  return (
    <>
      {/* Flagship Floating "Customer Support" Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Customer Support"
          className="group fixed bottom-[82px] min-[744px]:bottom-6 right-5 z-[650] inline-flex items-center gap-3 pl-3 pr-5 h-[56px] rounded-full bg-gradient-to-r from-[#FF385C] via-[#E61E4D] to-[#D70466] text-white shadow-[0_12px_32px_rgba(255,56,92,0.44),0_2px_8px_rgba(0,0,0,0.12)] hover:shadow-[0_16px_38px_rgba(255,56,92,0.54)] hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer ring-2 ring-white/90"
        >
          <span className="relative w-9 h-9 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-white" />
            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-85" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#22C55E] border-2 border-white" />
            </span>
          </span>
          <span className="flex flex-col items-start leading-none">
            <span className="text-[14px] font-semibold tracking-[-0.01em]">
              Customer Support
            </span>
            <span className="text-[11px] text-white/90 font-medium mt-0.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
              Online · Chat, Email & Telegram
            </span>
          </span>
        </button>
      )}

      {/* Premium Multi-Channel Customer Support Hub */}
      {open && (
        <div
          role="dialog"
          aria-label="Customer Support"
          className="fixed bottom-[82px] min-[744px]:bottom-6 right-4 sm:right-6 z-[700] w-[calc(100vw-24px)] max-w-[408px] h-[630px] max-h-[84vh] bg-white rounded-[24px] shadow-[0_20px_60px_rgba(0,0,0,0.28),0_0_0_1px_rgba(0,0,0,0.06)] flex flex-col overflow-hidden"
        >
          {/* ================= TAB 1: HOME CONCIERGE HUB ================= */}
          {activeTab === "home" && (
            <div className="flex-1 overflow-y-auto bg-[#F7F7F7]">
              {/* Luxury Gradient Hero Banner */}
              <div className="relative bg-gradient-to-br from-[#FF385C] via-[#E61E4D] to-[#BD1E59] text-white px-5 pt-5 pb-14">
                <div className="flex items-center justify-between">
                  {/* Overlapping Support Team Avatars */}
                  <div className="flex items-center gap-2.5">
                    <div className="flex -space-x-2">
                      <div className="w-9 h-9 rounded-full bg-white text-[#FF385C] border-2 border-[#FF385C] flex items-center justify-center shadow-sm">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="w-9 h-9 rounded-full bg-[#222222] text-white border-2 border-[#E61E4D] flex items-center justify-center text-[12px] font-bold shadow-sm">
                        CS
                      </div>
                      <div className="w-9 h-9 rounded-full bg-[#229ED9] text-white border-2 border-[#BD1E59] flex items-center justify-center shadow-sm">
                        <TelegramGlyph className="w-4 h-4" />
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/18 backdrop-blur-xs text-[11px] font-semibold">
                      <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse" />
                      Active now
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close Customer Support"
                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <CloseIcon className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>

                <div className="mt-5">
                  <p className="text-[12px] uppercase tracking-[0.08em] text-white/80 font-semibold">
                    Customer Support
                  </p>
                  <h2 className="text-[22px] font-bold leading-[1.2] tracking-[-0.02em] mt-1">
                    Hi {effectiveName ? effectiveName.split(" ")[0] : "there"}{" "}
                    👋
                    <br />
                    How can we help you book?
                  </h2>
                  <p className="text-[12.5px] text-white/90 mt-1.5">
                    Start with our AI concierge or jump straight to Live Chat,
                    Email, or Telegram.
                  </p>
                </div>
              </div>

              {/* Overlapping Channel Selection Cards */}
              <div className="px-4 -mt-9 pb-5 space-y-3">
                <div className="bg-white rounded-[18px] p-2 shadow-[0_8px_28px_rgba(0,0,0,0.09)] border border-[#EBEBEB] space-y-1.5">
                  {/* Option 1: Continue Chat Here (AI First -> Live Agent) */}
                  <button
                    type="button"
                    onClick={() => setActiveTab("chat")}
                    className="w-full text-left flex items-center gap-3 p-3 rounded-[14px] bg-gradient-to-r from-[#FFF0F3] to-white hover:from-[#FFE4EA] border border-[#FFD4DD] transition-all cursor-pointer group"
                  >
                    <div className="relative w-11 h-11 rounded-[12px] bg-[#FF385C] text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Sparkles className="w-5 h-5" />
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold text-[#222222]">
                          Continue to Chat Here
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-[#FF385C]/12 text-[#D70466]">
                          AI + Live
                        </span>
                      </div>
                      <p className="text-[12px] text-[#6A6A6A] mt-0.5 truncate">
                        Instant AI answers · 1-click live agent handoff
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#FF385C] group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>

                  {/* Option 2: Chat Directly via Email */}
                  <button
                    type="button"
                    onClick={() => {
                      setEmailReceipt(null);
                      setActiveTab("email");
                    }}
                    className="w-full text-left flex items-center gap-3 p-3 rounded-[14px] hover:bg-[#F7F7F7] transition-colors cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-[12px] bg-[#222222] text-white flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[14px] font-semibold text-[#222222]">
                        Chat via Email Directly
                      </div>
                      <p className="text-[12px] text-[#6A6A6A] mt-0.5 truncate">
                        Message our inbox & reply straight from your email
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#6A6A6A] group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>

                  {/* Option 3: Chat on WhatsApp (shown when configured in /admin) */}
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full text-left flex items-center gap-3 p-3 rounded-[14px] hover:bg-[#ECFDF5] transition-colors cursor-pointer group"
                    >
                      <div className="w-11 h-11 rounded-[12px] bg-[#25D366] text-white flex items-center justify-center shrink-0">
                        <MessageCircle className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[14px] font-semibold text-[#222222]">
                            Chat on WhatsApp
                          </span>
                          <span className="text-[11px] text-[#15803D] font-medium">
                            Direct Desk
                          </span>
                        </div>
                        <p className="text-[12px] text-[#6A6A6A] mt-0.5 truncate">
                          Instant WhatsApp chat with our Property Manager
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[#15803D] group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </a>
                  )}

                  {/* Option 4: Chat on Telegram (toggled & configured in /admin) */}
                  {liveChannels.telegramEnabled &&
                    (liveChannels.telegramUsername || TELEGRAM_USERNAME) && (
                      <a
                        href={telegramHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full text-left flex items-center gap-3 p-3 rounded-[14px] hover:bg-[#F0F9FF] transition-colors cursor-pointer group"
                      >
                        <div className="w-11 h-11 rounded-[12px] bg-[#229ED9] text-white flex items-center justify-center shrink-0">
                          <TelegramGlyph className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[14px] font-semibold text-[#222222]">
                              Chat on Telegram
                            </span>
                            <span className="text-[11px] text-[#229ED9] font-medium">
                              @{liveChannels.telegramUsername || TELEGRAM_USERNAME}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#6A6A6A] mt-0.5 truncate">
                            Fast mobile chat directly with our booking team
                          </p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-[#229ED9] group-hover:translate-x-0.5 transition-transform shrink-0" />
                      </a>
                    )}
                </div>

                {/* Live Agent Direct Express Card */}
                <button
                  type="button"
                  onClick={() => void handoffToLiveAgent()}
                  disabled={handingOff}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-[16px] bg-white border border-[#EBEBEB] hover:border-[#222222] shadow-xs transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22C55E]" />
                    </span>
                    <span className="text-[13px] font-semibold text-[#222222]">
                      {handingOff
                        ? "Connecting to live agent..."
                        : "Speak to a Live Agent now"}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF385C]">
                    <Headphones className="w-3.5 h-3.5" />
                    Connect
                  </span>
                </button>

                {/* Instant AI Help Topics */}
                <div className="bg-white rounded-[18px] p-3.5 border border-[#EBEBEB] shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#6A6A6A]">
                      Instant AI Help Topics
                    </span>
                    <span className="text-[11px] font-medium text-[#FF385C]">
                      Replies in 1s
                    </span>
                  </div>
                  <div className="divide-y divide-[#F2F2F2]">
                    {HOME_HELP_TOPICS.map((topic) => (
                      <button
                        key={topic.title}
                        type="button"
                        onClick={() => void sendMessage(topic.prompt)}
                        className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:text-[#FF385C] transition-colors cursor-pointer group"
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#222222] group-hover:text-[#FF385C] truncate">
                            {topic.title}
                          </div>
                          <div className="text-[11.5px] text-[#6A6A6A] truncate">
                            {topic.subtitle}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#B0B0B0] group-hover:text-[#FF385C] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Trust Footer Pill */}
                <div className="flex items-center justify-center gap-1.5 text-[11.5px] text-[#6A6A6A] pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
                  <span>Protected by HavenShield · 24/7 USA Booking Support</span>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: AI-FIRST LIVE CHAT ================= */}
          {activeTab === "chat" && (
            <>
              {/* Chat Header */}
              <div className="bg-gradient-to-r from-[#FF385C] to-[#D70466] text-white px-3.5 py-3 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab("home")}
                    aria-label="Back to Customer Support home"
                    className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 text-white" />
                  </button>
                  <div className="relative w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-white" />
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 border-[#FF385C]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold leading-tight truncate">
                      Customer Support
                    </div>
                    <div className="text-[11px] text-white/90 flex items-center gap-1.5 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] shrink-0" />
                      <span className="truncate">
                        AI Concierge · Live agent online
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handoffToLiveAgent()}
                    disabled={handingOff}
                    title="Connect to a live human agent"
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-white/20 hover:bg-white/30 text-[11.5px] font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>Live agent</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close Customer Support"
                    className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <CloseIcon className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>
              </div>

              {/* Quick Channel Switcher Bar inside Chat */}
              <div className="bg-white border-b border-[#EBEBEB] px-3 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
                <span className="text-[11px] font-semibold text-[#6A6A6A] shrink-0 mr-0.5">
                  Switch:
                </span>
                <button
                  type="button"
                  onClick={() => void handoffToLiveAgent()}
                  disabled={handingOff}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF0F3] hover:bg-[#FFE0E8] text-[#D70466] text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  <Headphones className="w-3 h-3" />
                  Live Agent
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailReceipt(null);
                    setActiveTab("email");
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F2F2F2] hover:bg-[#E5E5E5] text-[#222222] text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  <Mail className="w-3 h-3" />
                  Direct Email
                </button>
                <a
                  href={telegramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8F6FD] hover:bg-[#D5EEFA] text-[#1782B6] text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  <TelegramGlyph className="w-3 h-3" />
                  Telegram
                </a>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#FAFAFA]">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === "guest" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] px-3.5 py-2.5 rounded-[16px] text-[13.5px] leading-[20px] ${
                        m.sender === "guest"
                          ? "bg-[#222222] text-white rounded-br-[4px]"
                          : "bg-white text-[#222222] border border-[#EBEBEB] rounded-bl-[4px] shadow-xs"
                      }`}
                    >
                      {renderFormattedText(m.text)}
                    </div>

                    {/* Clickable Listing Cards from AI */}
                    {m.recommendations && m.recommendations.length > 0 && (
                      <div className="mt-2 w-full max-w-[94%] space-y-1.5">
                        {m.recommendations.map((rec) => (
                          <Link
                            key={rec.id}
                            href={rec.href}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-2.5 p-2 rounded-[12px] bg-white border border-[#EBEBEB] hover:border-[#222222] transition-colors shadow-xs"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={rec.image}
                              alt={rec.title}
                              className="w-12 h-12 rounded-[8px] object-cover shrink-0 bg-[#F2F2F2]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[12.5px] font-semibold text-[#222222] truncate">
                                {rec.title}
                              </div>
                              <div className="text-[11.5px] text-[#6A6A6A] flex items-center gap-2 mt-0.5">
                                <span className="font-semibold text-[#222222]">
                                  ${rec.priceUsd}/night
                                </span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-0.5 text-[#222222] font-medium">
                                  <Star className="w-3 h-3 fill-[#222222] text-[#222222]" />
                                  {rec.rating}
                                </span>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Multi-Channel Escalation Strip on Handoff */}
                    {m.suggestHandoff && (
                      <div className="mt-2 flex flex-wrap gap-1.5 max-w-[95%]">
                        <button
                          type="button"
                          onClick={() => void handoffToLiveAgent()}
                          disabled={handingOff}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FF385C] hover:bg-[#E00B41] text-white text-[12px] font-semibold shadow-sm transition-colors cursor-pointer"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
                          <Headphones className="w-3.5 h-3.5" />
                          <span>
                            {handingOff ? "Connecting..." : "Live Agent"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEmailReceipt(null);
                            setActiveTab("email");
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#222222] hover:bg-black text-white text-[12px] font-semibold transition-colors cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email Directly</span>
                        </button>
                        <a
                          href={telegramHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#229ED9] hover:bg-[#1B89BF] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                        >
                          <TelegramGlyph className="w-3.5 h-3.5" />
                          <span>Telegram</span>
                        </a>
                      </div>
                    )}

                    <span className="text-[10.5px] text-[#6A6A6A] mt-1 px-1">
                      {m.sender === "ai" ? `AI Concierge · ${m.time}` : m.time}
                    </span>
                  </div>
                ))}

                {/* Typing Indicator */}
                {sending && (
                  <div className="flex items-start">
                    <div className="px-3.5 py-2.5 rounded-[16px] rounded-bl-[4px] bg-white border border-[#EBEBEB] text-[12.5px] text-[#6A6A6A] flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] animate-bounce [animation-delay:120ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] animate-bounce [animation-delay:240ms]" />
                      <span className="ml-1">Customer Support is typing…</span>
                    </div>
                  </div>
                )}

                {/* Quick Reply Chips */}
                {!sending && quickReplies.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {quickReplies.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          if (/live agent/i.test(q)) {
                            void handoffToLiveAgent();
                          } else {
                            void sendMessage(q);
                          }
                        }}
                        className="text-left text-[12px] font-medium text-[#222222] bg-white hover:bg-[#F2F2F2] border border-[#DDDDDD] rounded-full px-3 py-1.5 transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                <div ref={listEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
                className="border-t border-[#EBEBEB] bg-white px-3 py-2.5 shrink-0"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask Customer Support anything..."
                    className="flex-1 h-10 px-3.5 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] text-[13.5px] text-[#222222] placeholder:text-[#6A6A6A] focus:outline-none focus:border-[#222222]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label="Send message"
                    className="w-10 h-10 rounded-full bg-[#FF385C] hover:bg-[#E00B41] disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </>
          )}

          {/* ================= TAB 3: DIRECT EMAIL & CHANNELS ================= */}
          {activeTab === "email" && (
            <>
              <div className="bg-gradient-to-r from-[#222222] to-[#3A3A3A] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab("home")}
                    aria-label="Back to Customer Support home"
                    className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 text-white" />
                  </button>
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold leading-tight truncate">
                      Email Customer Support
                    </div>
                    <div className="text-[11.5px] text-white/80 truncate mt-0.5">
                      Direct reply straight to your inbox
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Customer Support"
                  className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                >
                  <CloseIcon className="w-3.5 h-3.5 text-white" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 bg-[#FAFAFA] space-y-3">
                {emailReceipt ? (
                  <div className="bg-white rounded-[18px] p-5 border border-[#EBEBEB] shadow-xs text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#16A34A] flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-[16px] font-bold text-[#222222]">
                        Message Sent to Our Inbox!
                      </h3>
                      <p className="text-[13px] text-[#6A6A6A] mt-1">
                        Reference{" "}
                        <span className="font-semibold text-[#222222]">
                          {emailReceipt.referenceId}
                        </span>
                        . Our Customer Support team will reply directly to{" "}
                        <span className="font-semibold text-[#222222]">
                          {emailReceipt.email}
                        </span>
                        .
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEmailReceipt(null)}
                        className="w-full h-10 rounded-[12px] bg-[#222222] hover:bg-black text-white text-[13px] font-semibold cursor-pointer"
                      >
                        Send Another Email
                      </button>
                      <button
                        type="button"
                        onClick={() => void handoffToLiveAgent()}
                        className="w-full h-10 rounded-[12px] bg-[#FFF0F3] hover:bg-[#FFE0E8] text-[#D70466] text-[13px] font-semibold cursor-pointer"
                      >
                        Need an instant answer? Open Live Chat
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => void submitDirectEmail(e)}
                    className="bg-white rounded-[18px] p-4 border border-[#EBEBEB] shadow-xs space-y-3"
                  >
                    <div className="flex items-center gap-2.5 pb-2 border-b border-[#F2F2F2]">
                      <img
                        src="/sites/airbnb/email/business-avatar.png"
                        alt="HavenUSA Stays"
                        className="w-9 h-9 rounded-full shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13.5px] font-semibold text-[#222222] truncate">
                            Property Manager Desk
                          </span>
                          <img
                            src="/sites/airbnb/email/verified-badge.png"
                            alt="Verified Business"
                            className="w-4 h-4 shrink-0"
                          />
                        </div>
                        <p className="text-[11px] font-medium text-[#1574D8]">
                          Verified Business · Direct Manager Support
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6A6A6A] mb-1">
                          Your Name
                        </label>
                        <input
                          type="text"
                          required
                          value={guestName || user?.name || ""}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Alex Morgan"
                          className="w-full h-9 px-3 rounded-[10px] border border-[#DDDDDD] text-[13px] text-[#222222] focus:outline-none focus:border-[#222222]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6A6A6A] mb-1">
                          Your Email
                        </label>
                        <input
                          type="email"
                          required
                          value={
                            guestEmail ||
                            (user?.contact?.includes("@") ? user.contact : "")
                          }
                          onChange={(e) => setGuestEmail(e.target.value)}
                          placeholder="you@email.com"
                          className="w-full h-9 px-3 rounded-[10px] border border-[#DDDDDD] text-[13px] text-[#222222] focus:outline-none focus:border-[#222222]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#6A6A6A] mb-1">
                        Subject / Listing
                      </label>
                      <input
                        type="text"
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        placeholder={`Question about ${pathname || "USA stays"}`}
                        className="w-full h-9 px-3 rounded-[10px] border border-[#DDDDDD] text-[13px] text-[#222222] focus:outline-none focus:border-[#222222]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#6A6A6A] mb-1">
                        Message
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={emailBody}
                        onChange={(e) => setEmailBody(e.target.value)}
                        placeholder="Share your travel dates, guest count, or questions..."
                        className="w-full p-3 rounded-[10px] border border-[#DDDDDD] text-[13px] text-[#222222] resize-none focus:outline-none focus:border-[#222222]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={emailSending || !emailBody.trim()}
                      className="w-full h-10 rounded-[12px] bg-[#FF385C] hover:bg-[#E00B41] disabled:opacity-45 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      <span>
                        {emailSending
                          ? "Sending..."
                          : "Message Property Manager"}
                      </span>
                    </button>

                    <a
                      href={mailtoHref}
                      className="w-full h-9 rounded-[10px] bg-[#F7F7F7] hover:bg-[#EFEFEF] border border-[#EBEBEB] text-[#222222] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open in Email App · Property Manager</span>
                    </a>
                  </form>
                )}

                {/* Quick Alternative Channels */}
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={telegramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 h-11 rounded-[14px] bg-[#229ED9] hover:bg-[#1B89BF] text-white text-[12.5px] font-semibold shadow-xs transition-colors"
                  >
                    <TelegramGlyph className="w-4 h-4" />
                    <span>Telegram Chat</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handoffToLiveAgent()}
                    disabled={handingOff}
                    className="flex items-center justify-center gap-2 h-11 rounded-[14px] bg-white hover:bg-[#F7F7F7] border border-[#DDDDDD] text-[#222222] text-[12.5px] font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <Headphones className="w-4 h-4 text-[#FF385C]" />
                    <span>Live Agent</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ================= PERSISTENT BOTTOM TAB BAR ================= */}
          <div className="bg-white border-t border-[#EBEBEB] grid grid-cols-3 px-2 py-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("home")}
              className={`flex flex-col items-center justify-center py-1 rounded-[12px] transition-colors cursor-pointer ${
                activeTab === "home"
                  ? "text-[#FF385C] bg-[#FFF0F3]"
                  : "text-[#6A6A6A] hover:text-[#222222]"
              }`}
            >
              <Home className="w-4 h-4" />
              <span className="text-[11px] font-semibold mt-0.5">Home</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("chat")}
              className={`flex flex-col items-center justify-center py-1 rounded-[12px] transition-colors cursor-pointer ${
                activeTab === "chat"
                  ? "text-[#FF385C] bg-[#FFF0F3]"
                  : "text-[#6A6A6A] hover:text-[#222222]"
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span className="text-[11px] font-semibold mt-0.5">Chat</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmailReceipt(null);
                setActiveTab("email");
              }}
              className={`flex flex-col items-center justify-center py-1 rounded-[12px] transition-colors cursor-pointer ${
                activeTab === "email"
                  ? "text-[#FF385C] bg-[#FFF0F3]"
                  : "text-[#6A6A6A] hover:text-[#222222]"
              }`}
            >
              <Mail className="w-4 h-4" />
              <span className="text-[11px] font-semibold mt-0.5">Email</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
