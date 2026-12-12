import fs from "fs";
import path from "path";
import type { LeadCaptureKind } from "./mailer";

export type BookingStatus =
  | "held"
  | "deposit_paid"
  | "paid_in_full"
  | "cancelled";

export interface StoredBooking {
  id: string;
  confirmationCode: string;
  roomId: string;
  roomTitle: string;
  roomImage: string;
  city: string;
  checkInIso: string;
  checkOutIso: string;
  checkInLabel: string;
  checkOutLabel: string;
  nights: number;
  guests: number;
  totalUsd: number;
  depositPercent: number;
  depositUsd: number;
  balanceDueUsd: number;
  discountUsd?: number;
  promoCode?: string;
  paymentMethod: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestLocation: string;
  preferredContact: string;
  guestNotes?: string;
  status: BookingStatus;
  statusLabel: string;
  stripeSessionId?: string;
  stripePaymentUrl?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type LeadStatus = "new" | "contacted" | "converted" | "archived";

export interface StoredLead {
  id: string;
  referenceId: string;
  kind: LeadCaptureKind;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  guestLocation?: string;
  preferredContact?: string;
  notes?: string;
  roomId?: string;
  roomTitle?: string;
  city?: string;
  checkInLabel?: string;
  checkOutLabel?: string;
  nights?: number;
  guests?: number;
  totalUsd?: number;
  depositPercent?: number;
  depositUsd?: number;
  paymentMethod?: string;
  sourcePage?: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ListingOverride {
  id: string;
  title?: string;
  city?: string;
  state?: string;
  priceUsd?: number;
  image?: string;
  hostName?: string;
  active?: boolean;
  updatedAt: string;
}

export interface CustomListingRecord {
  id: string;
  title: string;
  city: string;
  state: string;
  priceUsd: number;
  image: string;
  hostName: string;
  guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface BusinessSettings {
  businessName: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  telegramUsername: string;
  telegramEnabled: boolean;
  zelleHandle: string;
  cashAppTag: string;
  paypalBusinessEmail: string;
  bankWireNote: string;
  defaultDepositPercent: 80 | 100;
  updatedAt: string;
}

export interface DatabaseState {
  bookings: StoredBooking[];
  leads: StoredLead[];
  listingOverrides: Record<string, ListingOverride>;
  customListings: CustomListingRecord[];
  settings: BusinessSettings;
}

const KV_KEY = "haven_usa_stays_db_v1";

export function getDefaultSettings(): BusinessSettings {
  return {
    businessName: process.env.SMTP_FROM_NAME?.trim() || "HavenUSA Stays",
    supportEmail:
      process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() ||
      "support@usastays-concierge.com",
    supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim() || "",
    whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || "",
    telegramUsername: (
      process.env.NEXT_PUBLIC_TELEGRAM_USERNAME?.trim() || ""
    ).replace(/^@/, ""),
    telegramEnabled: Boolean(process.env.NEXT_PUBLIC_TELEGRAM_USERNAME?.trim()),
    zelleHandle: process.env.BUSINESS_ZELLE_HANDLE?.trim() || "",
    cashAppTag: process.env.BUSINESS_CASHAPP_TAG?.trim() || "",
    paypalBusinessEmail: process.env.BUSINESS_PAYPAL_EMAIL?.trim() || "",
    bankWireNote:
      "Include your reservation hold code (HM...) in the transfer memo.",
    defaultDepositPercent: 80,
    updatedAt: new Date().toISOString(),
  };
}

function createEmptyDb(): DatabaseState {
  return {
    bookings: [],
    leads: [],
    listingOverrides: {},
    customListings: [],
    settings: getDefaultSettings(),
  };
}

function getKvConfig(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ""
  ).trim();
  if (!url || !token) return null;
  return { url, token };
}

export function getDatabaseMode(): "kv" | "file" {
  return getKvConfig() ? "kv" : "file";
}

function getLocalDbPath(): string {
  const isVercel = Boolean(process.env.VERCEL);
  const dir = isVercel
    ? "/tmp"
    : path.join(process.cwd(), ".data");
  return path.join(dir, "haven-db.json");
}

function normalizeDb(raw: Partial<DatabaseState> | null | undefined): DatabaseState {
  const defaults = createEmptyDb();
  if (!raw || typeof raw !== "object") return defaults;
  return {
    bookings: Array.isArray(raw.bookings) ? raw.bookings : [],
    leads: Array.isArray(raw.leads) ? raw.leads : [],
    listingOverrides:
      raw.listingOverrides && typeof raw.listingOverrides === "object"
        ? raw.listingOverrides
        : {},
    customListings: Array.isArray(raw.customListings) ? raw.customListings : [],
    settings: {
      ...defaults.settings,
      ...(raw.settings && typeof raw.settings === "object" ? raw.settings : {}),
    },
  };
}

export async function readDb(): Promise<DatabaseState> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const res = await fetch(`${kv.url}/get/${encodeURIComponent(KV_KEY)}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        if (json.result) {
          return normalizeDb(JSON.parse(json.result) as Partial<DatabaseState>);
        }
      }
    } catch (err) {
      console.error("[db] KV read failed, falling back to file:", err);
    }
  }

  try {
    const filePath = getLocalDbPath();
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      return normalizeDb(JSON.parse(raw) as Partial<DatabaseState>);
    }
  } catch (err) {
    console.error("[db] Local file read failed:", err);
  }
  return createEmptyDb();
}

export async function writeDb(state: DatabaseState): Promise<void> {
  const serialized = JSON.stringify(state);
  const kv = getKvConfig();
  if (kv) {
    try {
      const res = await fetch(`${kv.url}/set/${encodeURIComponent(KV_KEY)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${kv.token}`,
          "Content-Type": "text/plain",
        },
        body: serialized,
      });
      if (res.ok) return;
      console.error("[db] KV write failed:", await res.text());
    } catch (err) {
      console.error("[db] KV write error:", err);
    }
  }

  try {
    const filePath = getLocalDbPath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, serialized, "utf8");
  } catch (err) {
    console.error("[db] Local file write failed:", err);
  }
}

export async function saveBookingRecord(
  booking: StoredBooking
): Promise<StoredBooking> {
  const db = await readDb();
  const idx = db.bookings.findIndex(
    (b) => b.confirmationCode === booking.confirmationCode
  );
  if (idx >= 0) {
    db.bookings[idx] = booking;
  } else {
    db.bookings.unshift(booking);
  }
  await writeDb(db);
  return booking;
}

export async function updateBookingRecord(
  confirmationCode: string,
  patch: Partial<StoredBooking>
): Promise<StoredBooking | null> {
  const db = await readDb();
  const idx = db.bookings.findIndex(
    (b) => b.confirmationCode === confirmationCode
  );
  if (idx < 0) return null;
  const updated: StoredBooking = {
    ...db.bookings[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  db.bookings[idx] = updated;
  await writeDb(db);
  return updated;
}

export async function getBlockedRangesForRoom(
  roomId: string
): Promise<Array<{ checkInIso: string; checkOutIso: string; code: string }>> {
  const db = await readDb();
  return db.bookings
    .filter(
      (b) =>
        b.roomId === roomId &&
        b.status !== "cancelled" &&
        Boolean(b.checkInIso) &&
        Boolean(b.checkOutIso)
    )
    .map((b) => ({
      checkInIso: b.checkInIso,
      checkOutIso: b.checkOutIso,
      code: b.confirmationCode,
    }));
}

export async function saveLeadRecord(lead: StoredLead): Promise<StoredLead> {
  const db = await readDb();
  db.leads.unshift(lead);
  if (db.leads.length > 500) {
    db.leads = db.leads.slice(0, 500);
  }
  await writeDb(db);
  return lead;
}

export async function updateLeadStatus(
  id: string,
  status: LeadStatus
): Promise<StoredLead | null> {
  const db = await readDb();
  const idx = db.leads.findIndex((l) => l.id === id || l.referenceId === id);
  if (idx < 0) return null;
  db.leads[idx] = {
    ...db.leads[idx],
    status,
    updatedAt: new Date().toISOString(),
  };
  await writeDb(db);
  return db.leads[idx];
}

export async function upsertListingOverride(
  override: ListingOverride
): Promise<ListingOverride> {
  const db = await readDb();
  db.listingOverrides[override.id] = {
    ...db.listingOverrides[override.id],
    ...override,
    updatedAt: new Date().toISOString(),
  };
  await writeDb(db);
  return db.listingOverrides[override.id];
}

export async function addCustomListing(
  listing: CustomListingRecord
): Promise<CustomListingRecord> {
  const db = await readDb();
  const idx = db.customListings.findIndex((l) => l.id === listing.id);
  if (idx >= 0) {
    db.customListings[idx] = listing;
  } else {
    db.customListings.unshift(listing);
  }
  await writeDb(db);
  return listing;
}

export async function updateBusinessSettings(
  patch: Partial<BusinessSettings>
): Promise<BusinessSettings> {
  const db = await readDb();
  db.settings = {
    ...db.settings,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await writeDb(db);
  return db.settings;
}
