import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createChallengeToken,
  createSessionToken,
  getSessionCookieOptions,
  isAdminAuthenticated,
  isTotpEnabled,
  verifyAdminPassword,
  verifyChallengeToken,
  verifyTotpCode,
} from "@/lib/adminAuth";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    totpEnabled: isTotpEnabled(),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      password?: unknown;
      challengeToken?: unknown;
      code?: unknown;
    };

    if (!process.env.ADMIN_PASSWORD?.trim()) {
      return NextResponse.json(
        { error: "ADMIN_PASSWORD is not configured on the server." },
        { status: 500 }
      );
    }

    // Step 2: Verify 6-digit Authenticator code with signed challenge token
    if (typeof body.challengeToken === "string" && body.challengeToken.trim()) {
      if (!verifyChallengeToken(body.challengeToken)) {
        return NextResponse.json(
          { error: "Session expired. Please enter your password again." },
          { status: 401 }
        );
      }

      const code = typeof body.code === "string" ? body.code : "";
      if (!verifyTotpCode(code)) {
        return NextResponse.json(
          { error: "Invalid 6-digit authenticator code. Please try again." },
          { status: 401 }
        );
      }

      const token = createSessionToken();
      const res = NextResponse.json({ ok: true, authenticated: true });
      res.cookies.set(ADMIN_COOKIE_NAME, token, getSessionCookieOptions());
      return res;
    }

    // Step 1: Verify password
    const password = typeof body.password === "string" ? body.password : "";
    if (!verifyAdminPassword(password)) {
      return NextResponse.json(
        { error: "Incorrect password." },
        { status: 401 }
      );
    }

    // If 2-Step Authenticator is enabled, require 6-digit TOTP code before issuing session
    if (isTotpEnabled()) {
      return NextResponse.json({
        ok: true,
        authenticated: false,
        requiresTotp: true,
        challengeToken: createChallengeToken(),
      });
    }

    const token = createSessionToken();
    const res = NextResponse.json({ ok: true, authenticated: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, getSessionCookieOptions());
    return res;
  } catch {
    return NextResponse.json(
      { error: "Invalid login request." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    ...getSessionCookieOptions(),
    maxAge: 0,
  });
  return res;
}
