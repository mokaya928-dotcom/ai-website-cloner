"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { CURRENCIES } from "@/lib/airbnb/currency";
import type { CurrencyOption, ListingItem } from "@/types/airbnb";

export interface SavedTrip {
  id: string;
  confirmationCode: string;
  roomId: string;
  roomTitle: string;
  roomImage: string;
  city: string;
  checkInLabel: string;
  checkOutLabel: string;
  nights: number;
  guests: number;
  totalUsd: number;
  depositPercent?: number;
  depositUsd?: number;
  balanceDueUsd?: number;
  discountUsd?: number;
  promoCode?: string;
  paymentMethod?: string;
  guestName?: string;
  guestEmail?: string;
  status: string;
  createdAt: string;
}

export interface LocalUser {
  name: string;
  contact: string;
  email?: string;
  phone?: string;
}

interface PersistedState {
  currencyCode: CurrencyOption["code"];
  wishlistedItems: Record<string, ListingItem>;
  trips: SavedTrip[];
  user: LocalUser | null;
}

interface AirbnbStoreValue {
  currency: CurrencyOption;
  setCurrency: (c: CurrencyOption) => void;
  wishlistedItems: Record<string, ListingItem>;
  wishlistedIds: Set<string>;
  toggleWishlist: (listing: ListingItem) => void;
  trips: SavedTrip[];
  addTrip: (trip: SavedTrip) => void;
  cancelTrip: (id: string) => void;
  user: LocalUser | null;
  signIn: (u: LocalUser) => void;
  signOut: () => void;
}

const STORAGE_KEY = "airbnb_usa_clone_store_v1";

const DEFAULT_PERSISTED: PersistedState = {
  currencyCode: "USD",
  wishlistedItems: {},
  trips: [],
  user: null,
};

let cachedRaw: string | null = null;
let cachedParsed: PersistedState = DEFAULT_PERSISTED;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) emitChange();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getSnapshot(): PersistedState {
  if (typeof window === "undefined") return DEFAULT_PERSISTED;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = DEFAULT_PERSISTED;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    cachedParsed = {
      currencyCode: parsed.currencyCode ?? "USD",
      wishlistedItems: parsed.wishlistedItems ?? {},
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      user: parsed.user ?? null,
    };
    return cachedParsed;
  } catch {
    return DEFAULT_PERSISTED;
  }
}

function getServerSnapshot(): PersistedState {
  return DEFAULT_PERSISTED;
}

function writeState(updater: (prev: PersistedState) => PersistedState) {
  const next = updater(getSnapshot());
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedParsed = next;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    }
  } catch {
    cachedParsed = next;
  }
  emitChange();
}

const AirbnbStoreContext = createContext<AirbnbStoreValue | null>(null);

export function AirbnbStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const currency = useMemo(
    () => CURRENCIES.find((c) => c.code === state.currencyCode) ?? CURRENCIES[0],
    [state.currencyCode]
  );

  const setCurrency = useCallback((c: CurrencyOption) => {
    writeState((prev) => ({ ...prev, currencyCode: c.code }));
  }, []);

  const toggleWishlist = useCallback((listing: ListingItem) => {
    writeState((prev) => {
      if (prev.wishlistedItems[listing.id]) {
        const next = { ...prev.wishlistedItems };
        delete next[listing.id];
        return { ...prev, wishlistedItems: next };
      }
      return {
        ...prev,
        wishlistedItems: { ...prev.wishlistedItems, [listing.id]: listing },
      };
    });
  }, []);

  const addTrip = useCallback((trip: SavedTrip) => {
    writeState((prev) => ({ ...prev, trips: [trip, ...prev.trips] }));
  }, []);

  const cancelTrip = useCallback((id: string) => {
    writeState((prev) => ({
      ...prev,
      trips: prev.trips.filter((t) => t.id !== id),
    }));
  }, []);

  const signIn = useCallback((u: LocalUser) => {
    writeState((prev) => ({ ...prev, user: u }));
  }, []);

  const signOut = useCallback(() => {
    writeState((prev) => ({ ...prev, user: null }));
  }, []);

  const wishlistedIds = useMemo(
    () => new Set(Object.keys(state.wishlistedItems)),
    [state.wishlistedItems]
  );

  const value = useMemo<AirbnbStoreValue>(
    () => ({
      currency,
      setCurrency,
      wishlistedItems: state.wishlistedItems,
      wishlistedIds,
      toggleWishlist,
      trips: state.trips,
      addTrip,
      cancelTrip,
      user: state.user,
      signIn,
      signOut,
    }),
    [
      currency,
      setCurrency,
      state.wishlistedItems,
      wishlistedIds,
      toggleWishlist,
      state.trips,
      addTrip,
      cancelTrip,
      state.user,
      signIn,
      signOut,
    ]
  );

  return (
    <AirbnbStoreContext.Provider value={value}>
      {children}
    </AirbnbStoreContext.Provider>
  );
}

export function useAirbnbStore(): AirbnbStoreValue {
  const ctx = useContext(AirbnbStoreContext);
  if (!ctx) {
    throw new Error("useAirbnbStore must be used inside AirbnbStoreProvider");
  }
  return ctx;
}
