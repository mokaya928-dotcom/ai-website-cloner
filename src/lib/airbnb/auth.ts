import crypto from "crypto";
import fs from "fs";
import path from "path";

export const SESSION_COOKIE = "airbnb_usa_session";
export const VERIFY_COOKIE = "airbnb_usa_verify";
export const VAULT_COOKIE = "airbnb_usa_acct_vault";
export const OAUTH_STATE_COOKIE = "airbnb_usa_oauth_state";

export interface StoredAccount {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  provider?: "email" | "google";
  passwordHash: string;
  verified: boolean;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  provider?: "email" | "google";
  verified: boolean;
  createdAt: string;
}

interface OAuthStatePayload {
  state: string;
  returnTo: string;
  exp: number;
}

interface SessionPayload extends SessionUser {
  exp: number;
}

interface VerificationPayload {
  email: string;
  codeHash: string;
  exp: number;
}

interface VaultPayload {
  accounts: StoredAccount[];
  exp: number;
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    process.env.SMTP_PASS?.trim() ||
    "airbnb-usa-auth-secret-marrenrobare928-v1"
  );
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function hmacSign(data: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(data)
    .digest("base64url");
}

function signToken<T extends object>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = hmacSign(encoded);
  return `${encoded}.${sig}`;
}

function verifyToken<T extends { exp?: number }>(
  token: string | undefined
): T | null {
  if (!token) return null;
  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const expectedSig = hmacSign(encoded);

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generateVerificationCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashVerificationCode(email: string, code: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(`verify:${normalizeEmail(email)}:${code.trim()}`)
    .digest("hex");
}

export function createVerificationToken(email: string, code: string): string {
  const normalized = normalizeEmail(email);
  const payload: VerificationPayload = {
    email: normalized,
    codeHash: hashVerificationCode(normalized, code),
    exp: Date.now() + 10 * 60 * 1000, // 10 minutes
  };
  return signToken(payload);
}

export function checkVerificationToken(
  token: string | undefined,
  email: string,
  code: string
): { ok: boolean; reason?: string } {
  const payload = verifyToken<VerificationPayload>(token);
  if (!payload) {
    return {
      ok: false,
      reason: "Verification code expired or missing. Please request a new code.",
    };
  }

  const normalized = normalizeEmail(email);
  if (payload.email !== normalized) {
    return {
      ok: false,
      reason: "Email does not match the address the code was sent to.",
    };
  }

  const expectedHash = hashVerificationCode(normalized, code);
  const a = Buffer.from(payload.codeHash, "utf8");
  const b = Buffer.from(expectedHash, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: "Invalid 6-digit verification code." };
  }

  return { ok: true };
}

export function toSessionUser(account: StoredAccount): SessionUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone,
    avatar: account.avatar,
    provider: account.provider ?? "email",
    verified: account.verified,
    createdAt: account.createdAt,
  };
}

export function createSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    ...user,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  return signToken(payload);
}

export function readSessionToken(token: string | undefined): SessionUser | null {
  const payload = verifyToken<SessionPayload>(token);
  if (!payload) return null;
  return {
    id: payload.id,
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    avatar: payload.avatar,
    provider: payload.provider ?? "email",
    verified: Boolean(payload.verified),
    createdAt: payload.createdAt,
  };
}

export function getGoogleOAuthCredentials(): {
  clientId: string;
  clientSecret: string;
} | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function isGoogleOAuthConfigured(): boolean {
  return getGoogleOAuthCredentials() !== null;
}

export function sanitizeReturnTo(value: string | null | undefined): string {
  if (!value) return "/";
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  return trimmed;
}

export function createOAuthStateToken(state: string, returnTo: string): string {
  const payload: OAuthStatePayload = {
    state,
    returnTo: sanitizeReturnTo(returnTo),
    exp: Date.now() + 10 * 60 * 1000, // 10 minutes
  };
  return signToken(payload);
}

export function readOAuthStateToken(
  token: string | undefined
): { state: string; returnTo: string } | null {
  const payload = verifyToken<OAuthStatePayload>(token);
  if (!payload || !payload.state) return null;
  return {
    state: payload.state,
    returnTo: sanitizeReturnTo(payload.returnTo),
  };
}

function getStoreFilePaths(): string[] {
  return [
    path.join(process.cwd(), ".data", "users.json"),
    path.join("/tmp", "airbnb-usa-users.json"),
  ];
}

function readAccountsFromDisk(): StoredAccount[] {
  for (const filePath of getStoreFilePaths()) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf8");
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          return parsed as StoredAccount[];
        }
      }
    } catch {
      // try next path
    }
  }
  return [];
}

function writeAccountsToDisk(accounts: StoredAccount[]): void {
  for (const filePath of getStoreFilePaths()) {
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(filePath, JSON.stringify(accounts, null, 2), "utf8");
      return;
    } catch {
      // try fallback path (e.g. /tmp on serverless)
    }
  }
}

export function readVaultAccounts(vaultToken: string | undefined): StoredAccount[] {
  const payload = verifyToken<VaultPayload>(vaultToken);
  if (!payload || !Array.isArray(payload.accounts)) return [];
  return payload.accounts;
}

export function buildVaultToken(
  existingVaultToken: string | undefined,
  account: StoredAccount
): string {
  const existing = readVaultAccounts(existingVaultToken).filter(
    (a) => normalizeEmail(a.email) !== normalizeEmail(account.email)
  );
  const accounts = [account, ...existing].slice(0, 5);
  const payload: VaultPayload = {
    accounts,
    exp: Date.now() + 90 * 24 * 60 * 60 * 1000, // 90 days
  };
  return signToken(payload);
}

export function findAccountByEmail(
  email: string,
  vaultToken?: string
): StoredAccount | null {
  const normalized = normalizeEmail(email);

  const diskAccounts = readAccountsFromDisk();
  const diskMatch = diskAccounts.find(
    (a) => normalizeEmail(a.email) === normalized
  );
  if (diskMatch) return diskMatch;

  const vaultAccounts = readVaultAccounts(vaultToken);
  const vaultMatch = vaultAccounts.find(
    (a) => normalizeEmail(a.email) === normalized
  );
  return vaultMatch ?? null;
}

export function saveAccount(
  account: StoredAccount,
  existingVaultToken?: string
): string {
  const normalized = normalizeEmail(account.email);
  const diskAccounts = readAccountsFromDisk().filter(
    (a) => normalizeEmail(a.email) !== normalized
  );
  diskAccounts.unshift(account);
  writeAccountsToDisk(diskAccounts);
  return buildVaultToken(existingVaultToken, account);
}

export function getCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
