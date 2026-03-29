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

async function proxy(method: string, url: string, token: string, body?: unknown) {
  return fetch(url, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

async function withAuth(
  session: Session | null,
  projectId: string,
  callFn: (token: string) => Promise<Response>
): Promise<NextResponse> {
  if (!session?.user) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  // Validate projectId is a safe MongoDB ObjectId-like string
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(projectId)) {
    return NextResponse.json({ success: false, message: "Invalid project ID" }, { status: 400 });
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

type Params = { params: Promise<{ id: string }> };

/** GET /api/projects/[id] */
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await auth();
  return withAuth(session, id, (token) =>
    proxy("GET", `${BACKEND_URL}/api/projects/${id}`, token)
  );
}

/** PUT /api/projects/[id] */
export async function PUT(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await auth();
  const body = await req.json();
  return withAuth(session, id, (token) =>
    proxy("PUT", `${BACKEND_URL}/api/projects/${id}`, token, body)
  );
}

/** DELETE /api/projects/[id] */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await auth();
  return withAuth(session, id, (token) =>
    proxy("DELETE", `${BACKEND_URL}/api/projects/${id}`, token)
  );
}
