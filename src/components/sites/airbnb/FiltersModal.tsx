"use client";

import React, { useState } from "react";
import { Home, Building2, Trees, Castle, Landmark, Sparkles } from "lucide-react";
import { CloseIcon } from "./icons";

export interface ListingFilters {
  minPrice: number;
  maxPrice: number;
  bedrooms: number; // 0 = Any
  beds: number;
  baths: number;
  guestFavoriteOnly: boolean;
  propertyType: string; // "" = Any
  amenities: string[];
}

export const DEFAULT_FILTERS: ListingFilters = {
  minPrice: 0,
  maxPrice: 10000,
  bedrooms: 0,
  beds: 0,
  baths: 0,
  guestFavoriteOnly: false,
  propertyType: "",
  amenities: [],
};

export function countActiveFilters(f: ListingFilters): number {
  let c = 0;
  if (f.minPrice > 0 || f.maxPrice < 10000) c++;
  if (f.bedrooms > 0) c++;
  if (f.beds > 0) c++;
  if (f.baths > 0) c++;
  if (f.guestFavoriteOnly) c++;
  if (f.propertyType) c++;
  c += f.amenities.length;
  return c;
}

interface FiltersModalProps {
  open: boolean;
  filters: ListingFilters;
  matchCount: number;
  onApply: (next: ListingFilters) => void;
  onClose: () => void;
}

const PROPERTY_TYPES = [
  { id: "Home", label: "House", icon: Home },
  { id: "Apartment", label: "Apartment", icon: Building2 },
  { id: "Cabin", label: "Cabin", icon: Trees },
  { id: "Villa", label: "Villa", icon: Castle },
  { id: "Condo", label: "Condo", icon: Landmark },
  { id: "Guesthouse", label: "Guesthouse", icon: Sparkles },
];

const AMENITY_OPTIONS = [
  "Wifi",
  "Kitchen",
  "Pool",
  "Hot tub",
  "Air conditioning",
  "Free parking",
  "Dedicated workspace",
  "Washer",
  "Self check-in",
];

const HISTOGRAM_BARS = [
  14, 22, 34, 48, 65, 82, 95, 88, 72, 60, 48, 42, 35, 28, 22, 18, 14, 10, 8, 6,
];

