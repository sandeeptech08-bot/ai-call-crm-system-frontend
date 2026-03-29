"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import type { Socket } from "socket.io-client";
import { BACKEND_URL } from "@/lib/config";

/**
 * Connects to the backend Socket.io server, joins the user's private room,
 * and returns the Socket instance (null until connected).
 *
 * Usage:
 *   const socket = useSocket();
 *   useEffect(() => {
 *     if (!socket) return;
 *     socket.on("lead:status:updated", handler);
 *     return () => socket.off("lead:status:updated", handler);
 *   }, [socket]);
 */
export function useSocket(): Socket | null {
  const { data: session } = useSession();
  const [socket, setSocket] = useState<Socket | null>(null);
  const userId = (session?.user as { id?: string } | undefined)?.id;

  useEffect(() => {
    if (!userId || !BACKEND_URL) return;

    let sock: Socket | null = null;
    let mounted = true;

    // Dynamic import keeps socket.io-client out of the SSR bundle
    import("socket.io-client").then(({ io }) => {
      if (!mounted) return;
      sock = io(BACKEND_URL, { withCredentials: true });

      sock.on("connect", () => {
        sock?.emit("join", userId);
      });

      setSocket(sock);
    });

    return () => {
      mounted = false;
      sock?.disconnect();
      setSocket(null);
    };
  }, [userId]);

  return socket;
}
