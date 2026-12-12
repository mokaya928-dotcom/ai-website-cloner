"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AirbnbBeloMark,
  AirbnbLogo,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  GlobeIcon,
  HamburgerIcon,
  HelpCircleIcon,
  ProfileIcon,
  SearchIcon,
} from "./icons";
import {
  COMPACT_SEARCH_ICON,
  HOST_FIGURINE_ICON,
  NAV_CATEGORIES,
  SUGGESTED_DESTINATIONS,
} from "@/data/airbnb/catalog";
import { useAirbnbStore } from "./AirbnbStoreProvider";
import type { LocationSuggestion, NavCategoryId } from "@/types/airbnb";

export interface GuestCounts {
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

export interface SearchState {
  destination: string;
  checkIn: number | null; // day index in Dec 2026 (1..31) or Jan 2027 (32..62)
  checkOut: number | null;
  flexibility: string;
  guests: GuestCounts;
}

interface AirbnbHeaderProps {
  activeCategory: NavCategoryId;
  onSelectCategory: (cat: NavCategoryId) => void;
  search: SearchState;
  onUpdateSearch: (next: SearchState) => void;
  onExecuteSearch: (override?: { query: string; lat?: number; lng?: number }) => void;
  onOpenAuth: () => void;
  onOpenCurrency: () => void;
  onOpenHost: () => void;
  onResetAll: () => void;
}

type ActivePanel = "where" | "when" | "who" | null;

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const FLEX_OPTIONS = [
  "Exact dates",
  "± 1 day",
  "± 2 days",
  "± 3 days",
  "± 7 days",
  "± 14 days",
];

// December 2026 starts on Tuesday (offset 2), 31 days; today is Dec 11
// January 2027 starts on Friday (offset 5), 31 days
function formatDayLabel(dayIdx: number): string {
  if (dayIdx <= 31) return `Dec ${dayIdx}`;
  return `Jan ${dayIdx - 31}`;
}

export function AirbnbHeader({
  activeCategory,
  onSelectCategory,
  search,
  onUpdateSearch,
  onExecuteSearch,
  onOpenAuth,
  onOpenCurrency,
  onOpenHost,
  onResetAll,
}: AirbnbHeaderProps) {
  const { user, wishlistedIds, trips, signOut } = useAirbnbStore();
  const [isScrolled, setIsScrolled] = useState(false);
  const [forceExpanded, setForceExpanded] = useState(false);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [dateTab, setDateTab] = useState<"dates" | "flexible">("dates");
  const [flexibleLength, setFlexibleLength] = useState<"Weekend" | "Week" | "Month">("Weekend");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAppBanner, setShowAppBanner] = useState(true);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [locationResults, setLocationResults] = useState<LocationSuggestion[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const searchRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Live backend USA location autocomplete (GET /api/locations?q=...)
  useEffect(() => {
    if (activePanel !== "where" && !mobileSearchOpen) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingLocations(true);
      try {
        const res = await fetch(
          `/api/locations?q=${encodeURIComponent(search.destination.trim())}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as { suggestions: LocationSuggestion[] };
          setLocationResults(data.suggestions);
          setHighlightedIdx(-1);
        }
      } catch {
        // ignore abort
      } finally {
        if (!controller.signal.aborted) setLoadingLocations(false);
      }
    }, 90);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search.destination, activePanel, mobileSearchOpen]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 24);
      if (y > 24) {
        setForceExpanded(false);
        setActivePanel(null);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setActivePanel(null);
        setForceExpanded(false);
      }
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActivePanel(null);
        setMenuOpen(false);
        setForceExpanded(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const showCompact = isScrolled && !forceExpanded;

  const totalGuests = search.guests.adults + search.guests.children;
  const guestLabel = (() => {
    if (totalGuests === 0 && search.guests.infants === 0 && search.guests.pets === 0) {
      return "";
    }
    const parts: string[] = [];
    if (totalGuests > 0) parts.push(`${totalGuests} guest${totalGuests === 1 ? "" : "s"}`);
    if (search.guests.infants > 0)
      parts.push(`${search.guests.infants} infant${search.guests.infants === 1 ? "" : "s"}`);
    if (search.guests.pets > 0)
      parts.push(`${search.guests.pets} pet${search.guests.pets === 1 ? "" : "s"}`);
    return parts.join(", ");
  })();

  const dateLabel = (() => {
    if (search.checkIn && search.checkOut) {
      return `${formatDayLabel(search.checkIn)} – ${formatDayLabel(search.checkOut)}`;
    }
    if (search.checkIn) return formatDayLabel(search.checkIn);
    return "";
  })();

  const handleDayClick = (dayIdx: number) => {
    if (dayIdx < 11) return; // past days in Dec 2026
    if (!search.checkIn || (search.checkIn && search.checkOut)) {
      onUpdateSearch({ ...search, checkIn: dayIdx, checkOut: null });
    } else if (dayIdx < search.checkIn) {
      onUpdateSearch({ ...search, checkIn: dayIdx, checkOut: null });
    } else {
      onUpdateSearch({ ...search, checkOut: dayIdx });
    }
  };

  const adjustGuest = (key: keyof GuestCounts, delta: number) => {
    const nextVal = Math.max(0, Math.min(16, search.guests[key] + delta));
    const nextGuests = { ...search.guests, [key]: nextVal };
    if ((key === "children" || key === "infants" || key === "pets") && nextVal > 0 && nextGuests.adults === 0) {
      nextGuests.adults = 1;
    }
    onUpdateSearch({ ...search, guests: nextGuests });
  };

  const fallbackDestinations: LocationSuggestion[] = SUGGESTED_DESTINATIONS.map((d) => ({
    id: d.id,
    name: d.name,
    subtitle: d.subtitle,
    query: d.query,
    kind: "city",
    count: 8,
    lat: 39.8,
    lng: -98.5,
    icon: d.icon,
  }));

  const autocompleteItems =
    locationResults.length > 0 || search.destination.trim().length > 0
      ? locationResults
      : fallbackDestinations;

  const handleSearchSubmit = (override?: { query: string; lat?: number; lng?: number }) => {
    setActivePanel(null);
    setForceExpanded(false);
    setMobileSearchOpen(false);
    onExecuteSearch(override);
  };

  return (
    <>
      {/* ================= DESKTOP & TABLET HEADER (>= 744px) ================= */}
      <div
        className={`hidden min-[744px]:block sticky top-0 z-40 w-full transition-all duration-200 ${
          showCompact
            ? "bg-white border-b border-[#EBEBEB]"
            : "airbnb-header-gradient border-b border-[#EBEBEB]"
        }`}
      >
        <div
          className={`w-full px-6 min-[950px]:px-10 min-[1200px]:px-12 transition-all duration-200 ${
            showCompact ? "h-[80px] min-[1128px]:h-[96px]" : "pb-6"
          }`}
        >
          {/* Top navigation row */}
          <header
            className={`relative flex items-center justify-between ${
              showCompact ? "h-full" : "h-[88px] min-[1128px]:h-[96px]"
            }`}
          >
            {/* Left: Brand Logo */}
            <div className="flex items-center shrink-0 min-w-[102px] min-[1128px]:min-w-[200px]">
              <button
                type="button"
                onClick={onResetAll}
                aria-label="HavenUSA Stays homepage"
                className="text-[#FF385C] focus:outline-none cursor-pointer flex items-center"
              >
                <AirbnbLogo className="w-[102px] h-[32px]" />
              </button>
            </div>

            {/* Center: Either 5 Category Tabs (expanded) OR Compact Search Pill (scrolled) */}
            {showCompact ? (
              <div className="flex items-center justify-center flex-1 px-4">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setForceExpanded(true);
                    setActivePanel("where");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setForceExpanded(true);
                      setActivePanel("where");
                    }
                  }}
                  className="inline-flex items-center h-[48px] bg-white border border-[#DDDDDD] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.08),0_4px_12px_rgba(0,0,0,0.05)] hover:shadow-[0_2px_4px_rgba(0,0,0,0.12),0_4px_12px_rgba(0,0,0,0.08)] transition-shadow pl-2 pr-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2 pl-2 pr-4 text-[14px] font-medium text-[#222222] whitespace-nowrap">
                    <span className="w-7 h-7 flex items-center justify-center overflow-visible">
                      <img
                        src={COMPACT_SEARCH_ICON}
                        alt=""
                        className="w-7 h-7 object-contain scale-[1.45]"
                      />
                    </span>
                    {search.destination || "Anywhere"}
                  </span>
                  <span className="h-6 w-[1px] bg-[#DDDDDD]" aria-hidden="true" />
                  <span className="px-4 text-[14px] font-medium text-[#222222] whitespace-nowrap">
                    {dateLabel || "Anytime"}
                  </span>
                  <span className="h-6 w-[1px] bg-[#DDDDDD]" aria-hidden="true" />
                  <span
                    className={`pl-4 pr-3 text-[14px] whitespace-nowrap ${
                      guestLabel ? "font-medium text-[#222222]" : "font-normal text-[#6A6A6A]"
                    }`}
                  >
                    {guestLabel || "Add guests"}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[#FF385C] text-white flex items-center justify-center shrink-0">
                    <SearchIcon className="w-3 h-3" strokeWidth={5.3} />
                  </span>
                </div>
              </div>
            ) : (
              <nav
                aria-label="Explore categories"
                className="flex items-center justify-center gap-5 min-[1128px]:gap-7 flex-1"
              >
                {NAV_CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  const iconSrc = isActive && cat.activeIcon ? cat.activeIcon : cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onSelectCategory(cat.id)}
                      aria-current={isActive ? "page" : undefined}
                      className="group relative flex flex-col min-[1128px]:flex-row items-center gap-1 min-[1128px]:gap-2.5 py-2 cursor-pointer focus:outline-none"
                    >
                      <span className="w-10 h-10 flex items-center justify-center transition-transform duration-200 group-hover:scale-110 overflow-visible">
                        <img
                          src={iconSrc}
                          alt=""
                          className="w-10 h-10 object-contain scale-[1.48]"
                        />
                      </span>
                      <span
                        className={`text-[12px] min-[1128px]:text-[14px] leading-[18px] transition-colors ${
                          isActive
                            ? "font-semibold text-[#222222]"
                            : "font-medium text-[#6A6A6A] group-hover:text-[#222222]"
                        }`}
                      >
                        {cat.label}
                      </span>
                      {isActive && (
                        <span className="absolute -bottom-0.5 left-0 right-0 h-[3px] bg-[#222222] rounded-full" />
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Right: Become a host + Profile + Hamburger menu */}
            <div
              ref={menuRef}
              className="relative flex items-center justify-end gap-3 shrink-0 min-w-[102px] min-[1128px]:min-w-[200px]"
            >
              <button
                type="button"
                onClick={onOpenHost}
                className="hidden min-[1128px]:inline-flex items-center px-3.5 py-2.5 rounded-full text-[14px] font-medium text-[#222222] hover:bg-[#F2F2F2] transition-colors cursor-pointer whitespace-nowrap"
              >
                Become a host
              </button>

              <button
                type="button"
                onClick={onOpenAuth}
                aria-label="Log in or sign up"
                className="w-10 h-10 rounded-full bg-[#F2F2F2] hover:bg-[#EBEBEB] text-[#222222] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ProfileIcon className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Main navigation menu"
                aria-expanded={menuOpen}
                className="w-10 h-10 rounded-full bg-[#F2F2F2] hover:bg-[#EBEBEB] text-[#222222] flex items-center justify-center transition-colors cursor-pointer"
              >
                <HamburgerIcon className="w-4 h-4" />
              </button>

              {/* Hamburger Menu Dropdown */}
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[52px] w-[264px] bg-white rounded-[16px] shadow-[0_6px_24px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.06)] py-2.5 z-50 text-[#222222]"
                >
                  <Link
                    href="/wishlists"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="w-full flex items-center justify-between px-5 py-2.5 text-[14px] font-medium hover:bg-[#F7F7F7]"
                  >
                    <span>Wishlists</span>
                    {wishlistedIds.size > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FF385C] text-white text-[11px] font-semibold">
                        {wishlistedIds.size}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/trips"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="w-full flex items-center justify-between px-5 py-2.5 text-[14px] font-medium hover:bg-[#F7F7F7]"
                  >
                    <span>Trips</span>
                    {trips.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#222222] text-white text-[11px] font-semibold">
                        {trips.length}
                      </span>
                    )}
                  </Link>

                  <div className="my-2 border-t border-[#EBEBEB]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenCurrency();
                    }}
                    className="w-full flex items-center gap-3 px-5 py-2.5 text-[14px] hover:bg-[#F7F7F7] text-left cursor-pointer"
                  >
                    <GlobeIcon className="w-4 h-4 shrink-0" />
                    <span>Languages &amp; currency</span>
                  </button>

                  <Link
                    href="/info/help-center"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="w-full flex items-center gap-3 px-5 py-2.5 text-[14px] hover:bg-[#F7F7F7]"
                  >
                    <HelpCircleIcon className="w-4 h-4 shrink-0" />
                    <span>Help Center</span>
                  </Link>

                  <div className="my-2 border-t border-[#EBEBEB]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenHost();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-[#F7F7F7] text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-[14px] font-semibold text-[#222222]">Become a host</div>
                      <div className="text-[12px] text-[#6A6A6A] leading-[16px] mt-0.5">
                        It&apos;s easy to start hosting and earn extra income.
                      </div>
                    </div>
                    <img
                      src={HOST_FIGURINE_ICON}
                      alt=""
                      className="w-10 h-10 object-contain shrink-0"
                    />
                  </button>

                  <div className="my-2 border-t border-[#EBEBEB]" />

                  <Link
                    href="/info/refer-a-host"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="block px-5 py-2.5 text-[14px] hover:bg-[#F7F7F7]"
                  >
                    Refer a Host
                  </Link>
                  <Link
                    href="/info/find-a-co-host"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="block px-5 py-2.5 text-[14px] hover:bg-[#F7F7F7]"
                  >
                    Find a co-host
                  </Link>
                  <Link
                    href="/info/gift-cards"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="block px-5 py-2.5 text-[14px] hover:bg-[#F7F7F7]"
                  >
                    Gift cards
                  </Link>

                  <div className="my-2 border-t border-[#EBEBEB]" />

                  {user ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        signOut();
                      }}
                      className="w-full text-left px-5 py-2.5 text-[14px] font-medium text-[#C13515] hover:bg-[#F7F7F7] cursor-pointer"
                    >
                      Log out ({user.name})
                    </button>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAuth();
                      }}
                      className="w-full text-left px-5 py-2.5 text-[14px] hover:bg-[#F7F7F7] cursor-pointer"
                    >
                      Log in or sign up
                    </button>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Expanded Search Bar Row (hidden when compact) */}
          {!showCompact && (
            <div ref={searchRef} className="relative mx-auto max-w-[850px] mt-1">
              <div
                className={`flex items-center h-[66px] rounded-full border border-[#DDDDDD] transition-all ${
                  activePanel
                    ? "bg-[#EBEBEB] shadow-[0_6px_20px_rgba(0,0,0,0.12)]"
                    : "bg-white shadow-[0_3px_12px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.05)]"
                }`}
              >
                {/* WHERE segment */}
                <div
                  onClick={() => setActivePanel("where")}
                  className={`flex-1 min-w-0 h-full flex flex-col justify-center pl-8 pr-6 rounded-full cursor-pointer transition-colors ${
                    activePanel === "where"
                      ? "bg-white shadow-[0_6px_20px_rgba(0,0,0,0.12)]"
                      : "hover:bg-[#EBEBEB]"
                  }`}
                >
                  <label
                    htmlFor="airbnb-where-input"
                    className="text-[12px] font-medium leading-[16px] text-[#222222] cursor-pointer"
                  >
                    Where
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="airbnb-where-input"
                      type="text"
                      autoComplete="off"
                      value={search.destination}
                      onChange={(e) => {
                        onUpdateSearch({ ...search, destination: e.target.value });
                        setActivePanel("where");
                      }}
                      onFocus={() => setActivePanel("where")}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          setHighlightedIdx((i) =>
                            Math.min(autocompleteItems.length - 1, i + 1)
                          );
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          setHighlightedIdx((i) => Math.max(-1, i - 1));
                        } else if (e.key === "Enter") {
                          e.preventDefault();
                          if (highlightedIdx >= 0 && autocompleteItems[highlightedIdx]) {
                            const picked = autocompleteItems[highlightedIdx];
                            onUpdateSearch({ ...search, destination: picked.query });
                            handleSearchSubmit({ query: picked.query, lat: picked.lat, lng: picked.lng });
                          } else {
                            handleSearchSubmit({ query: search.destination });
                          }
                        }
                      }}
                      placeholder="Search US cities, states, neighborhoods"
                      className="w-full bg-transparent text-[14px] leading-[18px] text-[#222222] placeholder:text-[#6A6A6A] focus:outline-none truncate"
                    />
                    {search.destination && activePanel === "where" && (
                      <button
                        type="button"
                        aria-label="Clear destination"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateSearch({ ...search, destination: "" });
                        }}
                        className="w-5 h-5 rounded-full bg-[#EBEBEB] hover:bg-[#DDDDDD] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <CloseIcon className="w-2.5 h-2.5 text-[#222222]" />
                      </button>
                    )}
                  </div>
                </div>

                {!activePanel && <span className="h-8 w-[1px] bg-[#DDDDDD] shrink-0" />}

                {/* WHEN segment */}
                <button
                  type="button"
                  onClick={() => setActivePanel(activePanel === "when" ? null : "when")}
                  className={`w-[280px] h-full flex flex-col justify-center px-6 rounded-full text-left cursor-pointer transition-colors ${
                    activePanel === "when"
                      ? "bg-white shadow-[0_6px_20px_rgba(0,0,0,0.12)]"
                      : "hover:bg-[#EBEBEB]"
                  }`}
                >
                  <span className="text-[12px] font-medium leading-[16px] text-[#222222]">
                    When
                  </span>
                  <span
                    className={`text-[14px] leading-[18px] truncate ${
                      dateLabel ? "font-medium text-[#222222]" : "text-[#6A6A6A]"
                    }`}
                  >
                    {dateLabel || "Add dates"}
                  </span>
                </button>

                {!activePanel && <span className="h-8 w-[1px] bg-[#DDDDDD] shrink-0" />}

                {/* WHO segment + Search Button */}
                <div
                  onClick={() => setActivePanel(activePanel === "who" ? null : "who")}
                  className={`flex-1 min-w-0 h-full flex items-center justify-between pl-6 pr-2 rounded-full cursor-pointer transition-colors ${
                    activePanel === "who"
                      ? "bg-white shadow-[0_6px_20px_rgba(0,0,0,0.12)]"
                      : "hover:bg-[#EBEBEB]"
                  }`}
                >
                  <div className="min-w-0 flex flex-col justify-center">
                    <span className="text-[12px] font-medium leading-[16px] text-[#222222]">
                      Who
                    </span>
                    <span
                      className={`text-[14px] leading-[18px] truncate ${
                        guestLabel ? "font-medium text-[#222222]" : "text-[#6A6A6A]"
                      }`}
                    >
                      {guestLabel || "Add guests"}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-label="Search"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSearchSubmit();
                    }}
                    className={`h-[48px] rounded-full bg-gradient-to-r from-[#FF385C] to-[#D70466] hover:from-[#E61E4D] hover:to-[#BD1E59] text-white flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 ${
                      activePanel ? "px-5" : "w-[48px]"
                    }`}
                  >
                    <SearchIcon className="w-4 h-4" strokeWidth={4} />
                    {activePanel && <span className="text-[15px] font-semibold">Search</span>}
                  </button>
                </div>
              </div>

              {/* POPOVER: WHERE (Live USA Autocomplete) */}
              {activePanel === "where" && (
                <div
                  role="listbox"
                  aria-label="USA location suggestions"
                  className="absolute left-0 top-[78px] w-[440px] max-h-[500px] overflow-y-auto bg-white rounded-[32px] shadow-[0_6px_28px_rgba(0,0,0,0.16),0_0_0_1px_rgba(0,0,0,0.04)] p-6 z-50"
                >
                  <div className="flex items-center justify-between px-2 mb-3">
                    <span className="text-[12px] font-medium text-[#222222]">
                      {search.destination.trim()
                        ? `Matching USA locations`
                        : "Suggested USA destinations"}
                    </span>
                    {loadingLocations && (
                      <span className="text-[11px] text-[#6A6A6A]">Searching...</span>
                    )}
                  </div>
                  {autocompleteItems.length === 0 ? (
                    <div className="px-2 py-4 text-[14px] text-[#6A6A6A]">
                      No exact US city match for &ldquo;{search.destination}&rdquo;. Press Enter to search all listings.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {autocompleteItems.map((dest, idx) => (
                        <button
                          key={dest.id}
                          type="button"
                          role="option"
                          aria-selected={idx === highlightedIdx}
                          onClick={() => {
                            onUpdateSearch({ ...search, destination: dest.query });
                            handleSearchSubmit({ query: dest.query, lat: dest.lat, lng: dest.lng });
                          }}
                          className={`flex items-center gap-4 px-2 py-2 rounded-[12px] text-left cursor-pointer transition-colors ${
                            idx === highlightedIdx ? "bg-[#F2F2F2]" : "hover:bg-[#F7F7F7]"
                          }`}
                        >
                          <div className="w-12 h-12 rounded-[12px] bg-[#F7F7F7] flex items-center justify-center shrink-0 overflow-hidden">
                            <img src={dest.icon} alt="" className="w-10 h-10 object-contain" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[14px] font-medium text-[#222222] truncate">
                              {dest.name}
                            </div>
                            <div className="text-[13px] text-[#6A6A6A] truncate">
                              {dest.subtitle}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* POPOVER: WHEN */}
              {activePanel === "when" && (
                <div className="absolute left-0 right-0 top-[78px] bg-white rounded-[32px] shadow-[0_6px_28px_rgba(0,0,0,0.16),0_0_0_1px_rgba(0,0,0,0.04)] px-8 py-7 z-50">
                  {/* Dates / Flexible pill switch */}
                  <div className="flex justify-center mb-7">
                    <div className="inline-flex bg-[#EBEBEB] p-1 rounded-full">
                      {(["dates", "flexible"] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setDateTab(tab)}
                          className={`px-9 py-2 rounded-full text-[14px] font-medium transition-all cursor-pointer ${
                            dateTab === tab
                              ? "bg-white text-[#222222] shadow-sm"
                              : "text-[#222222] hover:bg-black/5"
                          }`}
                        >
                          {tab === "dates" ? "Dates" : "Flexible"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {dateTab === "dates" ? (
                    <>
                      <div className="grid grid-cols-2 gap-12">
                        {/* December 2026 */}
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <span className="w-8 h-8 flex items-center justify-center text-[#DDDDDD]">
                              <ChevronLeftIcon className="w-3 h-3" />
                            </span>
                            <h3 className="text-[16px] font-semibold text-[#222222]">
                              December 2026
                            </h3>
                            <span className="w-8" />
                          </div>
                          <div className="grid grid-cols-7 text-center text-[12px] font-medium text-[#6A6A6A] mb-2">
                            {WEEKDAYS.map((d, i) => (
                              <span key={i} className="py-1">
                                {d}
                              </span>
                            ))}
                          </div>
                          <div className="grid grid-cols-7 gap-y-1 text-center text-[14px]">
                            <span />
                            <span />
                            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                              const disabled = day < 11;
                              const isSelected = search.checkIn === day || search.checkOut === day;
                              const inRange =
                                search.checkIn !== null &&
                                search.checkOut !== null &&
                                day > search.checkIn &&
                                day < search.checkOut;
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => handleDayClick(day)}
                                  className={`h-10 w-10 mx-auto rounded-full font-medium transition-colors ${
                                    disabled
                                      ? "text-[#CCCCCC] cursor-default"
                                      : isSelected
                                        ? "bg-[#222222] text-white cursor-pointer"
                                        : inRange
                                          ? "bg-[#F2F2F2] text-[#222222] cursor-pointer"
                                          : "text-[#222222] hover:border hover:border-[#222222] cursor-pointer"
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* January 2027 */}
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <span className="w-8" />
                            <h3 className="text-[16px] font-semibold text-[#222222]">
                              January 2027
                            </h3>
                            <span className="w-8 h-8 flex items-center justify-center text-[#222222]">
                              <ChevronRightIcon className="w-3 h-3" />
                            </span>
                          </div>
                          <div className="grid grid-cols-7 text-center text-[12px] font-medium text-[#6A6A6A] mb-2">
                            {WEEKDAYS.map((d, i) => (
                              <span key={i} className="py-1">
                                {d}
                              </span>
                            ))}
                          </div>
                          <div className="grid grid-cols-7 gap-y-1 text-center text-[14px]">
                            <span />
                            <span />
                            <span />
                            <span />
                            <span />
                            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                              const dayIdx = 31 + day;
                              const isSelected =
                                search.checkIn === dayIdx || search.checkOut === dayIdx;
                              const inRange =
                                search.checkIn !== null &&
                                search.checkOut !== null &&
                                dayIdx > search.checkIn &&
                                dayIdx < search.checkOut;
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  onClick={() => handleDayClick(dayIdx)}
                                  className={`h-10 w-10 mx-auto rounded-full font-medium transition-colors cursor-pointer ${
                                    isSelected
                                      ? "bg-[#222222] text-white"
                                      : inRange
                                        ? "bg-[#F2F2F2] text-[#222222]"
                                        : "text-[#222222] hover:border hover:border-[#222222]"
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Flexibility Chips */}
                      <div className="flex flex-wrap items-center gap-2 mt-6 pt-2">
                        {FLEX_OPTIONS.map((opt) => {
                          const active = search.flexibility === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => onUpdateSearch({ ...search, flexibility: opt })}
                              className={`px-4 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                                active
                                  ? "border-2 border-[#222222] font-medium text-[#222222] bg-[#F7F7F7]"
                                  : "border border-[#DDDDDD] text-[#222222] hover:border-[#222222]"
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="py-6 text-center">
                      <div className="text-[16px] font-semibold text-[#222222] mb-4">
                        How long would you like to stay?
                      </div>
                      <div className="flex items-center justify-center gap-3">
                        {(["Weekend", "Week", "Month"] as const).map((len) => (
                          <button
                            key={len}
                            type="button"
                            onClick={() => setFlexibleLength(len)}
                            className={`px-6 py-2.5 rounded-full text-[14px] font-medium transition-colors cursor-pointer ${
                              flexibleLength === len
                                ? "border-2 border-[#222222] bg-[#F7F7F7]"
                                : "border border-[#DDDDDD] hover:border-[#222222]"
                            }`}
                          >
                            {len}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* POPOVER: WHO */}
              {activePanel === "who" && (
                <div className="absolute right-0 top-[78px] w-[406px] bg-white rounded-[32px] shadow-[0_6px_28px_rgba(0,0,0,0.16),0_0_0_1px_rgba(0,0,0,0.04)] px-8 py-4 z-50">
                  {(
                    [
                      { key: "adults", title: "Adults", subtitle: "Ages 13 or above" },
                      { key: "children", title: "Children", subtitle: "Ages 2 – 12" },
                      { key: "infants", title: "Infants", subtitle: "Under 2" },
                      { key: "pets", title: "Pets", subtitle: "Bringing a service animal?", underline: true },
                    ] as const
                  ).map((row, idx) => {
                    const count = search.guests[row.key];
                    return (
                      <div
                        key={row.key}
                        className={`flex items-center justify-between py-5 ${
                          idx < 3 ? "border-b border-[#EBEBEB]" : ""
                        }`}
                      >
                        <div>
                          <div className="text-[16px] font-semibold text-[#222222]">
                            {row.title}
                          </div>
                          <div
                            className={`text-[14px] text-[#6A6A6A] ${
                              "underline" in row && row.underline ? "underline" : ""
                            }`}
                          >
                            {row.subtitle}
                          </div>
                        </div>
                        <div className="flex items-center gap-3.5">
                          <button
                            type="button"
                            disabled={count === 0}
                            onClick={() => adjustGuest(row.key, -1)}
                            aria-label={`Decrease ${row.title}`}
                            className={`w-8 h-8 rounded-full border flex items-center justify-center text-[18px] leading-none transition-colors ${
                              count === 0
                                ? "border-[#EBEBEB] text-[#DDDDDD] cursor-not-allowed"
                                : "border-[#B0B0B0] text-[#6A6A6A] hover:border-[#222222] hover:text-[#222222] cursor-pointer"
                            }`}
                          >
                            −
                          </button>
                          <span className="w-5 text-center text-[15px] tabular-nums text-[#222222]">
                            {count}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustGuest(row.key, 1)}
                            aria-label={`Increase ${row.title}`}
                            className="w-8 h-8 rounded-full border border-[#B0B0B0] text-[#6A6A6A] hover:border-[#222222] hover:text-[#222222] flex items-center justify-center text-[18px] leading-none transition-colors cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ================= MOBILE HEADER (< 744px) ================= */}
      <div className="min-[744px]:hidden sticky top-0 z-40 bg-white">
        {/* Dismissible "Get the app" Banner */}
        {showAppBanner && !isScrolled && (
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-white">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                aria-label="Dismiss app banner"
                onClick={() => setShowAppBanner(false)}
                className="text-[#6A6A6A] p-0.5 cursor-pointer shrink-0"
              >
                <CloseIcon className="w-3 h-3" />
              </button>
              <div className="w-9 h-9 rounded-[9px] bg-[#FF385C] text-white flex items-center justify-center shrink-0">
                <AirbnbBeloMark className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[#222222] leading-[18px]">
                  Get the app
                </div>
                <div className="text-[12px] text-[#6A6A6A] leading-[16px] whitespace-nowrap">
                  The fastest, easiest way to book with HavenUSA
                </div>
              </div>
            </div>
            <Link
              href="/info/mobile-app"
              className="px-3 py-1.5 rounded-full bg-[#0070F3] text-white text-[12px] font-semibold tracking-wide shrink-0"
            >
              USE APP
            </Link>
          </div>
        )}

        {/* Mobile Sticky Search Pill */}
        <div className="px-6 pt-2 pb-3 bg-white">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(true)}
            className="w-full h-[54px] rounded-full bg-white border border-[#EBEBEB] shadow-[0_3px_12px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center gap-2.5 text-[15px] font-medium text-[#222222] cursor-pointer"
          >
            <SearchIcon className="w-3.5 h-3.5" strokeWidth={4.5} />
            <span>{search.destination || "Start your search"}</span>
          </button>
        </div>

        {/* Mobile Horizontal 3D Tactile Category Pills */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar px-6 pb-3.5 border-b border-[#F0F0F0]">
          {NAV_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            const iconSrc = isActive && cat.activeIcon ? cat.activeIcon : cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`inline-flex items-center gap-2 h-[38px] px-3.5 rounded-full shrink-0 text-[14px] font-medium text-[#222222] cursor-pointer transition-all ${
                  isActive ? "airbnb-mobile-pill-active" : "airbnb-mobile-pill"
                }`}
              >
                <span className="w-6 h-6 flex items-center justify-center overflow-visible">
                  <img src={iconSrc} alt="" className="w-6 h-6 object-contain scale-[1.42]" />
                </span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Fullscreen Search Sheet */}
      {mobileSearchOpen && (
        <div className="fixed inset-0 z-50 bg-[#F7F7F7] flex flex-col min-[744px]:hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              aria-label="Close search"
              className="w-9 h-9 rounded-full bg-white border border-[#DDDDDD] flex items-center justify-center text-[#222222]"
            >
              <CloseIcon className="w-3.5 h-3.5" />
            </button>
            <span className="text-[15px] font-semibold text-[#222222]">Where to?</span>
            <span className="w-9" />
          </div>
          <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-4">
            <div className="bg-white rounded-[20px] p-5 shadow-sm border border-[#EBEBEB]">
              <h2 className="text-[22px] font-semibold text-[#222222] mb-3">Where?</h2>
              <div className="flex items-center gap-3 px-4 h-12 rounded-[12px] border border-[#B0B0B0] bg-white">
                <SearchIcon className="w-4 h-4 text-[#222222]" strokeWidth={4} />
                <input
                  type="text"
                  value={search.destination}
                  onChange={(e) => onUpdateSearch({ ...search, destination: e.target.value })}
                  placeholder="Search destinations"
                  className="w-full text-[14px] focus:outline-none"
                />
              </div>
              <div className="mt-4 space-y-1">
                {autocompleteItems.slice(0, 7).map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => {
                      onUpdateSearch({ ...search, destination: dest.query });
                      handleSearchSubmit({ query: dest.query, lat: dest.lat, lng: dest.lng });
                    }}
                    className="w-full flex items-center gap-3.5 py-2 text-left"
                  >
                    <div className="w-11 h-11 rounded-[10px] bg-[#F7F7F7] flex items-center justify-center shrink-0">
                      <img src={dest.icon} alt="" className="w-9 h-9 object-contain" />
                    </div>
                    <div>
                      <div className="text-[14px] font-medium text-[#222222]">{dest.name}</div>
                      <div className="text-[13px] text-[#6A6A6A]">{dest.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white border-t border-[#EBEBEB] px-6 py-3.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                onUpdateSearch({
                  destination: "",
                  checkIn: null,
                  checkOut: null,
                  flexibility: "Exact dates",
                  guests: { adults: 0, children: 0, infants: 0, pets: 0 },
                })
              }
              className="text-[15px] font-semibold underline text-[#222222]"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => handleSearchSubmit()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-[#FF385C] text-white text-[15px] font-semibold"
            >
              <SearchIcon className="w-4 h-4" strokeWidth={4} />
              Search
            </button>
          </div>
        </div>
      )}
    </>
  );
}
