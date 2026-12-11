"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AirbnbHeader, type SearchState } from "./AirbnbHeader";
import { ListingCarousel } from "./ListingCarousel";
import { ListingCard } from "./ListingCard";
import { AirbnbFooter } from "./AirbnbFooter";
import { MobileBottomNav } from "./MobileBottomNav";
import {
  AuthModal,
  BecomeHostModal,
  LanguageCurrencyModal,
} from "./AirbnbModals";
import { CURRENCIES } from "@/lib/airbnb/currency";
import type {
  CurrencyOption,
  ListingItem,
  ListingSection,
  NavCategoryId,
} from "@/types/airbnb";

const INITIAL_SEARCH: SearchState = {
  destination: "",
  checkIn: null,
  checkOut: null,
  flexibility: "Exact dates",
  guests: { adults: 0, children: 0, infants: 0, pets: 0 },
};

interface AirbnbHomePageProps {
  initialSections: ListingSection[];
}

export function AirbnbHomePage({ initialSections }: AirbnbHomePageProps) {
  const [activeCategory, setActiveCategory] = useState<NavCategoryId>("all");
  const [search, setSearch] = useState<SearchState>(INITIAL_SEARCH);
  const [appliedQuery, setAppliedQuery] = useState("");
  const [visibleSections, setVisibleSections] =
    useState<ListingSection[]>(initialSections);
  const [isLoadingListings, setIsLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [currency, setCurrency] = useState<CurrencyOption>(CURRENCIES[0]);
  const [wishlistedItems, setWishlistedItems] = useState<
    Record<string, ListingItem>
  >({});
  const [mobileTab, setMobileTab] = useState<"explore" | "wishlists">("explore");

  const [authOpen, setAuthOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [hostOpen, setHostOpen] = useState(false);

  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    const controller = new AbortController();

    async function loadFilteredListings() {
      setIsLoadingListings(true);
      setListingsError(null);

      try {
        const params = new URLSearchParams();
        if (activeCategory !== "all") {
          params.set("category", activeCategory);
        }
        if (appliedQuery) {
          params.set("q", appliedQuery);
        }

        const qs = params.toString();
        const response = await fetch(
          qs ? `/api/listings?${qs}` : "/api/listings",
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = (await response.json()) as { sections: ListingSection[] };
        setVisibleSections(data.sections);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        setListingsError("Could not refresh listings. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingListings(false);
        }
      }
    }

    void loadFilteredListings();

    return () => controller.abort();
  }, [activeCategory, appliedQuery, reloadNonce]);

  const toggleWishlist = (id: string) => {
    setWishlistedItems((prev) => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }

      const found =
        visibleSections.flatMap((s) => s.listings).find((l) => l.id === id) ??
        initialSections.flatMap((s) => s.listings).find((l) => l.id === id);

      if (!found) {
        return prev;
      }

      return { ...prev, [id]: found };
    });
  };

  const handleResetAll = () => {
    setActiveCategory("all");
    setSearch(INITIAL_SEARCH);
    setAppliedQuery("");
    setMobileTab("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExecuteSearch = () => {
    setAppliedQuery(search.destination.trim());
    setMobileTab("explore");
  };

  const wishlistedIds = useMemo(
    () => new Set(Object.keys(wishlistedItems)),
    [wishlistedItems]
  );

  const wishlistedListings = useMemo(
    () => Object.values(wishlistedItems),
    [wishlistedItems]
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#222222]">
      <AirbnbHeader
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setMobileTab("explore");
        }}
        search={search}
        onUpdateSearch={setSearch}
        onExecuteSearch={handleExecuteSearch}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenCurrency={() => setCurrencyOpen(true)}
        onOpenHost={() => setHostOpen(true)}
        onResetAll={handleResetAll}
      />

      <main
        aria-busy={isLoadingListings}
        className="flex-1 w-full pt-6 min-[744px]:pt-8 pb-6 space-y-8 min-[744px]:space-y-9"
      >
        {/* Active Search Filter Banner */}
        {appliedQuery && (
          <div className="px-6 min-[950px]:px-10 min-[1200px]:px-12 flex items-center justify-between gap-4">
            <p className="text-[14px] text-[#6A6A6A]">
              Showing places matching{" "}
              <span className="font-semibold text-[#222222]">&ldquo;{appliedQuery}&rdquo;</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setAppliedQuery("");
                setSearch((s) => ({ ...s, destination: "" }));
              }}
              className="text-[14px] font-semibold underline text-[#222222] cursor-pointer"
            >
              Clear filter
            </button>
          </div>
        )}

        {listingsError && (
          <div className="px-6 min-[950px]:px-10 min-[1200px]:px-12 flex items-center justify-between gap-4">
            <p className="text-[14px] text-[#C13515]">{listingsError}</p>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="text-[14px] font-semibold underline text-[#222222] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Mobile Wishlists View */}
        {mobileTab === "wishlists" ? (
          <section className="px-6">
            <h1 className="text-[26px] font-semibold text-[#222222] mb-4">Wishlists</h1>
            {wishlistedListings.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-[16px] font-semibold text-[#222222] mb-1">
                  No saved stays yet
                </p>
                <p className="text-[14px] text-[#6A6A6A] mb-5">
                  Tap the heart icon on any listing to save it here.
                </p>
                <button
                  type="button"
                  onClick={() => setMobileTab("explore")}
                  className="px-5 py-2.5 rounded-[8px] bg-[#222222] text-white text-[14px] font-semibold"
                >
                  Start exploring
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {wishlistedListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    currency={currency}
                    isWishlisted={true}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
              </div>
            )}
          </section>
        ) : visibleSections.length > 0 ? (
          visibleSections.map((section) => (
            <ListingCarousel
              key={section.id}
              section={section}
              currency={currency}
              wishlistedIds={wishlistedIds}
              onToggleWishlist={toggleWishlist}
            />
          ))
        ) : (
          <div className="px-6 min-[950px]:px-10 min-[1200px]:px-12 py-16 text-center">
            <h2 className="text-[20px] font-semibold text-[#222222] mb-2">
              No exact matches for &ldquo;{appliedQuery}&rdquo;
            </h2>
            <p className="text-[14px] text-[#6A6A6A] mb-6">
              Try searching for Los Angeles, New York, Miami Beach, Lake Tahoe, Austin, Nashville, Scottsdale, or Aspen.
            </p>
            <button
              type="button"
              onClick={handleResetAll}
              className="px-5 py-2.5 rounded-[8px] border border-[#222222] text-[14px] font-semibold text-[#222222] hover:bg-[#F7F7F7] cursor-pointer"
            >
              Show all stays
            </button>
          </div>
        )}
      </main>

      <AirbnbFooter
        currency={currency}
        onOpenCurrency={() => setCurrencyOpen(true)}
      />

      <MobileBottomNav
        activeTab={mobileTab}
        wishlistCount={wishlistedIds.size}
        onSelectExplore={() => setMobileTab("explore")}
        onSelectWishlists={() => setMobileTab("wishlists")}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <LanguageCurrencyModal
        open={currencyOpen}
        currency={currency}
        onSelectCurrency={setCurrency}
        onClose={() => setCurrencyOpen(false)}
      />
      <BecomeHostModal open={hostOpen} onClose={() => setHostOpen(false)} />
    </div>
  );
}
