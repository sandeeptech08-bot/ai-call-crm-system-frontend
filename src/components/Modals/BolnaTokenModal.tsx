"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { storeEncryptedToken } from "@/lib/tokenCrypto";

interface BolnaUserInfo {
  bolnaId: string | null;
  name: string | null;
  email: string | null;
  wallet: number | null;
}

interface BolnaTokenModalProps {
  open: boolean;
}

export function BolnaTokenModal({ open }: BolnaTokenModalProps) {
  const { update, data: session } = useSession();
  const router = useRouter();

  const [token, setToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<"verifying" | "saving" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bolnaInfo, setBolnaInfo] = useState<BolnaUserInfo | null>(null);

  async function handleSave() {
    if (!token.trim()) {
      setError("Please enter your Bolna API token.");
      return;
    }

    setIsLoading(true);
    setLoadingStep("verifying");
    setError(null);

    try {
      // Call the Next.js proxy (/api/auth/bolna-token) — same origin, no CORS issues.
      // Auth is handled server-side from the NextAuth session.
      const res = await fetch("/api/auth/bolna-token", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (res.status === 401) {
          // Session expired — sign out automatically and redirect to login
          await signOut({ callbackUrl: "/login" });
          return;
        }
        setError(data.message ?? "Failed to verify token. Please try again.");
        return;
      }

      setLoadingStep("saving");

      if (data.bolnaUserInfo) setBolnaInfo(data.bolnaUserInfo);

      // Encrypt the raw token client-side and persist to localStorage (never sent over network)
      const email = session?.user?.email ?? "bolna-user";
      await storeEncryptedToken(token, email);

      // If the proxy silently refreshed the backend JWT, sync new tokens into session
      const updatePayload: Record<string, unknown> = { hasToken: true };
      if (data._newTokens?.accessToken) updatePayload.accessToken = data._newTokens.accessToken;
      if (data._newTokens?.refreshToken) updatePayload.refreshToken = data._newTokens.refreshToken;
      await update(updatePayload);

      // Flag for first-time onboarding tour (checked on next render by layout).
      // Keyed by user ID so each account gets its own independent tour state.
      try {
        const userId = session?.user?.id ?? "unknown";
        if (!localStorage.getItem(`bolna_onboarded:${userId}`)) {
          localStorage.setItem(`bolna_onboarding_pending:${userId}`, "true");
        }
      } catch {
        // ignore
      }

      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
      setLoadingStep(null);
    }
  }

  // ── Success state ──────────────────────────────────────────────────
  if (bolnaInfo) {
    return (
      <Modal open={open} title="Bolna Account Connected" persistent>
        <div className="space-y-4">
          <div className="rounded-lg bg-green-50 border border-green-200 p-4 space-y-2">
            <div className="flex items-center gap-2 text-green-700 font-semibold text-sm">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Token verified successfully
            </div>
            {bolnaInfo.name && (
              <p className="text-sm text-slate-700">
                <span className="font-medium">Name:</span> {bolnaInfo.name}
              </p>
            )}
            {bolnaInfo.email && (
              <p className="text-sm text-slate-700">
                <span className="font-medium">Email:</span> {bolnaInfo.email}
              </p>
            )}
            {bolnaInfo.wallet !== null && (
              <p className="text-sm text-slate-700">
                <span className="font-medium">Wallet balance:</span> ₹{bolnaInfo.wallet.toFixed(2)}
              </p>
            )}
          </div>
          <p className="text-xs text-slate-500">Redirecting you to the dashboard…</p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} title="Connect Bolna Platform" persistent>
      <div className="space-y-4">
        <p className="text-sm text-slate-600 leading-relaxed">
          Add your Bolna API key to start creating AI voice assistants. Get it from{" "}
          <a
            href="https://platform.bolna.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 hover:underline font-medium"
          >
            platform.bolna.ai
          </a>{" "}
          → <span className="font-medium">Developers</span> tab.
        </p>

        <Input
          type="password"
          placeholder="Enter your Bolna API token…"
          value={token}
          onChange={(e) => {
            setToken(e.target.value);
            if (error) setError(null);
          }}
          error={error ?? undefined}
          autoComplete="off"
        />

        {isLoading && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <svg className="animate-spin h-4 w-4 text-indigo-500 shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            {loadingStep === "verifying" ? "Verifying token with Bolna…" : "Saving…"}
          </div>
        )}

        <Button
          onClick={handleSave}
          disabled={isLoading || !token.trim()}
          className="w-full"
        >
          {loadingStep === "verifying"
            ? "Verifying…"
            : loadingStep === "saving"
              ? "Saving…"
              : "Verify & Save Token"}
        </Button>

        <div className="pt-1 border-t border-slate-100 flex justify-center">
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            disabled={isLoading}
            className="text-xs text-slate-400 hover:text-red-500 transition-colors disabled:opacity-40 flex items-center gap-1.5 py-1"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
            </svg>
            Sign out instead
          </button>
        </div>
      </div>
    </Modal>
  );
}
