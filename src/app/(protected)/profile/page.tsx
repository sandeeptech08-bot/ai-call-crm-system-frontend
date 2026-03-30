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
    <div className="flex flex-col min-h-full overflow-auto bg-slate-50">

      {/* ──────── HERO BANNER ──────── */}
      <div className="relative bg-linear-to-br from-slate-900 via-indigo-950 to-slate-900 px-6 sm:px-8 pt-10 pb-24 overflow-hidden">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-indigo-600/20 blur-3xl" />
          <div className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-violet-600/20 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "36px 36px" }} />
        </div>

        <div className="relative z-10 max-w-2xl mx-auto flex flex-col sm:flex-row items-center sm:items-end gap-6">
          {/* Avatar */}
          {user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt="Avatar"
              className="w-24 h-24 rounded-3xl object-cover ring-4 ring-white/20 shadow-xl shrink-0" />
          ) : (
            <div className="w-24 h-24 rounded-3xl bg-linear-to-br from-indigo-400 to-violet-600 flex items-center justify-center text-white font-black text-4xl ring-4 ring-white/20 shadow-xl shrink-0">
              {avatarInitial}
            </div>
          )}

          {/* Name / email / status */}
          <div className="text-center sm:text-left pb-1 flex-1 min-w-0">
            <p className="text-2xl font-extrabold text-white truncate">{user?.name ?? "—"}</p>
            <p className="text-sm text-white/60 mt-0.5 truncate">{user?.email ?? "—"}</p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border
              backdrop-blur-sm
              ${hasToken
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/30'}">
              <span className={`w-1.5 h-1.5 rounded-full ${hasToken ? "bg-emerald-400" : "bg-amber-400"}`} />
              {hasToken ? "Bolna Connected" : "Bolna Not Connected"}
            </div>
          </div>
        </div>
      </div>

      {/* ──────── CONTENT (overlapping hero) ──────── */}
      <div className="px-6 sm:px-8 -mt-12 pb-10 max-w-2xl w-full mx-auto space-y-5">

        {/* Bolna API Token card */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                <svg className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
                </svg>
              </div>
              <h2 className="text-sm font-bold text-slate-800">Bolna API Token</h2>
            </div>
            <span className={[
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border",
              hasToken
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200",
            ].join(" ")}>
              <span className={`w-1.5 h-1.5 rounded-full ${hasToken ? "bg-emerald-500" : "bg-amber-500"}`} />
              {hasToken ? "Connected" : "Not connected"}
            </span>
          </div>

          <div className="px-6 py-5 space-y-4">
            <p className="text-sm text-slate-500 leading-relaxed">
              {localTokenExists
                ? "Your token is stored locally (encrypted). Click Reveal to view — it is decrypted in-browser and never sent over the network."
                : "To view your token here, update it using the form below. It will be encrypted locally after entry."}
            </p>

            {/* Token display row */}
            {hasToken && localTokenExists && (
              <div className="flex items-center gap-2">
                <div className="flex-1 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-sm text-slate-800 overflow-hidden">
                  {tokenVisible && plainToken ? (
                    <span className="break-all">{plainToken}</span>
                  ) : (
                    <span className="text-slate-400 tracking-widest select-none">{"•".repeat(28)}</span>
                  )}
                </div>

                {!tokenVisible ? (
                  <button
                    onClick={revealToken}
                    disabled={tokenLoading}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all disabled:opacity-50"
                    title="Reveal token"
                  >
                    {tokenLoading ? (
                      <svg className="w-4 h-4 animate-spin text-indigo-500" fill="none" viewBox="0 0 24 24">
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
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all"
                      title="Copy token"
                    >
                      {copied ? (
                        <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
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
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-50 transition-all"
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
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                {tokenError}
              </p>
            )}

            {/* Update token toggle */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <button
                onClick={() => setShowUpdateForm((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                {showUpdateForm ? (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    Cancel
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" /></svg>
                    {hasToken ? "Update token" : "Add Bolna token"}
                  </>
                )}
              </button>

              {showUpdateForm && (
                <UpdateTokenForm
                  userEmail={email}
                  onUpdated={(tok) => {
                    setPlainToken(tok);
                    setTokenVisible(true);
                    setLocalTokenExists(true);
                    setShowUpdateForm(false);
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Info note */}
        <div className="flex items-start gap-3 px-4 py-3.5 rounded-2xl bg-indigo-50 border border-indigo-100">
          <svg className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
          </svg>
          <p className="text-xs text-indigo-700 leading-relaxed">
            Your Bolna token is encrypted with <strong>AES-256-GCM</strong> derived from your account credentials before being stored locally in this browser. It is never transmitted over the network in plaintext.
          </p>
        </div>
      </div>
    </div>
  );
}
