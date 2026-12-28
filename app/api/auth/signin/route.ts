import { NextRequest, NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { getDbPool } from "@/lib/db";
import {
  createUserSessionToken,
  ensureUsersTable,
  getUserCookieOptions,
  USER_COOKIE_NAME,
  verifyPassword,
} from "@/lib/userAuth";

interface UserRow extends RowDataPacket {
  id: number;
  phone: string;
  email: string;
  password_hash: string;
  theme_preference: "light" | "dark";
}

export async function POST(request: NextRequest) {
  try {
    await ensureUsersTable();
    const body = (await request.json()) as Record<string, unknown>;
    const identifier =
      typeof body.identifier === "string" ? body.identifier.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Please enter Gmail/Phone and password." },
        { status: 400 }
      );
    }

    const [rows] = await getDbPool().query<UserRow[]>(
      `SELECT id, phone, email, password_hash, theme_preference
       FROM users
       WHERE LOWER(email) = LOWER(?) OR phone = ?
       LIMIT 1`,
      [identifier, identifier]
    );

    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return NextResponse.json(
        { error: "Invalid Gmail/Phone or password." },
        { status: 401 }
      );
    }

    const u = rows[0];
    const user = {
      id: u.id,
      phone: u.phone,
      email: u.email,
      theme_preference: u.theme_preference === "dark" ? "dark" : "light",
    };

    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(
      USER_COOKIE_NAME,
      createUserSessionToken(user.id),
      getUserCookieOptions()
    );
    return res;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to sign in.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
