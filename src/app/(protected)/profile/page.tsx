"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSession } from "next-auth/react";
import { loadDecryptedToken, hasEncryptedToken, storeEncryptedToken } from "@/lib/tokenCrypto";

// ── Token update form ─────────────────────────────────────────────────────────

function UpdateTokenForm({
  onUpdated,
  userEmail,
}: {
  onUpdated: (token: string) => void;
  userEmail: string;
}) {
  const { update } = useSession();
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/auth/bolna-token", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: value.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message ?? "Failed to update token.");
        return;
      }
      // Encrypt and store locally for display on this page only
      await storeEncryptedToken(value.trim(), userEmail);
      // Sync session
      const updatePayload: Record<string, unknown> = { hasToken: true };
      if (data._newTokens?.accessToken) updatePayload.accessToken = data._newTokens.accessToken;
      if (data._newTokens?.refreshToken) updatePayload.refreshToken = data._newTokens.refreshToken;
      await update(updatePayload);
      setSuccess(true);
      onUpdated(value.trim());
      setValue("");
    } catch {
      setError("Network error. Please check your connection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="relative">
        <input
          type="password"
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(null); setSuccess(false); }}
          placeholder="Enter new Bolna API token…"
          autoComplete="off"
          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition pr-28"
        />
        <button
          type="submit"
          disabled={saving || !value.trim()}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50"
        >
          {saving ? "Saving…" : "Update"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {success && <p className="text-xs text-green-600">Token updated successfully.</p>}
    </form>
  );
}

// ── Main profile page ─────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { user, hasToken } = useAuth();
  const email = user?.email ?? "";

  const [plainToken, setPlainToken] = useState<string | null>(null);
  const [tokenVisible, setTokenVisible] = useState(false);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [localTokenExists, setLocalTokenExists] = useState(false);
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [copied, setCopied] = useState(false);

  // Check if an encrypted token exists in localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      setLocalTokenExists(hasEncryptedToken());
    }
  }, []);

  const revealToken = useCallback(async () => {
    if (plainToken) {
      setTokenVisible(true);
      return;
    }
    setTokenLoading(true);
    setTokenError(null);
    try {
      const decrypted = await loadDecryptedToken(email);
      if (decrypted) {
        setPlainToken(decrypted);
        setTokenVisible(true);
      } else {
        setTokenError("Token not available for display. Use the update form to re-enter your token.");
      }
    } catch {
      setTokenError("Failed to decrypt token.");
    } finally {
      setTokenLoading(false);
    }
  }, [plainToken, email]);

  function hideToken() {
    setTokenVisible(false);
  }

  async function copyToken() {
    if (!plainToken) return;
    await navigator.clipboard.writeText(plainToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const avatarInitial = user?.name?.[0]?.toUpperCase() ?? "U";

  return (
    <div className="fade-up flex flex-col h-full overflow-auto">
      <div className="px-4 sm:px-6 lg:px-8 pt-8 pb-12 max-w-2xl w-full mx-auto space-y-6">

        {/* ── Page title ── */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
          <p className="text-sm text-slate-500 mt-0.5">Your account and Bolna connection settings</p>
        </div>

        {/* ── Account card ── */}
        <div className="bg-white rounded-2xl shadow border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Account</h2>
          </div>
          <div className="px-6 py-5 flex items-center gap-5">
            {user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt="Avatar" className="w-16 h-16 rounded-full object-cover border-2 border-indigo-200 shrink-0" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white font-bold text-2xl shrink-0">
                {avatarInitial}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-lg font-bold text-slate-900 truncate">{user?.name ?? "—"}</p>
              <p className="text-sm text-slate-500 truncate">{user?.email ?? "—"}</p>
            </div>
          </div>
        </div>

        {/* ── Bolna connection card ── */}
        <div className="bg-white rounded-2xl shadow border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Bolna API Token</h2>
            <span className={[
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
              hasToken
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-amber-50 text-amber-700 border border-amber-200",
            ].join(" ")}>
              <span className={`w-1.5 h-1.5 rounded-full ${hasToken ? "bg-green-500" : "bg-amber-500"}`} />
              {hasToken ? "Connected" : "Not connected"}
            </span>
          </div>

          <div className="px-6 py-5 space-y-4">
            <p className="text-sm text-slate-600">
              Your Bolna API token is stored securely.{" "}
              {localTokenExists
                ? "Click Reveal to view it — it is decrypted locally and never sent over the network."
                : "To view your token here, update it using the form below (encrypted locally after entry)."}
            </p>

            {/* Token display row */}
            {hasToken && localTokenExists && (
              <div className="flex items-center gap-2">
                <div className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-sm text-slate-800 overflow-hidden">
                  {tokenVisible && plainToken ? (
                    <span className="break-all">{plainToken}</span>
                  ) : (
                    <span className="text-slate-400 tracking-widest select-none">{"•".repeat(32)}</span>
                  )}
                </div>

                {!tokenVisible ? (
                  <button
                    onClick={revealToken}
                    disabled={tokenLoading}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-colors disabled:opacity-50"
                    title="Reveal token (decrypted locally)"
                  >
                    {tokenLoading ? (
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                    Reveal
                  </button>
                ) : (
                  <>
                    <button
                      onClick={copyToken}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
                      title="Copy token"
                    >
                      {copied ? (
                        <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      )}
                      {copied ? "Copied!" : "Copy"}
                    </button>
                    <button
                      onClick={hideToken}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                      title="Hide token"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.638 0-8.573-3.007-9.963-7.178a1.012 1.012 0 010-.639c.58-1.73 1.63-3.27 2.998-4.484M6.11 6.11A9.97 9.97 0 0112 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639a10.016 10.016 0 01-1.352 2.69M6.11 6.11L3 3m3.11 3.11l3.78 3.78m3.89 3.89l3.78 3.78M17.89 17.89L21 21" />
                      </svg>
                      Hide
                    </button>
                  </>
                )}
              </div>
            )}

            {tokenError && (
              <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                {tokenError}
              </p>
            )}

            {/* Update token section */}
            <div className="pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowUpdateForm((v) => !v)}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                {showUpdateForm ? "Cancel update" : hasToken ? "Update token" : "Add Bolna token"}
              </button>
              {showUpdateForm && (
                <div className="mt-3">
                  <UpdateTokenForm
                    userEmail={email}
                    onUpdated={(tok) => {
                      setPlainToken(tok);
                      setTokenVisible(true);
                      setLocalTokenExists(true);
                      setShowUpdateForm(false);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Info note ── */}
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-indigo-50 border border-indigo-100">
          <svg className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-xs text-indigo-700 leading-relaxed">
            Your Bolna token is encrypted with AES-256-GCM derived from your account before being stored locally in this browser. It is never sent across the network in plaintext.
          </p>
        </div>

      </div>
    </div>
  );
}
