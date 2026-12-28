import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "badsha_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const CHALLENGE_TTL_SECONDS = 60 * 5; // 5 minutes
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || "";
}

function getTotpSecret(): string {
  return (process.env.ADMIN_TOTP_SECRET ?? "")
    .toUpperCase()
    .replace(/[^A-Z2-7]/g, "");
}

export function isTotpEnabled(): boolean {
  return getTotpSecret().length >= 16;
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function getSigningSecret(): string {
  return `${getAdminPassword()}:${getTotpSecret()}`;
}

export function verifyAdminPassword(input: string): boolean {
  const expected = getAdminPassword();
  if (!expected) return false;
  return safeEqual(input, expected);
}

function base32Decode(base32: string): Buffer {
  const cleaned = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** Generate RFC 6238 6-digit TOTP code for a given 30s counter. */
function generateTotpAtCounter(secretBytes: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const hmac = createHmac("sha1", secretBytes).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1_000_000).padStart(6, "0");
}

/** Verify a 6-digit TOTP code with ±1 window (30s) clock-drift tolerance. */
export function verifyTotpCode(rawCode: string): boolean {
  const secret = getTotpSecret();
  if (!secret) return false;

  const code = rawCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) return false;

  const secretBytes = base32Decode(secret);
  const nowCounter = Math.floor(Date.now() / 1000 / 30);

  for (const drift of [-1, 0, 1]) {
    const expected = generateTotpAtCounter(secretBytes, nowCounter + drift);
    if (safeEqual(code, expected)) return true;
  }
  return false;
}

export function createChallengeToken(): string {
  const secret = getSigningSecret();
  const exp = Math.floor(Date.now() / 1000) + CHALLENGE_TTL_SECONDS;
  const payload = `totp_challenge.${exp}`;
  const sig = signPayload(payload, secret);
  return `${payload}.${sig}`;
}

export function verifyChallengeToken(token: string | undefined): boolean {
  const secret = getSigningSecret();
  if (!getAdminPassword() || !token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [kind, expRaw, sig] = parts;
  if (kind !== "totp_challenge") return false;

  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expectedSig = signPayload(`${kind}.${expRaw}`, secret);
  return safeEqual(sig, expectedSig);
}

export function createSessionToken(): string {
  const secret = getSigningSecret();
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `admin.${exp}`;
  const sig = signPayload(payload, secret);
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  const secret = getSigningSecret();
  if (!getAdminPassword() || !token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [role, expRaw, sig] = parts;
  if (role !== "admin") return false;

  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expectedSig = signPayload(`${role}.${expRaw}`, secret);
  return safeEqual(sig, expectedSig);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAdmin(): Promise<NextResponse | null> {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in as admin." },
      { status: 401 }
    );
  }
  return null;
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
