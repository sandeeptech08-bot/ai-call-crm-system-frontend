import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

import { BACKEND_URL } from "@/lib/config";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
  }

  const { id } = await params;
  const token = session.accessToken ?? "";

  // follow redirects so we transparently handle the 302 → S3 URL the backend sends
  const res = await fetch(`${BACKEND_URL}/api/call-history/${id}/recording`, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: "follow",
  });

  if (!res.ok) {
    return NextResponse.json(
      { success: false, message: "Recording not available" },
      { status: res.status }
    );
  }

  const buffer = await res.arrayBuffer();
  const contentType = res.headers.get("content-type") || "audio/mpeg";

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(buffer.byteLength),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
