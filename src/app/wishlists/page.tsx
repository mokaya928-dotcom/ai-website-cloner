"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Heart } from "lucide-react";
import { AirbnbLogo, ProfileIcon } from "@/components/sites/airbnb/icons";
import { ListingCard } from "@/components/sites/airbnb/ListingCard";
import { AirbnbFooter } from "@/components/sites/airbnb/AirbnbFooter";
import {
  AuthModal,
  LanguageCurrencyModal,
} from "@/components/sites/airbnb/AirbnbModals";
import { useAirbnbStore } from "@/components/sites/airbnb/AirbnbStoreProvider";

export default function WishlistsPage() {
  const { currency, setCurrency, wishlistedItems, wishlistedIds, toggleWishlist } =
    useAirbnbStore();
  const [authOpen, setAuthOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);

  const items = Object.values(wishlistedItems);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#222222]">
      <header className="sticky top-0 z-40 bg-white border-b border-[#EBEBEB]">
        <div className="max-w-[1280px] mx-auto px-6 h-[80px] flex items-center justify-between">
          <Link href="/" aria-label="HavenUSA Stays homepage" className="text-[#FF385C]">
            <AirbnbLogo className="w-[102px] h-[32px]" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/trips"
              className="px-4 py-2 rounded-full text-[14px] font-medium hover:bg-[#F2F2F2]"
            >
              Trips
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

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-5"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Explore</span>
        </Link>

        <h1 className="text-[32px] font-semibold tracking-[-0.02em] text-[#222222] mb-2">
          Wishlists
        </h1>
        <p className="text-[14px] text-[#6A6A6A] mb-8">
          {items.length} saved USA stay{items.length === 1 ? "" : "s"} · Saved automatically in your browser
        </p>

        {items.length === 0 ? (
          <div className="rounded-[20px] border border-[#EBEBEB] bg-[#FAFAFA] py-16 px-6 text-center max-w-[520px]">
            <Heart className="w-10 h-10 text-[#FF385C] mx-auto mb-3 stroke-[1.6]" />
            <h2 className="text-[20px] font-semibold text-[#222222] mb-2">
              Create your first wishlist
            </h2>
            <p className="text-[14px] text-[#6A6A6A] mb-6">
              As you explore USA homes, cabins, hotels, and experiences, tap the heart icon to save your favorites here.
            </p>
            <Link
              href="/"
              className="inline-flex items-center px-6 py-3 rounded-[10px] bg-[#222222] text-white text-[15px] font-semibold hover:bg-black"
            >
              Start exploring
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-8">
            {items.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                currency={currency}
                isWishlisted={wishlistedIds.has(listing.id)}
                onToggleWishlist={() => toggleWishlist(listing)}
              />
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
