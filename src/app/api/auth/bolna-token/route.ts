import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

import { BACKEND_URL } from "@/lib/config";

/**
 * Refresh the backend access token using the refresh token stored in the NextAuth JWT.
 * Sends refreshToken in the request body (server-to-server — no cookie dependency).
 * Returns { accessToken, refreshToken } on success, null on failure.
 */
async function refreshBackendToken(
  refreshToken: string
): Promise<{ accessToken: string; refreshToken: string } | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.accessToken || !data.refreshToken) return null;
    return { accessToken: data.accessToken, refreshToken: data.refreshToken };
  } catch {
    return null;
  }
}

/**
 * PATCH /api/auth/bolna-token
 * Server-side proxy — reads auth from NextAuth session (no Authorization header needed
 * from the browser). Handles access token expiry transparently using the stored
 * refreshToken inside the encrypted NextAuth JWT cookie.
 *
 * On successful token refresh, returns _newTokens so the client can call
 * update({ accessToken, refreshToken }) to keep the session in sync.
 */
export async function PATCH(req: NextRequest) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  const body = await req.json();
  let accessToken = session.accessToken;
  const { refreshToken } = session;

  async function callBackend(token: string) {
    return fetch(`${BACKEND_URL}/api/auth/bolna-token`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  }

  let backendRes = await callBackend(accessToken ?? "");
  let refreshedTokens: { accessToken: string; refreshToken: string } | null = null;

  // If backend JWT expired, refresh server-to-server using stored refreshToken
  if (backendRes.status === 401) {
    if (!refreshToken) {
      return NextResponse.json(
        { success: false, message: "Session expired. Please log in again." },
        { status: 401 }
      );
    }

    refreshedTokens = await refreshBackendToken(refreshToken);
    if (!refreshedTokens) {
      return NextResponse.json(
        { success: false, message: "Session expired. Please log in again." },
        { status: 401 }
      );
    }

    accessToken = refreshedTokens.accessToken;
    backendRes = await callBackend(accessToken);
  }

  const data = await backendRes.json();

  // If we refreshed tokens, include them so the client can call update()
  return NextResponse.json(
    { ...data, _newTokens: refreshedTokens ?? undefined },
    { status: backendRes.status }
  );
}
