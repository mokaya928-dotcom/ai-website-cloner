"use client";

import React from "react";
import { Check, ShieldCheck } from "lucide-react";

export interface PaymentMethodOption {
  id: string;
  label: string;
  value: string;
  subtitle: string;
  category: "bank" | "card" | "wallet";
  managerNote: string;
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  // US Banks & Direct Transfers (6)
  {
    id: "zelle",
    label: "Zelle",
    value: "Zelle (Instant Bank Transfer)",
    subtitle: "Instant US bank",
    category: "bank",
    managerNote:
      "Verified Zelle email/phone sent instantly by your Property Manager.",
  },
  {
    id: "chase",
    label: "Chase",
    value: "Chase Bank Transfer (Zelle / ACH)",
    subtitle: "Chase Bank",
    category: "bank",
    managerNote:
      "Verified Chase-compatible Zelle & ACH transfer details sent with your hold code.",
  },
  {
    id: "bofa",
    label: "Bank of America",
    value: "Bank of America (Zelle / ACH)",
    subtitle: "BofA Transfer",
    category: "bank",
    managerNote:
      "Verified Bank of America ACH / Zelle instructions sent by your Property Manager.",
  },
  {
    id: "wellsfargo",
    label: "Wells Fargo",
    value: "Wells Fargo (Zelle / ACH)",
    subtitle: "Wells Fargo Bank",
    category: "bank",
    managerNote:
      "Verified Wells Fargo Zelle & ACH routing details sent with your hold code.",
  },
  {
    id: "citi",
    label: "Citi",
    value: "Citibank Transfer (ACH / Wire)",
    subtitle: "Citibank US",
    category: "bank",
    managerNote:
      "Verified Citibank ACH / Wire deposit instructions sent by your Property Manager.",
  },
  {
    id: "ach-wire",
    label: "ACH / Wire",
    value: "US Bank Transfer (ACH / FedWire)",
    subtitle: "Any US Bank",
    category: "bank",
    managerNote:
      "Official US business routing, account & FedWire details compatible with every US bank.",
  },

  // Debit & Credit Cards (4)
  {
    id: "visa",
    label: "Visa",
    value: "Visa (Credit / Debit Card)",
    subtitle: "Credit & Debit",
    category: "card",
    managerNote:
      "Official hosted Visa card invoice link sent by your Property Manager.",
  },
  {
    id: "mastercard",
    label: "Mastercard",
    value: "Mastercard (Credit / Debit Card)",
    subtitle: "Credit & Debit",
    category: "card",
    managerNote:
      "Official hosted Mastercard invoice link sent by your Property Manager.",
  },
  {
    id: "amex",
    label: "Amex",
    value: "American Express (Amex)",
    subtitle: "American Express",
    category: "card",
    managerNote:
      "Official hosted Amex card invoice link sent by your Property Manager.",
  },
  {
    id: "discover",
    label: "Discover",
    value: "Discover Card",
    subtitle: "Credit & Debit",
    category: "card",
    managerNote:
      "Official hosted Discover card invoice link sent by your Property Manager.",
  },

  // Digital Wallets & Mobile Banks (6)
  {
    id: "apple-pay",
    label: "Apple Pay",
    value: "Apple Pay",
    subtitle: "1-tap wallet",
    category: "wallet",
    managerNote:
      "Apple Pay-enabled invoice link sent directly in Live Chat or email.",
  },
  {
    id: "google-pay",
    label: "Google Pay",
    value: "Google Pay",
    subtitle: "Fast wallet",
    category: "wallet",
    managerNote:
      "Google Pay-enabled invoice link sent directly in Live Chat or email.",
  },
  {
    id: "paypal",
    label: "PayPal",
    value: "PayPal Business Invoice",
    subtitle: "Business Invoice",
    category: "wallet",
    managerNote:
      "Official PayPal Business Invoice emailed to you with buyer protection.",
  },
  {
    id: "venmo",
    label: "Venmo",
    value: "Venmo Business",
    subtitle: "Instant US pay",
    category: "wallet",
    managerNote:
      "Verified Venmo Business handle & invoice sent by your Property Manager.",
  },
  {
    id: "cash-app",
    label: "Cash App",
    value: "Cash App",
    subtitle: "Instant transfer",
    category: "wallet",
    managerNote:
      "Verified Cash App business tag sent with your reservation hold code.",
  },
  {
    id: "chime",
    label: "Chime",
    value: "Chime (Pay Anyone / ACH)",
    subtitle: "US Mobile Bank",
    category: "wallet",
    managerNote:
      "Verified Chime-compatible instant transfer & ACH details sent by your Property Manager.",
  },
];

