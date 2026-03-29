"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useAssistants,
  useDeleteAssistant,
  useUpdateWebhook,
} from "@/hooks/useAssistants";
import type { Assistant } from "@/hooks/useAssistants";
import { BACKEND_URL } from "@/lib/config";

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

function DeleteConfirmModal({
  agentName,
  onClose,
  onConfirm,
  isLoading,
}: {
  agentName: string;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape" && !isLoading) onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, isLoading]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { if (!isLoading) onClose(); }} />
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Delete Assistant</h3>
            <p className="text-sm text-slate-500">This action cannot be undone.</p>
          </div>
        </div>
        <p className="text-sm text-slate-600 mb-5">
          Are you sure you want to delete <span className="font-semibold text-slate-900">{agentName}</span>? It will be permanently removed from your Bolna account.
        </p>
        <div className="flex justify-end gap-2.5">
          <button onClick={onClose} disabled={isLoading}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-40">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={isLoading}
            className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-60 flex items-center gap-2">
            {isLoading && (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Webhook URL Modal ────────────────────────────────────────────────────────

function WebhookModal({
  agent,
  onClose,
  onSave,
  isSaving,
  saveError,
}: {
  agent: Assistant;
  onClose: () => void;
  onSave: (agentId: string, url: string) => void;
  isSaving: boolean;
  saveError: string | null;
}) {
  const DEFAULT_URL =
    (typeof window !== "undefined" ? BACKEND_URL : "") + "/api/webhook/bolna";

  const [url, setUrl] = useState(agent.webhook_url || DEFAULT_URL);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 60);
    function onKey(e: KeyboardEvent) { if (e.key === "Escape" && !isSaving) onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, isSaving]);

  function handleSave() {
    if (!url.trim()) { setLocalError("Webhook URL is required"); return; }
    setLocalError(null);
    onSave(agent.id, url.trim());
  }

  const displayError = localError ?? saveError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { if (!isSaving) onClose(); }} />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl p-6">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">Set Webhook URL</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Bolna will POST call events to this URL for <span className="font-semibold text-slate-700">{agent.agent_name}</span>
            </p>
          </div>
          <button onClick={() => { if (!isSaving) onClose(); }} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Webhook URL</label>
          <input
            ref={inputRef}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-backend.com/api/webhook/bolna"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition ${displayError ? "border-red-400" : "border-slate-200"}`}
          />
          {displayError && <p className="mt-1 text-xs text-red-500">{displayError}</p>}
          <p className="mt-1.5 text-xs text-slate-400">
            Your backend webhook is at: <span className="font-mono text-slate-600">/api/webhook/bolna</span>
          </p>
        </div>

        <div className="flex justify-end gap-2.5">
          <button onClick={onClose} disabled={isSaving}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-40">
            Cancel
          </button>
          <button onClick={handleSave} disabled={isSaving}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center gap-2">
            {isSaving && (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
              </svg>
            )}
            Save Webhook
          </button>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isReady = status === "processed";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${isReady ? "bg-green-100 text-green-800 border-green-300" : "bg-yellow-100 text-yellow-800 border-yellow-300"}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${isReady ? "bg-green-500" : "bg-yellow-400"}`} />
      {isReady ? "Ready" : "Processing"}
    </span>
  );
}

function TableSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden animate-pulse">
      <div className="h-12 bg-gray-50 border-b-2 border-indigo-500" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-4 px-4 py-3 border-b border-gray-100">
          <div className="h-4 bg-gray-200 rounded w-6" />
          <div className="h-4 bg-gray-200 rounded w-40" />
          <div className="h-4 bg-gray-200 rounded w-20" />
          <div className="h-4 bg-gray-200 rounded w-32" />
          <div className="h-4 bg-gray-200 rounded w-24" />
          <div className="h-4 bg-gray-200 rounded w-24" />
          <div className="h-4 bg-gray-200 rounded w-28" />
        </div>
      ))}
    </div>
  );
}

export default function AssistantsPage() {
  const router = useRouter();

  // ── TanStack Query hooks ──────────────────────────────────────────────────
  const { data: agents = [], isLoading, error, refetch } = useAssistants();
  const { mutate: deleteAssistant, isPending: deleteLoading } = useDeleteAssistant();
  const updateWebhook = useUpdateWebhook();

  // ── Local UI state ────────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [webhookAgent, setWebhookAgent] = useState<Assistant | null>(null);
  const [deleteAgent, setDeleteAgent] = useState<Assistant | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // ── Derived ───────────────────────────────────────────────────────────────
  const filtered = agents.filter((a) => a.agent_name.toLowerCase().includes(search.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const pagedAgents = filtered.slice((page - 1) * limit, page * limit);

  function handleDelete() {
    if (!deleteAgent) return;
    deleteAssistant(deleteAgent.id, { onSuccess: () => setDeleteAgent(null) });
  }

  function handleWebhookSave(agentId: string, url: string) {
    updateWebhook.mutate(
      { agentId, webhookUrl: url },
      { onSuccess: () => { setWebhookAgent(null); updateWebhook.reset(); } }
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Toolbar */}
      <div className="px-4 sm:px-6 lg:px-8 pt-4 pb-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-48">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input type="text" placeholder="Search assistants…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-3.5 py-2 text-sm rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
          </div>
          <button onClick={() => refetch()} className="p-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors" title="Refresh">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          </button>
          <Link href="/assistants/new" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold shadow-sm hover:bg-indigo-700 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Assistant
          </Link>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 pb-8">
        {isLoading ? <TableSkeleton /> : error ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-sm text-gray-500 mb-4">{(error as Error).message}</p>
            <button onClick={() => refetch()} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors">Retry</button>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-gray-100" style={{ minWidth: "960px" }}>
                <thead className="bg-gray-50 border-b-2 border-indigo-500">
                  <tr>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 w-10">No.</th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 min-w-40">Assistant Name</th>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 min-w-24">Status</th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 min-w-36">LLM</th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 min-w-32">Voice</th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 min-w-28">ASR</th>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 min-w-36">Welcome Message</th>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap min-w-28">Webhook</th>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap min-w-20">Edit</th>
                    <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap min-w-20">Delete</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="px-4 py-16 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <svg className="w-14 h-14 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3" />
                          </svg>
                          <p className="text-base font-semibold text-gray-600">
                            {search ? `No assistants match "${search}"` : "No assistants found"}
                          </p>
                          {!search && (
                            <Link href="/assistants/new" className="mt-1 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors">
                              Create your first assistant
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : pagedAgents.map((agent, index) => {
                    const task = agent.tasks?.[0];
                    const llm = task?.tools_config?.llm_agent?.llm_config;
                    const synth = task?.tools_config?.synthesizer;
                    const asr = task?.tools_config?.transcriber;
                    const llmLabel = llm ? [llm.provider, llm.model].filter(Boolean).join(" / ") : "—";
                    const voiceLabel = synth?.provider
                      ? [synth.provider, synth.provider_config?.voice ?? synth.provider_config?.model].filter(Boolean).join(" — ")
                      : "—";
                    const asrLabel = asr?.provider
                      ? [asr.provider, asr.model, asr.language].filter(Boolean).join(" · ")
                      : "—";
                    return (
                      <tr key={agent.id} className="hover:bg-indigo-50 transition-colors">
                        <td className="px-3 py-3 text-center text-sm font-semibold text-gray-700 border-r border-gray-200">{(page - 1) * limit + index + 1}</td>
                        <td className="px-3 py-3 border-r border-gray-200">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-linear-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shrink-0">
                              <span className="text-xs font-bold text-white">{agent.agent_name.substring(0, 2).toUpperCase()}</span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate">{agent.agent_name}</p>
                              <p className="text-xs text-gray-400 font-mono truncate">{agent.id.slice(0, 18)}…</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center border-r border-gray-200"><StatusBadge status={agent.agent_status} /></td>
                        <td className="px-3 py-3 text-sm text-gray-600 border-r border-gray-200 whitespace-nowrap">{llmLabel}</td>
                        <td className="px-3 py-3 text-sm text-gray-600 border-r border-gray-200 whitespace-nowrap">{voiceLabel}</td>
                        <td className="px-3 py-3 text-sm text-gray-600 border-r border-gray-200 whitespace-nowrap">{asrLabel}</td>
                        <td className="px-3 py-3 text-sm text-gray-500 max-w-50 border-r border-gray-200">
                          <p className="truncate italic">{agent.agent_welcome_message ? `"${agent.agent_welcome_message}"` : "—"}</p>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            onClick={() => { updateWebhook.reset(); setWebhookAgent(agent); }}
                            title={agent.webhook_url ? `Webhook: ${agent.webhook_url}` : "Set webhook URL"}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                              agent.webhook_url
                                ? "bg-green-100 text-green-700 hover:bg-green-200 border border-green-200"
                                : "bg-slate-100 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200"
                            }`}
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                            </svg>
                            {agent.webhook_url ? "Set" : "Add"}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            onClick={() => router.push(`/assistants/${agent.id}/edit`)}
                            title="Edit assistant"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 transition-colors"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                            </svg>
                            Edit
                          </button>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            onClick={() => setDeleteAgent(agent)}
                            title="Delete assistant"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                            </svg>
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ── Pagination — outside overflow-x-auto so it never scrolls horizontally ── */}
            {filtered.length > 0 && (
              <div className="border-t-2 border-indigo-500 bg-gray-50 px-4 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {(page - 1) * limit + 1}–{Math.min(page * limit, filtered.length)} of {filtered.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={limit}
                      onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    >
                      {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}
                    </select>
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white disabled:opacity-40 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
                      Prev
                    </button>
                    <span className="text-sm font-medium text-slate-600 tabular-nums px-1">{page} / {totalPages}</span>
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page >= totalPages}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white disabled:opacity-40 transition-colors"
                    >
                      Next
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {webhookAgent && (
        <WebhookModal
          agent={webhookAgent}
          onClose={() => { setWebhookAgent(null); updateWebhook.reset(); }}
          onSave={handleWebhookSave}
          isSaving={updateWebhook.isPending}
          saveError={updateWebhook.error?.message ?? null}
        />
      )}
      {deleteAgent && (
        <DeleteConfirmModal
          agentName={deleteAgent.agent_name}
          onClose={() => setDeleteAgent(null)}
          onConfirm={handleDelete}
          isLoading={deleteLoading}
        />
      )}
    </div>
  );
}
