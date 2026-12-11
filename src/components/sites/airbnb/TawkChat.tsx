"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Send } from "lucide-react";
import { CloseIcon } from "./icons";
import { useAirbnbStore } from "./AirbnbStoreProvider";

interface TawkApi {
  onLoad?: () => void;
  maximize?: () => void;
  toggle?: () => void;
  setAttributes?: (
    attributes: Record<string, string>,
    callback?: (error?: unknown) => void
  ) => void;
  addEvent?: (
    eventName: string,
    metadata?: Record<string, string>,
    callback?: (error?: unknown) => void
  ) => void;
  visitor?: {
    name?: string;
    email?: string;
  };
}

declare global {
  interface Window {
    Tawk_API?: TawkApi;
    Tawk_LoadStart?: Date;
    openAirbnbLiveChat?: (prefillMessage?: string) => void;
  }
}

interface ChatMessage {
  id: string;
  sender: "agent" | "guest";
  text: string;
  time: string;
}

const DEFAULT_TAWK_PROPERTY_ID = "6b1c6dd61e9aa04404b587a7";
const DEFAULT_TAWK_WIDGET_ID = "1k9jgq4ej";

function parseTawkConfig(): { propertyId: string; widgetId: string } | null {
  const rawProperty =
    process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID?.trim() || DEFAULT_TAWK_PROPERTY_ID;
  const rawWidget =
    process.env.NEXT_PUBLIC_TAWK_WIDGET_ID?.trim() || DEFAULT_TAWK_WIDGET_ID;

  if (!rawProperty) return null;

  // Support pasting the full embed URL, "propertyId/widgetId", or separate env vars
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

const QUICK_PROMPTS = [
  "Is this listing available for my dates?",
  "Can I ask about check-in or parking?",
  "I need help completing my booking",
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function TawkChat() {
  const pathname = usePathname();
  const { user, currency, wishlistedIds, trips } = useAirbnbStore();

  // Fallback interactive Airbnb chat drawer (active until NEXT_PUBLIC_TAWK_PROPERTY_ID is set)
  const [open, setOpen] = useState(false);
  const [guestEmail, setGuestEmail] = useState("");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "agent",
      text: "Hi there! I'm online now and happy to help you find or book a USA stay. What are you looking for?",
      time: "Just now",
    },
  ]);

  const listEndRef = useRef<HTMLDivElement>(null);
  const msgSeqRef = useRef(1);
  const tawkReadyRef = useRef(false);
  const pendingOpenRef = useRef<string | null>(null);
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

  // 1. Load official Tawk.to script whenever NEXT_PUBLIC_TAWK_PROPERTY_ID is configured
  useEffect(() => {
    if (!TAWK_CONFIG) return;

    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    const syncAttributes = () => {
      const api = window.Tawk_API;
      if (!api?.setAttributes) return;
      const ctx = latestContextRef.current;
      const attrs: Record<string, string> = {
        current_page: ctx.pathname,
        currency: ctx.currencyCode,
        wishlisted_stays: ctx.wishlistedCount,
        booked_trips: ctx.tripsCount,
      };
      if (ctx.userName) attrs.name = ctx.userName;
      if (ctx.userEmail) attrs.email = ctx.userEmail;
      api.setAttributes(attrs, () => {});
    };

    window.Tawk_API.onLoad = () => {
      tawkReadyRef.current = true;
      syncAttributes();
      if (pendingOpenRef.current !== null) {
        const queued = pendingOpenRef.current;
        pendingOpenRef.current = null;
        if (queued && window.Tawk_API?.addEvent) {
          window.Tawk_API.addEvent(
            "booking-inquiry",
            {
              inquiry: queued.slice(0, 240),
              page: latestContextRef.current.pathname,
            },
            () => {}
          );
        }
        window.Tawk_API?.maximize?.();
      }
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
  }, []);

  // 2. Keep Tawk.to synced with live visitor context as they browse listings
  useEffect(() => {
    if (!TAWK_CONFIG || !tawkReadyRef.current || !window.Tawk_API?.setAttributes) {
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

  // 3. Expose global trigger so "Message host" / "Chat with us before booking" opens chat directly
  useEffect(() => {
    window.openAirbnbLiveChat = (prefillMessage?: string) => {
      if (TAWK_CONFIG && window.Tawk_API) {
        if (!tawkReadyRef.current) {
          pendingOpenRef.current = prefillMessage ?? "";
          return;
        }
        if (prefillMessage && window.Tawk_API.addEvent) {
          window.Tawk_API.addEvent(
            "booking-inquiry",
            {
              inquiry: prefillMessage.slice(0, 240),
              page: latestContextRef.current.pathname,
            },
            () => {}
          );
        }
        if (window.Tawk_API.maximize) {
          window.Tawk_API.maximize();
        } else if (window.Tawk_API.toggle) {
          window.Tawk_API.toggle();
        }
      } else {
        setOpen(true);
        if (prefillMessage) {
          setInput(prefillMessage);
        }
      }
    };
    return () => {
      delete window.openAirbnbLiveChat;
    };
  }, []);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  // When Tawk.to Property ID is active, Tawk.to renders its own native floating launcher + Online indicator
  if (TAWK_CONFIG) {
    return null;
  }

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    msgSeqRef.current += 1;
    const guestMsg: ChatMessage = {
      id: `g-${msgSeqRef.current}`,
      sender: "guest",
      text: trimmed,
      time: nowTimeLabel(),
    };
    setMessages((prev) => [...prev, guestMsg]);
    setInput("");
    setSending(true);

    try {
      const emailToUse =
        guestEmail.trim() ||
        (user?.contact && user.contact.includes("@")
          ? user.contact
          : "guest@booking-chat.local");

      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: `Live Booking Chat (${pathname || "/"})`,
          name: user?.name || "Website Visitor",
          email: emailToUse,
          message: trimmed,
        }),
      });
      const data = (await res.json()) as { referenceId?: string };

      msgSeqRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${msgSeqRef.current}`,
          sender: "agent",
          text: `Thanks! Your message has been logged (${data.referenceId ?? "CHAT"}). Once your Tawk.to Property & Widget ID are set in Vercel, live replies go straight to this chat and your email/mobile app.`,
          time: nowTimeLabel(),
        },
      ]);
    } catch {
      msgSeqRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${msgSeqRef.current}`,
          sender: "agent",
          text: "Couldn't reach the server right now. Please try again in a moment.",
          time: nowTimeLabel(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating Live Chat Launcher with Green "Active" Dot */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open live booking chat"
          className="fixed bottom-[82px] min-[744px]:bottom-6 right-5 z-[650] inline-flex items-center gap-2.5 pl-4 pr-5 h-[52px] rounded-full bg-[#FF385C] hover:bg-[#E00B41] text-white shadow-[0_8px_24px_rgba(255,56,92,0.42)] hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer"
        >
          <span className="relative flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-80" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22C55E] border border-white" />
            </span>
          </span>
          <span className="text-[14px] font-semibold">Chat · Active</span>
        </button>
      )}

      {/* Live Booking Chat Window */}
      {open && (
        <div
          role="dialog"
          aria-label="Live booking chat"
          className="fixed bottom-[82px] min-[744px]:bottom-6 right-4 sm:right-6 z-[700] w-[calc(100vw-32px)] max-w-[372px] h-[520px] max-h-[75vh] bg-white rounded-[20px] shadow-[0_12px_40px_rgba(0,0,0,0.22),0_0_0_1px_rgba(0,0,0,0.06)] flex flex-col overflow-hidden"
        >
          {/* Header with Green Active Status */}
          <div className="bg-gradient-to-r from-[#FF385C] to-[#D70466] text-white px-5 py-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-semibold text-[16px]">
                H
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-[#FF385C]" />
              </div>
              <div>
                <div className="text-[15px] font-semibold leading-tight">
                  Booking Support
                </div>
                <div className="text-[12px] text-white/90 flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
                  <span>Active now · Live chat</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
            >
              <CloseIcon className="w-3.5 h-3.5 text-white" />
            </button>
          </div>

          {/* Messages List */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#FAFAFA]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === "guest" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-[16px] text-[14px] leading-[20px] ${
                    m.sender === "guest"
                      ? "bg-[#222222] text-white rounded-br-[4px]"
                      : "bg-white text-[#222222] border border-[#EBEBEB] rounded-bl-[4px] shadow-xs"
                  }`}
                >
                  {m.text}
                </div>
                <span className="text-[11px] text-[#6A6A6A] mt-1 px-1">
                  {m.time}
                </span>
              </div>
            ))}

            {/* Quick Booking Prompts */}
            {messages.length <= 1 && (
              <div className="pt-2 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="text-left text-[12px] font-medium text-[#222222] bg-white hover:bg-[#F2F2F2] border border-[#DDDDDD] rounded-full px-3 py-1.5 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Email + Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="border-t border-[#EBEBEB] bg-white p-3 space-y-2 shrink-0"
          >
            {!user?.contact?.includes("@") && (
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="Your email (for direct reply)"
                className="w-full h-8 px-3 rounded-[8px] border border-[#EBEBEB] text-[12px] text-[#222222] placeholder:text-[#6A6A6A] focus:outline-none focus:border-[#222222]"
              />
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 h-10 px-3.5 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] text-[14px] text-[#222222] placeholder:text-[#6A6A6A] focus:outline-none focus:border-[#222222]"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="w-10 h-10 rounded-full bg-[#FF385C] hover:bg-[#E00B41] disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
