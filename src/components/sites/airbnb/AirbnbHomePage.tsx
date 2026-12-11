"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { List, Map as MapIcon } from "lucide-react";
import { AirbnbHeader, type SearchState } from "./AirbnbHeader";
import { ListingCarousel } from "./ListingCarousel";
import { ListingCard } from "./ListingCard";
import { AirbnbMap } from "./AirbnbMap";
import { AirbnbFooter } from "./AirbnbFooter";
import { MobileBottomNav } from "./MobileBottomNav";
import {
  AuthModal,
  BecomeHostModal,
  LanguageCurrencyModal,
} from "./AirbnbModals";
import { CURRENCIES } from "@/lib/airbnb/currency";
import type { MapBounds } from "@/lib/airbnb/listings";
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
  const [appliedCoords, setAppliedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [hoveredListingId, setHoveredListingId] = useState<string | null>(null);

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
        if (appliedCoords) {
          params.set("lat", String(appliedCoords.lat));
          params.set("lng", String(appliedCoords.lng));
        }
        if (mapBounds) {
          params.set("north", String(mapBounds.north));
          params.set("south", String(mapBounds.south));
          params.set("east", String(mapBounds.east));
          params.set("west", String(mapBounds.west));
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
  }, [activeCategory, appliedQuery, appliedCoords, mapBounds, reloadNonce]);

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
    setAppliedCoords(null);
    setMapBounds(null);
    setShowMap(false);
    setMobileTab("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExecuteSearch = (override?: { query: string; lat?: number; lng?: number }) => {
    const q = (override ? override.query : search.destination).trim();
    setMapBounds(null);
    setAppliedQuery(q);
    setAppliedCoords(
      override && typeof override.lat === "number" && typeof override.lng === "number"
        ? { lat: override.lat, lng: override.lng }
        : null
    );
    setMobileTab("explore");
    if (q) {
      setShowMap(true);
    }
  };

  const wishlistedIds = useMemo(
    () => new Set(Object.keys(wishlistedItems)),
    [wishlistedItems]
  );

  const wishlistedListings = useMemo(
    () => Object.values(wishlistedItems),
    [wishlistedItems]
  );

  const flatVisibleListings = useMemo(
    () => visibleSections.flatMap((s) => s.listings),
    [visibleSections]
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

      {/* ================= SPLIT-SCREEN USA MAP + LISTINGS VIEW ================= */}
      {showMap && mobileTab !== "wishlists" ? (
        <main className="flex-1 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_44%] xl:grid-cols-[minmax(0,1fr)_46%] min-h-[calc(100vh-140px)]">
            {/* Left Scrollable Results Column */}
            <div className="px-6 min-[950px]:px-8 py-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h1 className="text-[15px] font-semibold text-[#222222]">
                    {flatVisibleListings.length} USA home
                    {flatVisibleListings.length === 1 ? "" : "s"}
                    {appliedQuery ? ` in ${appliedQuery}` : ""}
                    {mapBounds ? " in map area" : ""}
                  </h1>
                  <p className="text-[13px] text-[#6A6A6A]">
                    Hover a listing to highlight it on the map, or click any price pin.
                  </p>
                </div>
                {(appliedQuery || mapBounds) && (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedQuery("");
                      setMapBounds(null);
                      setSearch((s) => ({ ...s, destination: "" }));
                    }}
                    className="text-[13px] font-semibold underline text-[#222222] cursor-pointer"
                  >
                    Show all USA
                  </button>
                )}
              </div>

              {/* Mobile inline map */}
              <div className="lg:hidden h-[360px] rounded-[16px] overflow-hidden border border-[#EBEBEB] mb-6">
                <AirbnbMap
                  listings={flatVisibleListings}
                  currency={currency}
                  hoveredId={hoveredListingId}
                  wishlistedIds={wishlistedIds}
                  onToggleWishlist={toggleWishlist}
                  onSearchArea={(b) => setMapBounds(b)}
                />
              </div>

              {flatVisibleListings.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-7 pb-16">
                  {flatVisibleListings.map((listing) => (
                    <div
                      key={listing.id}
                      onMouseEnter={() => setHoveredListingId(listing.id)}
                      onMouseLeave={() => setHoveredListingId(null)}
                    >
                      <ListingCard
                        listing={listing}
                        currency={currency}
                        isWishlisted={wishlistedIds.has(listing.id)}
                        onToggleWishlist={toggleWishlist}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center">
                  <h2 className="text-[18px] font-semibold text-[#222222] mb-2">
                    No homes found in this area
                  </h2>
                  <p className="text-[14px] text-[#6A6A6A] mb-5">
                    Zoom out on the map or clear your search filter to see all 128 USA homes.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedQuery("");
                      setMapBounds(null);
                      setSearch((s) => ({ ...s, destination: "" }));
                    }}
                    className="px-5 py-2.5 rounded-[8px] border border-[#222222] text-[14px] font-semibold cursor-pointer"
                  >
                    Reset map &amp; filters
                  </button>
                </div>
              )}
            </div>

            {/* Right Sticky Interactive Map Column (Desktop) */}
            <div className="hidden lg:block sticky top-[96px] h-[calc(100vh-96px)] border-l border-[#EBEBEB]">
              <AirbnbMap
                listings={flatVisibleListings}
                currency={currency}
                hoveredId={hoveredListingId}
                wishlistedIds={wishlistedIds}
                onToggleWishlist={toggleWishlist}
                onSearchArea={(b) => setMapBounds(b)}
              />
            </div>
          </div>
        </main>
      ) : (
        /* ================= DEFAULT CAROUSELS HOMEPAGE VIEW ================= */
        <main
          aria-busy={isLoadingListings}
          className="flex-1 w-full pt-6 min-[744px]:pt-8 pb-6 space-y-8 min-[744px]:space-y-9"
        >
          {/* Active Search Filter Banner */}
          {appliedQuery && (
            <div className="px-6 min-[950px]:px-10 min-[1200px]:px-12 flex items-center justify-between gap-4">
              <p className="text-[14px] text-[#6A6A6A]">
                Showing {flatVisibleListings.length} USA stays matching{" "}
                <span className="font-semibold text-[#222222]">&ldquo;{appliedQuery}&rdquo;</span>
              </p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowMap(true)}
                  className="text-[14px] font-semibold underline text-[#FF385C] cursor-pointer"
                >
                  View on map
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedQuery("");
                    setMapBounds(null);
                    setSearch((s) => ({ ...s, destination: "" }));
                  }}
                  className="text-[14px] font-semibold underline text-[#222222] cursor-pointer"
                >
                  Clear filter
                </button>
              </div>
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
                Try searching for Los Angeles, New York, San Francisco, Miami Beach, Lake Tahoe, Austin, Nashville, Chicago, Seattle, Boston, San Diego, Honolulu, Scottsdale, Aspen, New Orleans, or Savannah.
              </p>
              <button
                type="button"
                onClick={handleResetAll}
                className="px-5 py-2.5 rounded-[8px] border border-[#222222] text-[14px] font-semibold text-[#222222] hover:bg-[#F7F7F7] cursor-pointer"
              >
                Show all USA stays
              </button>
            </div>
          )}
        </main>
      )}

      {/* Iconic Airbnb Floating "Show map" / "Show list" Pill Button */}
      {mobileTab !== "wishlists" && (
        <div className="fixed bottom-[82px] min-[744px]:bottom-10 left-1/2 -translate-x-1/2 z-[600]">
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#222222] hover:bg-[#000000] text-white text-[14px] font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.28)] hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer"
          >
            {showMap ? (
              <>
                <span>Show list</span>
                <List className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>Show map</span>
                <MapIcon className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      )}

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