export function PaymentMethodIcon({
  id,
  className = "w-10 h-7",
}: {
  id: string;
  className?: string;
}) {
  switch (id) {
    case "zelle":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#6D1ED4" />
          <path
            d="M23 6.5h2v2.4h5.2v2.4l-7.2 9.4h7.5v2.4H25v2.4h-2v-2.4h-5.4v-2.4l7.2-9.4h-6.8V8.9H23V6.5z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "chase":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#117ACA" />
          {/* Chase octagon emblem */}
          <path
            d="M20.5 7.5h7l2 2v3h-9v-5zM31.5 12.5v7l-2 2h-3v-9h5zM27.5 24.5h-7l-2-2v-3h9v5zM16.5 19.5v-7l2-2h3v9h-5z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "bofa":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect
            width="47"
            height="31"
            x="0.5"
            y="0.5"
            rx="5.5"
            fill="#FFFFFF"
            stroke="#E5E7EB"
          />
          {/* Stylized flag stripes in BofA navy & red */}
          <path
            d="M11 19.5c5.5-2.6 10.5-3.4 16-2.5l-4.2 3.2c-4.2-.6-7.6.1-11.8 1.9V19.5z"
            fill="#012169"
          />
          <path
            d="M14.5 15.2c5.3-2.4 10.2-3.2 15.5-2.4l-4 3c-4.1-.5-7.4.1-11.5 1.8v-2.4z"
            fill="#012169"
          />
          <path
            d="M24.2 12.2c4.4-.6 8.3.2 12.8 2.2l-3.6 2.7c-3.4-1.4-6.4-2-9.8-1.6l.6-3.3z"
            fill="#E31837"
          />
          <path
            d="M20.8 16.5c4.6-.5 8.5.3 13 2.4l-3.6 2.8c-3.5-1.5-6.6-2.2-10-1.9l.6-3.3z"
            fill="#E31837"
          />
        </svg>
      );

    case "wellsfargo":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#D71E28" />
          <rect x="0" y="26.5" width="48" height="5.5" fill="#FFCD41" />
          <text
            x="24"
            y="18.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="700"
            fontSize="11.5"
            letterSpacing="0.6"
          >
            WF
          </text>
        </svg>
      );

    case "citi":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#003B70" />
          <path
            d="M22.2 11.4a7.2 7.2 0 0 1 11.6 0"
            stroke="#EE1818"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <text
            x="24"
            y="22"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="700"
            fontSize="13"
            letterSpacing="0.5"
          >
            citi
          </text>
        </svg>
      );

    case "ach-wire":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#0F4C81" />
          <path d="M24 6.5L11 12.5h26L24 6.5z" fill="#FFFFFF" />
          <rect x="14.5" y="14" width="2.8" height="8" rx="0.6" fill="#E0F2FE" />
          <rect x="20.2" y="14" width="2.8" height="8" rx="0.6" fill="#E0F2FE" />
          <rect x="25.8" y="14" width="2.8" height="8" rx="0.6" fill="#E0F2FE" />
          <rect x="31.5" y="14" width="2.8" height="8" rx="0.6" fill="#E0F2FE" />
          <rect x="11" y="23.2" width="26" height="2.4" rx="1" fill="#FFFFFF" />
        </svg>
      );

    case "visa":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#1A1F71" />
          <text
            x="24"
            y="20.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="13.5"
            letterSpacing="0.5"
          >
            VISA
          </text>
          <rect x="0" y="27" width="48" height="5" fill="#F7B600" />
        </svg>
      );

    case "mastercard":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#1F242D" />
          <circle cx="19" cy="16" r="8.5" fill="#EB001B" />
          <circle cx="29" cy="16" r="8.5" fill="#F79E1B" fillOpacity="0.92" />
          <path
            d="M24 9.35a8.5 8.5 0 0 0 0 13.3 8.5 8.5 0 0 0 0-13.3Z"
            fill="#FF5F00"
          />
        </svg>
      );

    case "amex":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#016FD0" />
          <text
            x="24"
            y="20.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="900"
            fontSize="11.5"
            letterSpacing="0.4"
          >
            AMEX
          </text>
        </svg>
      );

    case "discover":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect
            width="47"
            height="31"
            x="0.5"
            y="0.5"
            rx="5.5"
            fill="#FFFFFF"
            stroke="#E5E7EB"
          />
          <path d="M27 32L48 16v10a6 6 0 0 1-6 6H27z" fill="#F47216" />
          <circle cx="25.5" cy="15.5" r="4.2" fill="#F47216" />
          <text
            x="24"
            y="18.5"
            textAnchor="middle"
            fill="#111827"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontSize="7.4"
            letterSpacing="0.3"
          >
            DISCOVER
          </text>
        </svg>
      );

    case "apple-pay":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#111111" />
          <path
            d="M17.2 12.1c.6-.7 1-1.7.9-2.7-.9.1-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2zm.9 1.4c-1.4-.1-2.6.8-3.2.8-.7 0-1.7-.7-2.8-.7-1.4 0-2.8.8-3.5 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.2 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1.1 2.6-2.1.8-1.2 1.2-2.4 1.2-2.4-.1 0-2.3-.9-2.3-3.5 0-2.2 1.8-3.2 1.9-3.3-1-1.5-2.6-1.7-3.3-1.7z"
            fill="#FFFFFF"
            transform="translate(2.5 -1.8) scale(0.86)"
          />
          <text
            x="31.5"
            y="20.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="-apple-system, BlinkMacSystemFont, Arial, sans-serif"
            fontWeight="600"
            fontSize="10.5"
          >
            Pay
          </text>
        </svg>
      );

    case "google-pay":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect
            width="47"
            height="31"
            x="0.5"
            y="0.5"
            rx="5.5"
            fill="#FFFFFF"
            stroke="#E5E7EB"
          />
          <path
            d="M17.6 16.2c0-.4 0-.8-.1-1.2h-4.9v2.3h2.8c-.1.7-.5 1.3-1.1 1.7v1.4h1.8c1.1-1 1.5-2.4 1.5-4.2z"
            fill="#4285F4"
          />
          <path
            d="M12.6 21.3c1.4 0 2.6-.5 3.5-1.3l-1.8-1.4c-.5.3-1.1.5-1.7.5-1.3 0-2.5-.9-2.9-2.1H7.8v1.4c.9 1.8 2.7 2.9 4.8 2.9z"
            fill="#34A853"
          />
          <path
            d="M9.7 17c-.2-.6-.2-1.4 0-2v-1.4H7.8c-.8 1.5-.8 3.3 0 4.8L9.7 17z"
            fill="#FBBC05"
          />
          <path
            d="M12.6 12.9c.7 0 1.4.2 1.9.7l1.5-1.5c-.9-.8-2.1-1.3-3.4-1.3-2.1 0-3.9 1.2-4.8 2.9l1.9 1.4c.4-1.2 1.6-2.2 2.9-2.2z"
            fill="#EA4335"
          />
          <text
            x="30.8"
            y="19.8"
            textAnchor="middle"
            fill="#3C4043"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="600"
            fontSize="10.2"
          >
            Pay
          </text>
        </svg>
      );

    case "paypal":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#003087" />
          <path
            d="M19.2 8h5.7c3 0 4.8 1.5 4.3 4.4-.5 3.1-2.8 4.6-5.8 4.6h-1.8l-.9 5.5h-3.2L19.2 8z"
            fill="#FFFFFF"
          />
          <path
            d="M22.5 11.2h4.9c2.5 0 4.1 1.2 3.7 3.8-.5 2.7-2.4 4-5.1 4h-1.6l-.8 4.8h-2.8l1.7-12.6z"
            fill="#009CDE"
            fillOpacity="0.92"
          />
        </svg>
      );

    case "venmo":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#008CFF" />
          <path
            d="M31.6 7.8c.7 1.1 1 2.3 1 3.7 0 4.6-3.9 10.6-7.1 14.8h-7.2L15.4 8.7l6.3-.6 1.5 12.1c1.4-2.3 3.1-5.9 3.1-8.4 0-1.3-.2-2.2-.6-3l5.9-1z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "cash-app":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#00D632" />
          <path
            d="M25.6 10.1l.5-2.1h-2.2l-.4 1.9c-2.2.2-3.7 1.4-3.7 3.2 0 1.9 1.4 2.7 3.3 3.1l.8.2c1.2.3 1.8.6 1.8 1.3 0 .8-.8 1.4-2.1 1.4-1.3 0-2.3-.5-3-1.2l-1.4 1.7c.9.9 2.2 1.4 3.6 1.6l-.5 2.1h2.2l.4-2.1c2.4-.3 3.9-1.6 3.9-3.5 0-1.9-1.2-2.8-3.4-3.3l-.8-.2c-1.1-.2-1.7-.5-1.7-1.2 0-.7.7-1.2 1.8-1.2 1.1 0 1.9.4 2.5.9l1.3-1.6c-.7-.6-1.7-1-2.9-1z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "chime":
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#1EC677" />
          <text
            x="24"
            y="20"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontSize="10.5"
            letterSpacing="-0.2"
          >
            chime
          </text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
          <rect width="48" height="32" rx="6" fill="#222222" />
          <rect x="8" y="11" width="32" height="3" fill="#FFFFFF" />
          <rect x="8" y="18" width="12" height="3" rx="1" fill="#A3A3A3" />
        </svg>
      );
  }
}

