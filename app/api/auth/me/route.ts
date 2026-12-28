import { NextRequest, NextResponse } from "next/server";
import { getDbPool } from "@/lib/db";
import {
  ensureUsersTable,
  getCurrentUser,
  getUserCookieOptions,
  USER_COOKIE_NAME,
} from "@/lib/userAuth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ user: null });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const body = (await request.json()) as { theme?: unknown };
    const theme = body.theme === "dark" ? "dark" : "light";

    await ensureUsersTable();
    await getDbPool().execute(
      "UPDATE users SET theme_preference = ? WHERE id = ?",
      [theme, user.id]
    );

    return NextResponse.json({ ok: true, theme_preference: theme });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save theme.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, user: null });
  res.cookies.set(USER_COOKIE_NAME, "", {
    ...getUserCookieOptions(),
    maxAge: 0,
  });
  return res;
}
