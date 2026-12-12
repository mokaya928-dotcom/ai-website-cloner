"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
  guestPhone?: string;
  guestLocation?: string;
  preferredContact?: string;
  status: string;
  createdAt: string;
}

export interface LocalUser {
  id?: string;
  name: string;
  contact: string;
  email?: string;
  phone?: string;
  avatar?: string;
  provider?: "email" | "google";
  verified?: boolean;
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
  googleConfigured: boolean;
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
  const [googleConfigured, setGoogleConfigured] = React.useState(false);

  // Sync client store with real HTTP-only server session on mount
  useEffect(() => {
    let cancelled = false;
    async function syncSession() {
      try {
        const res = await fetch("/api/auth/me", { credentials: "same-origin" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          authenticated?: boolean;
          googleConfigured?: boolean;
          user?: {
            id: string;
            name: string;
            email: string;
            phone?: string;
            avatar?: string;
            provider?: "email" | "google";
            verified?: boolean;
          } | null;
        };
        if (cancelled) return;
        setGoogleConfigured(Boolean(data.googleConfigured));
        if (data.authenticated && data.user) {
          const serverUser: LocalUser = {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            contact: data.user.email,
            phone: data.user.phone,
            avatar: data.user.avatar,
            provider: data.user.provider,
            verified: Boolean(data.user.verified),
          };
          writeState((prev) => {
            if (
              prev.user?.id === serverUser.id &&
              prev.user?.email === serverUser.email &&
              prev.user?.name === serverUser.name &&
              prev.user?.avatar === serverUser.avatar
            ) {
              return prev;
            }
            return { ...prev, user: serverUser };
          });
        } else {
          // If local user had a server id that is no longer authenticated, clear it
          writeState((prev) =>
            prev.user?.id ? { ...prev, user: null } : prev
          );
        }
      } catch {
        // offline or unavailable
      }
    }
    void syncSession();
    return () => {
      cancelled = true;
    };
  }, []);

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
    if (typeof window !== "undefined") {
      void fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      }).catch(() => {});
    }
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
      googleConfigured,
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
      googleConfigured,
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
