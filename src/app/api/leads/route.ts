import { auth } from "@/lib/auth";
import type { Session } from "next-auth";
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

function proxy(method: string, url: string, token: string, body?: unknown) {
  return fetch(url, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

async function withAuth(
  session: Session | null,
  callFn: (token: string) => Promise<Response>
): Promise<NextResponse> {
  if (!session?.user) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  let accessToken = session.accessToken ?? "";
  const { refreshToken } = session;

  let res = await callFn(accessToken);
  let refreshedTokens: { accessToken: string; refreshToken: string } | null = null;

  if (res.status === 401 && refreshToken) {
    refreshedTokens = await refreshBackendToken(refreshToken);
    if (!refreshedTokens) {
      return NextResponse.json(
        { success: false, message: "Session expired. Please log in again." },
        { status: 401 }
      );
    }
    accessToken = refreshedTokens.accessToken;
    res = await callFn(accessToken);
  }

  const data = await res.json();
  const response = NextResponse.json(data, { status: res.status });
  if (refreshedTokens) {
    response.headers.set("x-new-tokens", JSON.stringify(refreshedTokens));
  }
  return response;
}

/** GET /api/leads?search=&call_status=&project_id= */
export async function GET(req: NextRequest) {
  const session = await auth();
  const { searchParams } = new URL(req.url);
  const qs = searchParams.toString();
  const url = `${BACKEND_URL}/api/leads${qs ? `?${qs}` : ""}`;
  return withAuth(session, (token) => proxy("GET", url, token));
}

/** POST /api/leads */
export async function POST(req: NextRequest) {
  const session = await auth();
  const body = await req.json();
  return withAuth(session, (token) => proxy("POST", `${BACKEND_URL}/api/leads`, token, body));
}
