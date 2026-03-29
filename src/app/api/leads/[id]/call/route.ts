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

function proxy(url: string, token: string) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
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

type Params = Promise<{ id: string }>;

/** POST /api/leads/:id/call */
export async function POST(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const session = await auth();
  return withAuth(session, (token) =>
    proxy(`${BACKEND_URL}/api/leads/${id}/call`, token)
  );
}