export function FiltersModal({
  open,
  filters,
  matchCount,
  onApply,
  onClose,
}: FiltersModalProps) {
  const [draft, setDraft] = useState<ListingFilters>(filters);

  if (!open) return null;

  const toggleAmenity = (a: string) => {
    setDraft((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(a)
        ? prev.amenities.filter((x) => x !== a)
        : [...prev.amenities, a],
    }));
  };

  return (
    <div
      className="fixed inset-0 z-[700] bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Filters"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[680px] max-h-[88vh] flex flex-col bg-white rounded-[20px] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="relative flex items-center justify-center h-[64px] border-b border-[#EBEBEB] px-6 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="absolute left-5 w-8 h-8 rounded-full hover:bg-[#F7F7F7] flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
          <span className="text-[16px] font-semibold text-[#222222]">Filters</span>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Price Range */}
          <section className="pb-7 border-b border-[#EBEBEB]">
            <h3 className="text-[18px] font-semibold text-[#222222] mb-1">
              Price range
            </h3>
            <p className="text-[13px] text-[#6A6A6A] mb-5">
              2-night stay prices in USD, all fees included
            </p>

            {/* Visual Distribution Histogram */}
            <div className="flex items-end gap-1 h-[64px] px-2 mb-4">
              {HISTOGRAM_BARS.map((height, idx) => {
                const bucketPrice = idx * 500;
                const active =
                  bucketPrice >= draft.minPrice && bucketPrice <= draft.maxPrice;
                return (
                  <div
                    key={idx}
                    style={{ height: `${height}%` }}
                    className={`flex-1 rounded-t-[3px] transition-colors ${
                      active ? "bg-[#FF385C]" : "bg-[#DDDDDD]"
                    }`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-[12px] border border-[#B0B0B0] px-3.5 py-2">
                <label className="block text-[11px] text-[#6A6A6A]">Minimum</label>
                <div className="flex items-center gap-1 text-[15px] font-medium">
                  <span>$</span>
                  <input
                    type="number"
                    min={0}
                    max={draft.maxPrice}
                    step={50}
                    value={draft.minPrice}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        minPrice: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full focus:outline-none"
                  />
                </div>
              </div>
              <div className="rounded-[12px] border border-[#B0B0B0] px-3.5 py-2">
                <label className="block text-[11px] text-[#6A6A6A]">Maximum</label>
                <div className="flex items-center gap-1 text-[15px] font-medium">
                  <span>$</span>
                  <input
                    type="number"
                    min={draft.minPrice}
                    max={20000}
                    step={50}
                    value={draft.maxPrice}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        maxPrice: Math.max(d.minPrice, Number(e.target.value) || 10000),
                      }))
                    }
                    className="w-full focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Rooms & Beds */}
          <section className="pb-7 border-b border-[#EBEBEB] space-y-5">
            <h3 className="text-[18px] font-semibold text-[#222222]">
              Rooms and beds
            </h3>
            {(
              [
                { key: "bedrooms", label: "Bedrooms" },
                { key: "beds", label: "Beds" },
                { key: "baths", label: "Bathrooms" },
              ] as const
            ).map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-4">
                <span className="text-[15px] text-[#222222]">{row.label}</span>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3, 4].map((n) => {
                    const active = draft[row.key] === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setDraft((d) => ({ ...d, [row.key]: n }))}
                        className={`min-w-[44px] h-[36px] px-3 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                          active
                            ? "bg-[#222222] text-white"
                            : "border border-[#DDDDDD] text-[#222222] hover:border-[#222222]"
                        }`}
                      >
                        {n === 0 ? "Any" : `${n}+`}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          {/* Top-tier stays */}
          <section className="pb-7 border-b border-[#EBEBEB]">
            <h3 className="text-[18px] font-semibold text-[#222222] mb-4">
              Standout stays
            </h3>
            <button
              type="button"
              onClick={() =>
                setDraft((d) => ({
                  ...d,
                  guestFavoriteOnly: !d.guestFavoriteOnly,
                }))
              }
              className={`w-full flex items-center justify-between p-4 rounded-[14px] border-2 text-left transition-colors cursor-pointer ${
                draft.guestFavoriteOnly
                  ? "border-[#222222] bg-[#F7F7F7]"
                  : "border-[#DDDDDD] hover:border-[#222222]"
              }`}
            >
              <div>
                <div className="text-[15px] font-semibold text-[#222222]">
                  Guest favorite
                </div>
                <div className="text-[13px] text-[#6A6A6A]">
                  The most loved US homes on HavenUSA Stays, according to guests
                </div>
              </div>
              <span
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  draft.guestFavoriteOnly
                    ? "bg-[#222222] border-[#222222] text-white"
                    : "border-[#B0B0B0]"
                }`}
              >
                {draft.guestFavoriteOnly ? "✓" : ""}
              </span>
            </button>
          </section>

          {/* Property Type */}
          <section className="pb-7 border-b border-[#EBEBEB]">
            <h3 className="text-[18px] font-semibold text-[#222222] mb-4">
              Property type
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PROPERTY_TYPES.map((pt) => {
                const Icon = pt.icon;
                const active = draft.propertyType === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        propertyType: d.propertyType === pt.id ? "" : pt.id,
                      }))
                    }
                    className={`flex flex-col items-start gap-2.5 p-4 rounded-[14px] border-2 transition-colors cursor-pointer ${
                      active
                        ? "border-[#222222] bg-[#F7F7F7]"
                        : "border-[#DDDDDD] hover:border-[#222222]"
                    }`}
                  >
                    <Icon className="w-6 h-6 text-[#222222] stroke-[1.6]" />
                    <span className="text-[14px] font-semibold text-[#222222]">
                      {pt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Amenities */}
          <section>
            <h3 className="text-[18px] font-semibold text-[#222222] mb-4">
              Amenities
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {AMENITY_OPTIONS.map((amenity) => {
                const active = draft.amenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`px-4 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#222222] text-white"
                        : "border border-[#DDDDDD] text-[#222222] hover:border-[#222222]"
                    }`}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#EBEBEB] bg-white shrink-0">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_FILTERS)}
            className="text-[15px] font-semibold underline text-[#222222] cursor-pointer"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="px-6 py-3 rounded-[10px] bg-[#222222] hover:bg-black text-white text-[15px] font-semibold cursor-pointer"
          >
            Show {matchCount > 0 ? `${matchCount} ` : ""}places
          </button>
        </div>
      </div>
    </div>
  );
}
