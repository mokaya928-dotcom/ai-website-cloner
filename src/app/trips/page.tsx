"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, ChevronLeft, MapPin, Trash2 } from "lucide-react";
import { AirbnbLogo, ProfileIcon } from "@/components/sites/airbnb/icons";
import { AirbnbFooter } from "@/components/sites/airbnb/AirbnbFooter";
import {
  AuthModal,
  LanguageCurrencyModal,
} from "@/components/sites/airbnb/AirbnbModals";
import {
  PAYMENT_METHODS,
  PaymentMethodIcon,
} from "@/components/sites/airbnb/PaymentMethodsPicker";
import { useAirbnbStore } from "@/components/sites/airbnb/AirbnbStoreProvider";

export default function TripsPage() {
  const { currency, setCurrency, trips, cancelTrip } = useAirbnbStore();
  const [authOpen, setAuthOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const searchString = useSyncExternalStore(
    () => () => {},
    () => window.location.search,
    () => ""
  );
  const paymentBanner = React.useMemo(() => {
    if (!searchString) return null;
    const params = new URLSearchParams(searchString);
    const payment = params.get("payment");
    const code = params.get("code") || undefined;
    if (payment === "success" || payment === "cancelled") {
      return { kind: payment, code } as const;
    }
    return null;
  }, [searchString]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#222222]">
      <header className="sticky top-0 z-40 bg-white border-b border-[#EBEBEB]">
        <div className="max-w-[1120px] mx-auto px-6 h-[80px] flex items-center justify-between">
          <Link href="/" aria-label="HavenUSA Stays homepage" className="text-[#FF385C]">
            <AirbnbLogo className="w-[102px] h-[32px]" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/wishlists"
              className="px-4 py-2 rounded-full text-[14px] font-medium hover:bg-[#F2F2F2]"
            >
              Wishlists
            </Link>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              aria-label="Account"
              className="w-10 h-10 rounded-full bg-[#F2F2F2] hover:bg-[#EBEBEB] flex items-center justify-center cursor-pointer"
            >
              <ProfileIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1120px] w-full mx-auto px-6 py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-5"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Explore</span>
        </Link>

        <h1 className="text-[32px] font-semibold tracking-[-0.02em] text-[#222222] mb-2">
          Trips
        </h1>
        {paymentBanner && (
          <div
            className={`mb-5 rounded-[14px] px-4 py-3 text-[13.5px] flex items-center gap-2.5 border ${
              paymentBanner.kind === "success"
                ? "bg-[#ECFDF5] border-[#BBF7D0] text-[#166534]"
                : "bg-amber-50 border-amber-200 text-amber-900"
            }`}
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              {paymentBanner.kind === "success"
                ? `Payment verified${paymentBanner.code ? ` for ${paymentBanner.code}` : ""}! Your stay is confirmed and your official paid receipt has been emailed.`
                : `Stripe Checkout was cancelled${paymentBanner.code ? ` for ${paymentBanner.code}` : ""}. Your 24-hour hold is still active — chat with your Property Manager anytime.`}
            </span>
          </div>
        )}
        <p className="text-[14px] text-[#6A6A6A] mb-8">
          {trips.length} upcoming reservation{trips.length === 1 ? "" : "s"}
        </p>

        {trips.length === 0 ? (
          <div className="rounded-[20px] border border-[#EBEBEB] bg-[#FAFAFA] py-16 px-6 text-center max-w-[520px]">
            <Calendar className="w-10 h-10 text-[#FF385C] mx-auto mb-3 stroke-[1.6]" />
            <h2 className="text-[20px] font-semibold text-[#222222] mb-2">
              No trips booked...yet!
            </h2>
            <p className="text-[14px] text-[#6A6A6A] mb-6">
              Time to dust off your bags and start planning your next USA getaway.
            </p>
            <Link
              href="/"
              className="inline-flex items-center px-6 py-3 rounded-[10px] bg-[#222222] text-white text-[15px] font-semibold hover:bg-black"
            >
              Start searching
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {trips.map((trip) => (
              <div
                key={trip.id}
                className="flex flex-col sm:flex-row rounded-[16px] border border-[#DDDDDD] overflow-hidden bg-white shadow-sm"
              >
                <Link
                  href={`/rooms/${trip.roomId}`}
                  className="sm:w-[190px] h-[180px] sm:h-auto shrink-0 bg-[#F2F2F2]"
                >
                  <img
                    src={trip.roomImage}
                    alt={trip.roomTitle}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold">
                        {trip.status} · {trip.confirmationCode}
                      </span>
                    </div>
                    <Link
                      href={`/rooms/${trip.roomId}`}
                      className="text-[16px] font-semibold text-[#222222] hover:underline line-clamp-2"
                    >
                      {trip.roomTitle}
                    </Link>
                    <div className="flex items-center gap-1.5 text-[13px] text-[#6A6A6A] mt-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{trip.city}</span>
                    </div>
                    <div className="text-[13px] text-[#222222] mt-2">
                      {trip.checkInLabel} – {trip.checkOutLabel} · {trip.guests} guest
                      {trip.guests === 1 ? "" : "s"}
                    </div>
                    {trip.paymentMethod && (
                      <div className="inline-flex items-center gap-2 mt-2 px-2.5 py-1 rounded-[8px] bg-[#F7F8FA] border border-[#EBEBEB] text-[12px] font-medium text-[#222222]">
                        <PaymentMethodIcon
                          id={
                            PAYMENT_METHODS.find(
                              (m) => m.value === trip.paymentMethod
                            )?.id ?? "zelle"
                          }
                          className="w-6 h-4 rounded-[3px] shrink-0"
                        />
                        <span>{trip.paymentMethod}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#EBEBEB] space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[15px] font-semibold text-[#222222]">
                          ${trip.totalUsd.toLocaleString("en-US")} USD total
                        </span>
                        {typeof trip.depositUsd === "number" && (
                          <div className="text-[12px] text-[#9F1239] font-medium mt-0.5">
                            {trip.depositPercent ?? 80}% deposit via Manager: $
                            {trip.depositUsd.toLocaleString("en-US")}
                            {typeof trip.balanceDueUsd === "number" &&
                              trip.balanceDueUsd > 0 && (
                                <span className="text-[#6A6A6A]">
                                  {" "}
                                  · Balance at check-in: $
                                  {trip.balanceDueUsd.toLocaleString("en-US")}
                                </span>
                              )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => cancelTrip(trip.id)}
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#C13515] hover:underline cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        window.openAirbnbLiveChat?.(
                          `Hi Property Manager! Following up on reservation hold ${trip.confirmationCode} for "${trip.roomTitle}" (${trip.checkInLabel} – ${trip.checkOutLabel}). Preferred method: ${trip.paymentMethod ?? "Zelle / Bank Transfer"}. Ready to complete my ${trip.depositPercent ?? 80}% deposit ($${(trip.depositUsd ?? trip.totalUsd).toLocaleString()} USD).`
                        );
                      }}
                      className="w-full h-9 rounded-[10px] bg-[#222222] hover:bg-black text-white text-[12.5px] font-semibold cursor-pointer transition-colors"
                    >
                      Chat with Property Manager to Complete Deposit
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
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
    </div>
  );
}
