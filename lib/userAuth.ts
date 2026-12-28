import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { RowDataPacket } from "mysql2/promise";
import { getDbPool } from "./db";

export const USER_COOKIE_NAME = "badsha_user_session";
const USER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface AppUser {
  id: number;
  phone: string;
  email: string;
  theme_preference: "light" | "dark";
  created_at: string;
}

interface UserDbRow extends RowDataPacket {
  id: number;
  phone: string;
  email: string;
  password_hash: string;
  theme_preference: "light" | "dark";
  created_at: string;
}

let usersTableEnsured = false;

export async function ensureUsersTable() {
  if (usersTableEnsured) return;
  await getDbPool().execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      phone VARCHAR(30) NOT NULL,
      email VARCHAR(190) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      theme_preference ENUM('light', 'dark') NOT NULL DEFAULT 'light',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  usersTableEnsured = true;
}

function getSigningSecret(): string {
  return (
    process.env.USER_SESSION_SECRET?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    "badsha-bike-user-session-secret"
  );
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return timingSafeEqual(derived, keyBuf);
}

function sign(payload: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
}

export function createUserSessionToken(userId: number): string {
  const exp = Math.floor(Date.now() / 1000) + USER_SESSION_TTL_SECONDS;
  const payload = `u.${userId}.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyUserSessionToken(token: string | undefined): number | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [prefix, idRaw, expRaw, sig] = parts;
  if (prefix !== "u") return null;

  const userId = Number(idRaw);
  const exp = Number(expRaw);
  if (
    !Number.isInteger(userId) ||
    userId <= 0 ||
    !Number.isFinite(exp) ||
    exp < Math.floor(Date.now() / 1000)
  ) {
    return null;
  }

  const expected = sign(`${prefix}.${idRaw}.${expRaw}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return userId;
}

export function getUserCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: USER_SESSION_TTL_SECONDS,
  };
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(USER_COOKIE_NAME)?.value;
  const userId = verifyUserSessionToken(token);
  if (!userId) return null;

  await ensureUsersTable();
  const [rows] = await getDbPool().query<UserDbRow[]>(
    `SELECT id, phone, email, theme_preference, created_at
     FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );
  if (rows.length === 0) return null;
  const u = rows[0];
  return {
    id: u.id,
    phone: u.phone,
    email: u.email,
    theme_preference: u.theme_preference === "dark" ? "dark" : "light",
    created_at: u.created_at,
  };
}
