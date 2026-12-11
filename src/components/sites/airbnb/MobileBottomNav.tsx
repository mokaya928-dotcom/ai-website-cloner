"use client";

import React from "react";
import { HeartOutlineIcon, ProfileIcon, SearchIcon } from "./icons";

interface MobileBottomNavProps {
  activeTab: "explore" | "wishlists";
  wishlistCount: number;
  onSelectExplore: () => void;
  onSelectWishlists: () => void;
  onOpenAuth: () => void;
}

export function MobileBottomNav({
  activeTab,
  wishlistCount,
  onSelectExplore,
  onSelectWishlists,
  onOpenAuth,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="min-[744px]:hidden fixed bottom-0 left-0 right-0 z-40 h-[65px] bg-white border-t border-[#EBEBEB] flex items-center justify-center gap-12 px-6"
    >
      <button
        type="button"
        onClick={onSelectExplore}
        className={`flex flex-col items-center justify-center gap-1 cursor-pointer ${
          activeTab === "explore" ? "text-[#FF385C]" : "text-[#6A6A6A]"
        }`}
      >
        <SearchIcon className="w-6 h-6" strokeWidth={2.6} />
        <span className="text-[11px] font-medium leading-[12px]">Explore</span>
      </button>

      <button
        type="button"
        onClick={onSelectWishlists}
        className={`relative flex flex-col items-center justify-center gap-1 cursor-pointer ${
          activeTab === "wishlists" ? "text-[#FF385C]" : "text-[#6A6A6A]"
        }`}
      >
        <HeartOutlineIcon className="w-6 h-6" />
        {wishlistCount > 0 && (
          <span className="absolute -top-1 right-0 min-w-[16px] h-[16px] px-1 rounded-full bg-[#FF385C] text-white text-[10px] font-semibold flex items-center justify-center">
            {wishlistCount}
          </span>
        )}
        <span className="text-[11px] font-medium leading-[12px]">Wishlists</span>
      </button>

      <button
        type="button"
        onClick={onOpenAuth}
        className="flex flex-col items-center justify-center gap-1 text-[#6A6A6A] cursor-pointer"
      >
        <ProfileIcon className="w-6 h-6" />
        <span className="text-[11px] font-medium leading-[12px]">Log in</span>
      </button>
    </nav>
  );
}
