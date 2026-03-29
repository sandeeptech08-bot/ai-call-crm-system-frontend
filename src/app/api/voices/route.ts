import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

import { BACKEND_URL } from "@/lib/config";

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

/** GET /api/voices — list all Bolna Voice Lab voices for the authenticated user */
export async function GET() {
  const session = (await auth()) as import("next-auth").Session | null;
  if (!session?.user) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  let accessToken = session.accessToken;
  const { refreshToken } = session;

  let backendRes = await fetch(`${BACKEND_URL}/api/agents/voices`, {
    headers: { Authorization: `Bearer ${accessToken ?? ""}` },
  });
  let refreshedTokens: { accessToken: string; refreshToken: string } | null = null;

  if (backendRes.status === 401 && refreshToken) {
    refreshedTokens = await refreshBackendToken(refreshToken);
    if (!refreshedTokens) {
      return NextResponse.json(
        { success: false, message: "Session expired. Please log in again." },
        { status: 401 }
      );
    }
    accessToken = refreshedTokens.accessToken;
    backendRes = await fetch(`${BACKEND_URL}/api/agents/voices`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  const data = await backendRes.json();
  const response = NextResponse.json(data, { status: backendRes.status });
  if (refreshedTokens) {
    response.headers.set("x-new-tokens", JSON.stringify(refreshedTokens));
  }
  return response;
}
