"use client";

import { useSession, signOut } from "next-auth/react";

/**
 * Primary auth hook — wraps Auth.js useSession.
 * Exposes: user, isAuthenticated, isLoading, logout().
 */
export function useAuth() {
  const { data: session, status } = useSession();

  /** Signs the user out via Auth.js and redirects to /login */
  async function logout() {
    await signOut({ callbackUrl: "/login" });
  }

  return {
    user: session?.user ?? null,
    accessToken: session?.accessToken ?? null,
    hasToken: session?.hasToken ?? false,
    isAuthenticated: status === "authenticated",
    isLoading: status === "loading",
    logout,
  };
}

