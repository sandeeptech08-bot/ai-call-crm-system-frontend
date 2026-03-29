"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { BACKEND_URL as API_URL } from "@/lib/config";

type LoginCredentials = { email: string; password: string };

/**
 * Hook for signing in with email + password via Auth.js Credentials provider.
 * On success: redirects to /dashboard.
 * On error: returns a structured error message string.
 */
type FieldError = { field: "email" | "password"; message: string } | null;

export function useLogin() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [fieldError, setFieldError] = useState<FieldError>(null);

  async function mutate(credentials: LoginCredentials) {
    setIsPending(true);
    setFieldError(null);

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: credentials.email, password: credentials.password }),
        credentials: "include",
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        setFieldError({
          field: (json.field as "email" | "password") ?? "password",
          message: json.message ?? "Invalid email or password.",
        });
        setIsPending(false);
        return;
      }

      // Backend auth succeeded — now create the NextAuth session
      const result = await signIn("credentials", {
        email: credentials.email,
        password: credentials.password,
        redirect: false,
      });

      if (result?.error) {
        setFieldError({ field: "password", message: "Sign-in failed. Please try again." });
      } else {
        toast.success("Welcome back!");
        router.push("/dashboard");
      }
    } catch {
      setFieldError({ field: "password", message: "Network error. Please try again." });
    } finally {
      setIsPending(false);
    }
  }

  return { mutate, isPending, fieldError, clearError: () => setFieldError(null) };
}

