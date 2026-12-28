import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getDbPool } from "@/lib/db";
import {
  createUserSessionToken,
  ensureUsersTable,
  getUserCookieOptions,
  hashPassword,
  USER_COOKIE_NAME,
} from "@/lib/userAuth";

export async function POST(request: NextRequest) {
  try {
    await ensureUsersTable();
    const body = (await request.json()) as Record<string, unknown>;
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const theme = body.theme === "dark" ? "dark" : "light";

    if (phone.length < 8) {
      return NextResponse.json(
        { error: "Please enter a valid phone number." },
        { status: 400 }
      );
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid Gmail address." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const pool = getDbPool();
    const [existing] = await pool.query<Array<RowDataPacket & { id: number }>>(
      "SELECT id FROM users WHERE email = ? OR phone = ? LIMIT 1",
      [email, phone]
    );
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this Gmail or phone already exists." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO users (phone, email, password_hash, theme_preference)
       VALUES (?, ?, ?, ?)`,
      [phone, email, passwordHash, theme]
    );

    const user = {
      id: result.insertId,
      phone,
      email,
      theme_preference: theme,
    };

    const res = NextResponse.json({ ok: true, user }, { status: 201 });
    res.cookies.set(
      USER_COOKIE_NAME,
      createUserSessionToken(user.id),
      getUserCookieOptions()
    );
    return res;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to sign up.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
