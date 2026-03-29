"use client";

import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from "@tanstack/react-query";
import { SessionProvider, signOut } from "next-auth/react";
import { Toaster } from "react-hot-toast";
import { useRef } from "react";

/**
 * Returns true when the error message indicates the backend rejected the
 * request because the account no longer exists or the session is invalid.
 * This happens when an admin deletes the user from the database.
 */
function isAuthError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes("session expired") ||
    msg.includes("account not found") ||
    msg.includes("please sign in again") ||
    msg.includes("please log in again")
  );
}

/** Wraps the app with Auth.js SessionProvider, TanStack Query, and react-hot-toast. */
export default function Providers({ children }: { children: React.ReactNode }) {
  // Use a ref so the QueryClient is stable across re-renders but can reference signOut
  const queryClientRef = useRef<QueryClient | null>(null);

  if (!queryClientRef.current) {
    queryClientRef.current = new QueryClient({
      queryCache: new QueryCache({
        onError(error) {
          if (isAuthError(error)) {
            // Account deleted or session revoked — force sign-out immediately
            signOut({ callbackUrl: "/login" });
          }
        },
      }),
      mutationCache: new MutationCache({
        onError(error) {
          if (isAuthError(error)) {
            signOut({ callbackUrl: "/login" });
          }
        },
      }),
      defaultOptions: {
        queries: {
          staleTime: 60 * 1000,
          gcTime: 5 * 60 * 1000,
          retry: 1,
          refetchOnWindowFocus: false,
        },
      },
    });
  }

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClientRef.current}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            success: {
              style: { background: "#22c55e", color: "#fff" },
              iconTheme: { primary: "#fff", secondary: "#22c55e" },
            },
            error: {
              style: { background: "#ef4444", color: "#fff" },
              iconTheme: { primary: "#fff", secondary: "#ef4444" },
            },
          }}
        />
      </QueryClientProvider>
    </SessionProvider>
  );
}