interface PaymentMethodsPickerProps {
  selectedValue: string;
  onSelect: (methodValue: string) => void;
  depositPercent: number;
}

export function PaymentMethodsPicker({
  selectedValue,
  onSelect,
  depositPercent,
}: PaymentMethodsPickerProps) {
  const selectedOption =
    PAYMENT_METHODS.find((m) => m.value === selectedValue) ??
    PAYMENT_METHODS[0];

  const groups: Array<{
    key: PaymentMethodOption["category"];
    title: string;
    badge: string;
    gridClass: string;
  }> = [
    {
      key: "bank",
      title: "US Banks & Direct Transfers",
      badge: "Instant & ACH",
      gridClass: "grid-cols-2 sm:grid-cols-3",
    },
    {
      key: "card",
      title: "Debit & Credit Cards",
      badge: "Verified Card Link",
      gridClass: "grid-cols-2 sm:grid-cols-4",
    },
    {
      key: "wallet",
      title: "Digital Wallets & Mobile Banking",
      badge: "Instant Pay",
      gridClass: "grid-cols-2 sm:grid-cols-3",
    },
  ];

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13.5px] font-semibold text-[#222222]">
          Select your {depositPercent}% deposit payment method
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#137333] bg-[#ECFDF5] border border-[#BBF7D0] px-2 py-0.5 rounded-full shrink-0">
          <ShieldCheck className="w-3 h-3" />
          16 Bank & Card Methods
        </span>
      </div>

      <div className="space-y-3">
        {groups.map((group) => {
          const items = PAYMENT_METHODS.filter((m) => m.category === group.key);
          return (
            <div key={group.key} className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                  {group.title}
                </span>
                <span className="text-[10.5px] text-[#8A8A8A]">
                  {group.badge}
                </span>
              </div>

              <div className={`grid ${group.gridClass} gap-2`}>
                {items.map((method) => {
                  const isSelected = selectedOption.id === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelect(method.value)}
                      className={`group relative flex items-center gap-2 p-2.5 rounded-[12px] border text-left transition-all cursor-pointer active:scale-[0.98] ${
                        isSelected
                          ? "border-[#222222] ring-1 ring-[#222222] bg-[#FAFAFA] shadow-xs"
                          : "border-[#E0E0E0] bg-white hover:border-[#222222] hover:bg-[#FCFCFC]"
                      }`}
                    >
                      <PaymentMethodIcon
                        id={method.id}
                        className="w-9 h-6 shrink-0 rounded-[5px] shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                      />
                      <div className="min-w-0 flex-1 pr-3">
                        <div className="text-[12px] font-semibold text-[#222222] leading-tight truncate">
                          {method.label}
                        </div>
                        <div className="text-[10px] text-[#6A6A6A] leading-tight truncate mt-0.5">
                          {method.subtitle}
                        </div>
                      </div>
                      <span
                        className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center transition-all ${
                          isSelected
                            ? "bg-[#137333] text-white scale-100"
                            : "border border-[#D4D4D4] bg-white scale-90 opacity-60 group-hover:opacity-100"
                        }`}
                      >
                        {isSelected && (
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Selected Method Confirmation Strip */}
      <div className="flex items-start gap-2.5 rounded-[12px] bg-[#F7F8FA] border border-[#E2E5EC] px-3 py-2.5">
        <PaymentMethodIcon
          id={selectedOption.id}
          className="w-9 h-6 shrink-0 mt-0.5 rounded-[4px]"
        />
        <div className="min-w-0 text-[12px] leading-[17px]">
          <div className="font-semibold text-[#222222]">
            Selected: {selectedOption.value}
          </div>
          <div className="text-[#6A6A6A] mt-0.5">
            {selectedOption.managerNote}
          </div>
        </div>
      </div>
    </div>
  );
}

interface AcceptedPaymentStripProps {
  selectedValue: string;
  onPickMethod: (methodValue: string) => void;
}

export function AcceptedPaymentStrip({
  selectedValue,
  onPickMethod,
}: AcceptedPaymentStripProps) {
  return (
    <div className="mt-3 pt-3 border-t border-[#EBEBEB]">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold text-[#6A6A6A]">
          Tap any bank or card method to reserve
        </span>
      </div>
      <div className="grid grid-cols-8 gap-1">
        {PAYMENT_METHODS.map((method) => {
          const active = selectedValue === method.value;
          return (
            <button
              key={method.id}
              type="button"
              title={`Pay with ${method.label}`}
              aria-label={`Select ${method.label}`}
              onClick={() => onPickMethod(method.value)}
              className={`rounded-[6px] p-0.5 border transition-all cursor-pointer active:scale-95 ${
                active
                  ? "border-[#222222] ring-1 ring-[#222222] bg-[#F7F7F7]"
                  : "border-transparent hover:border-[#CCCCCC]"
              }`}
            >
              <PaymentMethodIcon
                id={method.id}
                className="w-full h-[22px] rounded-[4px]"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
