"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import type { RegisterInput } from "@/lib/validations/auth";

import { BACKEND_URL as API_URL } from "@/lib/config";

export function useRegister() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function mutate(data: RegisterInput) {
    setIsPending(true);
    setError(null);

    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: data.name, email: data.email, password: data.password }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        const msg = json.message ?? "Registration failed. Please try again.";
        setError(msg);
        toast.error(msg);
        setIsPending(false);
        return;
      }

      // Auto sign-in after successful registration
      const result = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (result?.error) {
        // Account created but auto-login failed — send to login page
        toast.success("Account created! Please sign in.");
        router.push("/login");
      } else {
        toast.success("Welcome! Your account has been created.");
        router.push("/dashboard");
      }
    } catch {
      const msg = "Something went wrong. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsPending(false);
    }
  }

  return { mutate, isPending, error };
}
