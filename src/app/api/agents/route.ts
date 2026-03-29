import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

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

async function proxyRequest(
  method: string,
  path: string,
  accessToken: string,
  body?: unknown
) {
  return fetch(`${BACKEND_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

/** GET /api/agents — list all Bolna agents for the authenticated user */
export async function GET() {
  const session = (await auth()) as import("next-auth").Session | null;
  if (!session?.user) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  let accessToken = session.accessToken;
  const { refreshToken } = session;

  let backendRes = await proxyRequest("GET", "/api/agents", accessToken ?? "");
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
    backendRes = await proxyRequest("GET", "/api/agents", accessToken);
  }

  const data = await backendRes.json();
  const response = NextResponse.json(data, { status: backendRes.status });
  if (refreshedTokens) {
    response.headers.set("x-new-tokens", JSON.stringify(refreshedTokens));
  }
  return response;
}

/** POST /api/agents — create a new Bolna agent */
export async function POST(req: NextRequest) {
  const session = (await auth()) as import("next-auth").Session | null;
  if (!session?.user) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  let accessToken = session.accessToken;
  const { refreshToken } = session;
  const body = await req.json();

  let backendRes = await proxyRequest("POST", "/api/agents", accessToken ?? "", body);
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
    backendRes = await proxyRequest("POST", "/api/agents", accessToken, body);
  }

  const data = await backendRes.json().catch(() => ({}));
  const response = NextResponse.json(data, { status: backendRes.status });
  if (refreshedTokens) {
    response.headers.set("x-new-tokens", JSON.stringify(refreshedTokens));
  }
  return response;
}
