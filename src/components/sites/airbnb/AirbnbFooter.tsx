"use client";

import React, { useState } from "react";
import {
  ChevronDownIcon,
  FacebookIcon,
  GlobeIcon,
  InstagramIcon,
  PrivacyChoicesIcon,
  XIcon,
} from "./icons";
import { FOOTER_COLUMNS, INSPIRATION_TABS } from "@/data/airbnb/catalog";
import type { CurrencyOption } from "@/types/airbnb";

interface AirbnbFooterProps {
  currency: CurrencyOption;
  onOpenCurrency: () => void;
}

export function AirbnbFooter({ currency, onOpenCurrency }: AirbnbFooterProps) {
  const [activeTabId, setActiveTabId] = useState(INSPIRATION_TABS[0].id);
  const [expanded, setExpanded] = useState(false);

  const activeTab =
    INSPIRATION_TABS.find((t) => t.id === activeTabId) ?? INSPIRATION_TABS[0];

  const collapsedCount = 17;
  const canShowMore = activeTab.items.length > collapsedCount && !expanded;
  const visibleItems = canShowMore
    ? activeTab.items.slice(0, collapsedCount)
    : activeTab.items;

  return (
    <footer className="w-full bg-[#F7F7F7] border-t border-[#EBEBEB] mt-10 pb-[68px] min-[744px]:pb-0">
      {/* Inspiration for future getaways */}
      <div className="w-full px-6 min-[950px]:px-10 min-[1200px]:px-12 pt-12 pb-12 border-b border-[#DDDDDD]">
        <h2 className="text-[22px] font-semibold leading-[26px] tracking-[-0.015em] text-[#222222] mb-4">
          Inspiration for future getaways
        </h2>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Inspiration for future getaways"
          className="flex items-center gap-6 overflow-x-auto no-scrollbar border-b border-[#DDDDDD]"
        >
          {INSPIRATION_TABS.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTabId(tab.id);
                  setExpanded(false);
                }}
                className={`relative pb-3.5 text-[14px] leading-[18px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? "font-semibold text-[#222222]"
                    : "font-medium text-[#6A6A6A] hover:text-[#222222]"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Destination Links Grid */}
        <div
          role="tabpanel"
          className="grid grid-cols-2 min-[744px]:grid-cols-3 min-[1128px]:grid-cols-6 gap-x-6 gap-y-6 pt-8"
        >
          {visibleItems.map((item, idx) => (
            <a
              key={`${item.title}-${idx}`}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col min-w-0"
            >
              <span className="text-[14px] font-medium leading-[18px] text-[#222222] truncate group-hover:underline">
                {item.title}
              </span>
              {item.subtitle && (
                <span className="text-[14px] font-normal leading-[18px] text-[#6A6A6A] truncate mt-0.5">
                  {item.subtitle}
                </span>
              )}
            </a>
          ))}

          {canShowMore && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-1.5 text-[14px] font-medium leading-[18px] text-[#222222] hover:underline self-start cursor-pointer"
            >
              <span>Show more</span>
              <ChevronDownIcon className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Support / Hosting / Airbnb 3-Column Directory */}
      <div className="w-full px-6 min-[950px]:px-10 min-[1200px]:px-12 py-12 border-b border-[#DDDDDD]">
        <div className="grid grid-cols-1 min-[950px]:grid-cols-3 gap-10">
          {FOOTER_COLUMNS.map((col, colIdx) => (
            <section
              key={col.heading}
              className={
                colIdx < FOOTER_COLUMNS.length - 1
                  ? "pb-8 border-b border-[#DDDDDD] min-[950px]:pb-0 min-[950px]:border-b-0"
                  : ""
              }
            >
              <h3 className="text-[14px] font-semibold leading-[18px] text-[#222222] mb-3.5">
                {col.heading}
              </h3>
              <ul className="space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[14px] font-normal leading-[18px] text-[#222222] hover:underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      {/* Bottom Legal, Language/Currency & Social Bar */}
      <div className="w-full px-6 min-[950px]:px-10 min-[1200px]:px-12 py-6">
        <div className="flex flex-col-reverse min-[950px]:flex-row items-start min-[950px]:items-center justify-between gap-4">
          {/* Left Legal Links */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] leading-[18px] text-[#222222]">
            <span>© 2026 Airbnb, Inc.</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://www.airbnb.com/help/article/2855"
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              Privacy
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://www.airbnb.com/terms"
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              Terms
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://www.airbnb.com/help/sale-share-opt-out"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 hover:underline"
            >
              <span>Your Privacy Choices</span>
              <PrivacyChoicesIcon />
            </a>
          </div>

          {/* Right Utility & Social */}
          <div className="flex flex-wrap items-center gap-6 text-[14px] font-medium leading-[18px] text-[#222222]">
            <button
              type="button"
              onClick={onOpenCurrency}
              className="inline-flex items-center gap-2 hover:underline cursor-pointer"
            >
              <GlobeIcon className="w-4 h-4" />
              <span>English (US)</span>
            </button>

            <button
              type="button"
              onClick={onOpenCurrency}
              className="hover:underline cursor-pointer"
            >
              {currency.code}
            </button>

            <div className="flex items-center gap-5">
              <a
                href="https://www.facebook.com/airbnb"
                target="_blank"
                rel="noreferrer"
                aria-label="Navigate to Facebook"
                className="text-[#222222] hover:opacity-70 transition-opacity"
              >
                <FacebookIcon className="w-4 h-4" />
              </a>
              <a
                href="https://twitter.com/airbnb"
                target="_blank"
                rel="noreferrer"
                aria-label="Navigate to Twitter"
                className="text-[#222222] hover:opacity-70 transition-opacity"
              >
                <XIcon className="w-4 h-4" />
              </a>
              <a
                href="https://instagram.com/airbnb"
                target="_blank"
                rel="noreferrer"
                aria-label="Navigate to Instagram"
                className="text-[#222222] hover:opacity-70 transition-opacity"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
