"use client";

import { useEffect, useState, useRef } from "react";
import { useSocket } from "@/hooks/useSocket";
import { useLeads, useCreateLead, useCallLead, useLeadSocketUpdater } from "@/hooks/useLeads";
import type { Lead } from "@/hooks/useLeads";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Project {
  _id: string;
  name: string;
  phoneNumber?: string | null;
  agentId?: string | null;
  agentName?: string | null;
}

interface LeadFormData {
  leadName: string;
  phone: string;
  email: string;
  notes: string;
  source: string;
  projectId: string;
  projectName: string;
  agentId: string;
  agentName: string;
  fromPhoneNumber: string;
  countryCode: string;
}

interface LeadCallRecord {
  _id: string;
  execution_id: string;
  status: string;
  call_duration?: number;
  agent_name?: string | null;
  hangup_reason?: string | null;
  hangup_by?: string | null;
  transcript?: string | null;
  recording_url?: string | null;
  extracted_data?: Record<string, unknown> | null;
  createdAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const CALL_STATUS_COLORS: Record<string, string> = {
  pending: "bg-slate-100 text-slate-600",
  queued: "bg-blue-50 text-blue-600",
  initiated: "bg-blue-100 text-blue-700",
  ringing: "bg-yellow-50 text-yellow-600",
  in_progress: "bg-indigo-100 text-indigo-700",
  completed: "bg-green-100 text-green-700",
  call_disconnected: "bg-orange-100 text-orange-700",
  failed: "bg-red-100 text-red-600",
  error: "bg-red-50 text-red-500",
  no_answer: "bg-slate-100 text-slate-500",
  busy: "bg-yellow-100 text-yellow-700",
  cancelled: "bg-slate-100 text-slate-400",
};

const INTEREST_COLORS: Record<string, string> = {
  high: "bg-green-100 text-green-700",
  medium: "bg-yellow-100 text-yellow-700",
  low: "bg-red-100 text-red-600",
};

function formatStatus(s: string) {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDuration(secs?: number) {
  if (!secs) return "—";
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

// ─── Lead Modal (Create only) ─────────────────────────────────────────────────

function LeadModal({
  open,
  onClose,
  onSave,
  saving,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: LeadFormData) => void;
  saving: boolean;
}) {
  if (!open) return null;
  return <LeadModalInner key="new" onClose={onClose} onSave={onSave} saving={saving} />;
}

function LeadModalInner({
  onClose,
  onSave,
  saving,
}: {
  onClose: () => void;
  onSave: (data: LeadFormData) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<LeadFormData>({
    leadName: "",
    phone: "",
    email: "",
    notes: "",
    source: "manual",
    projectId: "",
    projectName: "",
    agentId: "",
    agentName: "",
    fromPhoneNumber: "",
    countryCode: "+91",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof LeadFormData, string>>>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingDropdowns, setLoadingDropdowns] = useState(true);

  useEffect(() => {
    setTimeout(() => nameRef.current?.focus(), 80);
    fetch("/api/projects").then((r) => r.json()).catch(() => ({})).then((prData) => {
      const projectList: Project[] = prData?.projects ?? prData?.data ?? [];
      setProjects(projectList);
      setLoadingDropdowns(false);
    });
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  function handleProjectChange(projectId: string) {
    const project = projects.find((p) => p._id === projectId);
    setForm((f) => ({
      ...f,
      projectId,
      projectName: project?.name ?? "",
      agentId: project?.agentId || f.agentId || "",
      agentName: project?.agentName || f.agentName || "",
      fromPhoneNumber: project?.phoneNumber || "",
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Partial<Record<keyof LeadFormData, string>> = {};
    if (!form.leadName.trim()) errs.leadName = "Name is required";
    if (!form.phone.trim()) errs.phone = "Phone is required";
    if (!form.projectId) errs.projectId = "Project is required";
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    // Combine countryCode + phone digits before saving
    const digits = form.phone.replace(/\D/g, "");
    const combined = form.phone.startsWith("+") ? form.phone : `${form.countryCode}${digits}`;
    onSave({ ...form, phone: combined });
  }

  const inputCls = (k: keyof LeadFormData) =>
    `w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition ${
      errors[k] ? "border-red-400" : "border-slate-200"
    }`;
  const selectCls =
    "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition";

  const field = (label: string, k: keyof LeadFormData, input: React.ReactNode) => (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
      {input}
      {errors[k] && <p className="mt-1 text-xs text-red-500">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => {
          if (!saving) onClose();
        }}
      />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h2 className="text-lg font-bold text-slate-900">New Lead</h2>
          <button
            onClick={() => {
              if (!saving) onClose();
            }}
            disabled={saving}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-40"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
          <div className="px-6 py-5 space-y-4">
            {field(
              "Full name *",
              "leadName",
              <input
                ref={nameRef}
                type="text"
                value={form.leadName}
                onChange={(e) => setForm((f) => ({ ...f, leadName: e.target.value }))}
                placeholder="e.g. Rahul Sharma"
                maxLength={100}
                className={inputCls("leadName")}
              />
            )}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Phone *</label>
              <div className={`flex rounded-xl border overflow-hidden transition ${errors.phone ? "border-red-400" : "border-slate-200"}`}>
                <select
                  value={form.countryCode}
                  onChange={(e) => setForm((f) => ({ ...f, countryCode: e.target.value }))}
                  className="shrink-0 px-2.5 py-2.5 text-sm text-slate-900 bg-slate-50 border-r border-slate-200 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500"
                >
                  <option value="+91">🇮🇳 +91</option>
                  <option value="+1">🇺🇸 +1</option>
                  <option value="+44">🇬🇧 +44</option>
                  <option value="+971">🇦🇪 +971</option>
                  <option value="+65">🇸🇬 +65</option>
                  <option value="+61">🇦🇺 +61</option>
                  <option value="+49">🇩🇪 +49</option>
                  <option value="+33">🇫🇷 +33</option>
                  <option value="+81">🇯🇵 +81</option>
                  <option value="+86">🇨🇳 +86</option>
                </select>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/[^0-9]/g, "") }))}
                  placeholder="9876543210"
                  maxLength={15}
                  className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500 bg-white"
                />
              </div>
              {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
            </div>
            {field(
              "Email",
              "email",
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="rahul@example.com"
                className={inputCls("email")}
              />
            )}
            {field(
              "Project *",
              "projectId",
              loadingDropdowns ? (
                <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
              ) : (
                <select
                  value={form.projectId}
                  onChange={(e) => handleProjectChange(e.target.value)}
                  className={`${selectCls} ${errors.projectId ? "border-red-400" : ""}`}
                >
                  <option value="">Select project…</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )
            )}
            {field(
              "Notes",
              "notes",
              <textarea
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={3}
                placeholder="Any additional notes…"
                className={`${inputCls("notes")} resize-none`}
              />
            )}
          </div>
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!saving) onClose();
              }}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {saving && (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"
                  />
                </svg>
              )}
              Add lead
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Lead Call History Panel ──────────────────────────────────────────────────

function LeadCallHistoryPanel({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const [records, setRecords] = useState<LeadCallRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/leads/${lead._id}/call-history?limit=50`)
      .then((r) => r.json())
      .then((d) => { if (!cancelled) { setRecords(d?.callHistory ?? []); setLoading(false); } })
      .catch(() => { if (!cancelled) { setRecords([]); setLoading(false); } });
    return () => { cancelled = true; };
  }, [lead._id]);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg bg-white shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-linear-to-r from-indigo-600 to-indigo-700 px-5 py-4 shrink-0">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <h3 className="text-white font-bold text-base truncate">{lead.leadName}</h3>
              <p className="text-indigo-200 text-xs mt-0.5 font-mono">{lead.phone}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-indigo-200 text-xs">{records.length} call{records.length !== 1 ? "s" : ""}</span>
              <button onClick={onClose} className="p-1.5 text-white hover:bg-white/20 rounded-lg transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          {/* Lead summary pills */}
          <div className="flex flex-wrap gap-2 mt-3">
            {lead.aiRecommendInterest && (
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${INTEREST_COLORS[lead.aiRecommendInterest] ?? "bg-white/20 text-white"}`}>
                Client Interest: {lead.aiRecommendInterest}
              </span>
            )}
            {lead.leadCallStatus && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/20 text-white">
                {formatStatus(lead.leadCallStatus)}
              </span>
            )}
            {lead.callbackAt && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-400/30 text-amber-100">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Callback: {new Date(lead.callbackAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-gray-50">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-white animate-pulse border border-gray-100" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mb-3">
                <svg className="w-6 h-6 text-indigo-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 6.75z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-slate-600">No calls yet</p>
              <p className="text-xs text-slate-400 mt-1">Call history will appear here</p>
            </div>
          ) : (
            <div className="space-y-2 p-4">
              {records.map((rec, i) => {
                const isOpen = expanded === rec._id;
                const hasAudio = !!rec.recording_url;
                const hasTranscript = !!rec.transcript?.trim();
                const hasData = !!(rec.extracted_data && Object.keys(rec.extracted_data).length > 0);
                return (
                  <div key={rec._id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    {/* Card header — always visible */}
                    <button
                      className="w-full px-4 pt-3 pb-3 text-left"
                      onClick={() => setExpanded(isOpen ? null : rec._id)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-bold text-slate-400">#{i + 1}</span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${CALL_STATUS_COLORS[rec.status] ?? "bg-slate-100 text-slate-500"}`}>
                            {formatStatus(rec.status)}
                          </span>
                          {hasAudio && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-600 border border-blue-100">
                              <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 24 24"><path d="M11.26 3.691A1.2 1.2 0 0112 3.5c.305 0 .6.1.836.281L19.71 9H21a1.5 1.5 0 011.5 1.5v3A1.5 1.5 0 0121 15h-1.29l-6.874 5.219c-.236.181-.53.281-.836.281a1.2 1.2 0 01-1.2-1.2V4.7c0-.407.207-.785.46-1.009z"/></svg>
                              Audio
                            </span>
                          )}
                          {hasTranscript && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 text-purple-600 border border-purple-100">Transcript</span>
                          )}
                          {hasData && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-green-50 text-green-600 border border-green-100">Data</span>
                          )}
                        </div>
                        <svg className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </div>
                      <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-400">
                        <span>{formatDate(rec.createdAt)}</span>
                        <span>{formatDuration(rec.call_duration)}</span>
                        {rec.agent_name && <span className="truncate max-w-28">{rec.agent_name}</span>}
                      </div>
                    </button>

                    {/* Expanded content */}
                    {isOpen && (
                      <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 space-y-3">
                        {/* Meta info */}
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                          {rec.hangup_reason && (
                            <><span className="text-slate-500 font-medium">Hangup reason</span><span className="text-slate-700">{rec.hangup_reason}</span></>
                          )}
                          {rec.hangup_by && (
                            <><span className="text-slate-500 font-medium">Hangup by</span><span className="text-slate-700">{rec.hangup_by}</span></>
                          )}
                        </div>

                        {/* Audio player */}
                        {hasAudio && (
                          <div>
                            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Recording</p>
                            <audio controls src={rec.recording_url!} className="w-full h-9 rounded-lg" preload="none" />
                          </div>
                        )}

                        {/* Extracted data */}
                        {hasData && (
                          <div>
                            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1.5">AI Extracted Data</p>
                            <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
                              {Object.entries(rec.extracted_data!).map(([k, v]) => (
                                <div key={k} className="flex justify-between items-start gap-2 px-3 py-1.5 text-xs">
                                  <span className="text-slate-500 font-medium shrink-0 capitalize">{k.replace(/_/g, " ")}</span>
                                  <span className="text-slate-800 text-right wrap-break-word max-w-[55%]">{String(v ?? "—")}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Transcript */}
                        {hasTranscript && (
                          <div>
                            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Transcript</p>
                            <div className="bg-white rounded-lg border border-gray-200 p-3 max-h-56 overflow-y-auto">
                              <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">{rec.transcript}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function LeadsPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [callStatus, setCallStatus] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);

  const [filterOpen, setFilterOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [callError, setCallError] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  const socket = useSocket();
  const { patchLead } = useLeadSocketUpdater();

  // ── TanStack Query ────────────────────────────────────────────────────────
  const filters = { page, limit, search, call_status: callStatus || undefined, project_id: projectFilter || undefined };
  const { data, isPending, isError, error, refetch } = useLeads(filters);
  const createLead = useCreateLead();
  const callLead = useCallLead();

  const leads = data?.leads ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  // ── Socket: live updates → patch TanStack Query cache ────────────────────
  useEffect(() => {
    if (!socket) return;

    function onFullUpdate(payload: {
      leadId: string;
      status: string;
      aiRecommendInterest?: string | null;
      leadCallStatus?: string | null;
      callbackRequired?: boolean | null;
      callbackAt?: string | null;
    }) {
      patchLead(payload.leadId, {
        call_status: payload.status,
        ...(payload.aiRecommendInterest !== undefined && { aiRecommendInterest: payload.aiRecommendInterest }),
        ...(payload.leadCallStatus !== undefined && { leadCallStatus: payload.leadCallStatus }),
        ...(payload.callbackRequired !== undefined && { callbackRequired: payload.callbackRequired ?? false }),
        ...(payload.callbackAt !== undefined && { callbackAt: payload.callbackAt }),
      });
    }

    function onSimpleUpdate({ leadId, status }: { leadId: string; status: string }) {
      patchLead(leadId, { call_status: status });
    }

    socket.on("lead:status:updated", onFullUpdate);
    socket.on("lead:call:initiated", onSimpleUpdate);
    socket.on("lead:call:failed", onSimpleUpdate);

    return () => {
      socket.off("lead:status:updated", onFullUpdate);
      socket.off("lead:call:initiated", onSimpleUpdate);
      socket.off("lead:call:failed", onSimpleUpdate);
    };
  }, [socket, patchLead]);

  // ── Debounce search ───────────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // ── Projects list for filters & modal ────────────────────────────────────
  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d?.projects ?? d?.data ?? []))
      .catch(() => {});
  }, []);

  // ── Mutations ─────────────────────────────────────────────────────────────
  async function handleSave(formData: LeadFormData) {
    setSaveError(null);
    try {
      await createLead.mutateAsync({
        leadName: formData.leadName,
        phone: formData.phone,
        email: formData.email || undefined,
        notes: formData.notes || undefined,
        source: formData.source,
        projectId: formData.projectId,
        projectName: formData.projectName || undefined,
        agentId: formData.agentId || undefined,
        agentName: formData.agentName || undefined,
        fromPhoneNumber: formData.fromPhoneNumber || undefined,
      });
      setModalOpen(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed");
    }
  }

  async function handleCall(leadId: string) {
    setCallError(null);
    try {
      await callLead.mutateAsync(leadId);
    } catch (err) {
      setCallError(err instanceof Error ? err.message : "Failed to initiate call");
    }
  }

  const callingId = callLead.isPending ? callLead.variables : null;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Toolbar */}
      <div className="px-6 pt-4 pb-3 shrink-0">
        {/* Top row: search + filter button + add */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative flex-1 min-w-0">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, phone, email…"
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            />
            {searchInput && (
              <button onClick={() => setSearchInput("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            )}
          </div>

          {/* Filter toggle */}
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium transition-colors shrink-0 ${
              callStatus || projectFilter
                ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
            </svg>
            <span className="hidden sm:inline">Filters</span>
            {(callStatus || projectFilter) && (
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                {[callStatus, projectFilter].filter(Boolean).length}
              </span>
            )}
          </button>

          {/* Add Lead button */}
          <button
            onClick={() => { setModalOpen(true); setSaveError(null); }}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 active:bg-indigo-800 transition-colors shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span className="hidden sm:inline">Add Lead</span>
          </button>
        </div>

        {/* Desktop inline filter panel */}
        {filterOpen && (
          <div className="hidden md:block mt-3 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Status</span>
                <select value={callStatus} onChange={(e) => { setCallStatus(e.target.value); setPage(1); }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition">
                  <option value="">All</option>
                  {["pending","queued","initiated","ringing","in_progress","completed","call_disconnected","failed","error","no_answer","busy","cancelled"].map((s) => (
                    <option key={s} value={s}>{formatStatus(s)}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Project</span>
                <select value={projectFilter} onChange={(e) => { setProjectFilter(e.target.value); setPage(1); }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition">
                  <option value="">All</option>
                  {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
              </div>
              {(callStatus || projectFilter) && (
                <button onClick={() => { setCallStatus(""); setProjectFilter(""); setPage(1); }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors">
                  Clear all
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile bottom sheet filter */}
      {filterOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setFilterOpen(false)} />
          <div className="relative bg-white rounded-t-3xl shadow-2xl px-5 pt-5 pb-8">
            {/* Handle */}
            <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-5" />
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-slate-900">Filters</h3>
              <button onClick={() => setFilterOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">Call Status</label>
                <select value={callStatus} onChange={(e) => { setCallStatus(e.target.value); setPage(1); }}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition">
                  <option value="">All statuses</option>
                  {["pending","queued","initiated","ringing","in_progress","completed","call_disconnected","failed","error","no_answer","busy","cancelled"].map((s) => (
                    <option key={s} value={s}>{formatStatus(s)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">Project</label>
                <select value={projectFilter} onChange={(e) => { setProjectFilter(e.target.value); setPage(1); }}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition">
                  <option value="">All projects</option>
                  {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => { setCallStatus(""); setProjectFilter(""); setPage(1); setFilterOpen(false); }}
                className="flex-1 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >Clear all</button>
              <button
                onClick={() => setFilterOpen(false)}
                className="flex-1 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
              >Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-auto px-6 pb-6">
        {isPending ? (
          <div className="space-y-3 mt-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-red-500 text-sm font-medium">{(error as Error)?.message ?? "Failed to load leads"}</p>
            <button onClick={() => refetch()} className="mt-3 text-sm text-indigo-600 hover:underline">
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* ── Mobile cards (md:hidden) ── */}
            <div className="md:hidden">
              {leads.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
                    <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800 mb-1">No leads found</h3>
                  <p className="text-sm text-slate-500">{search || callStatus || projectFilter ? "Try adjusting your filters" : "Add your first lead to get started"}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {leads.map((lead, idx) => (
                    <div key={lead._id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 cursor-pointer active:bg-indigo-50 transition-colors"
                      onClick={(e) => { const t = e.target as HTMLElement; if (!t.closest("button")) setSelectedLead(lead); }}>
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-9 h-9 rounded-full bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0">
                          <span className="text-xs font-bold text-white">{lead.leadName.substring(0, 2).toUpperCase()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{lead.leadName}</p>
                          <p className="text-xs font-mono text-slate-400">{lead.phone}</p>
                        </div>
                        <span className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${CALL_STATUS_COLORS[lead.call_status] ?? "bg-slate-100 text-slate-500"}`}>
                          {formatStatus(lead.call_status)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-3">
                        {lead.projectName && <div><span className="text-gray-400">Project: </span><span className="text-gray-700 font-medium">{lead.projectName}</span></div>}
                        {lead.agentName && <div><span className="text-gray-400">Agent: </span><span className="text-gray-700 font-medium">{lead.agentName}</span></div>}
                        {lead.aiRecommendInterest && (
                          <div><span className="text-gray-400">Interest: </span>
                            <span className={`font-medium ${INTEREST_COLORS[lead.aiRecommendInterest]?.split(" ")[1] ?? "text-slate-600"}`}>
                              {lead.aiRecommendInterest.charAt(0).toUpperCase() + lead.aiRecommendInterest.slice(1)}
                            </span>
                          </div>
                        )}
                        {lead.callbackAt && (
                          <div className="col-span-2"><span className="text-amber-600 font-medium">
                            <svg className="w-3 h-3 inline mr-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            {(() => { const d = new Date(lead.callbackAt!); return `Callback: ${d.getDate()} ${d.toLocaleString("en-IN",{month:"short"})} at ${d.toLocaleString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true}).toUpperCase()}`; })()}
                          </span></div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                        <button onClick={() => handleCall(lead._id)}
                          disabled={callingId === lead._id || ["queued","initiated","ringing","in_progress"].includes(lead.call_status)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-green-100 text-green-700 border border-green-200 disabled:opacity-50 transition-colors">
                          {callingId === lead._id
                            ? <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"/></svg>
                            : <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 6.75z"/></svg>
                          }
                          Call
                        </button>
                        <button onClick={() => setSelectedLead(lead)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 transition-colors">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                          History
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {/* Mobile pagination */}
              {total > 0 && (
                <div className="mt-4 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 tabular-nums">{(page-1)*limit+1}–{Math.min(page*limit,total)} of {total}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}
                      className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 disabled:opacity-40 transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
                    </button>
                    <span className="text-sm font-semibold text-slate-700 tabular-nums min-w-10 text-center">{page}/{totalPages||1}</span>
                    <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page>=totalPages}
                      className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 disabled:opacity-40 transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ── Desktop table (hidden md:block) ── */}
            <div className="hidden md:block overflow-hidden rounded-xl shadow border border-gray-200">
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b-2 border-indigo-500">
                    <th className="text-center px-3 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 w-10">N</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200">Name</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200">Phone</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden lg:table-cell">Project</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden xl:table-cell">Agent</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden xl:table-cell">Interest</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden lg:table-cell">Callback</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leads.length === 0 ? (
                    <tr><td colSpan={9} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center">
                          <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"/></svg>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-800">No leads found</h3>
                        <p className="text-sm text-slate-500">{search || callStatus || projectFilter ? "Try adjusting your filters" : "Add your first lead to get started"}</p>
                      </div>
                    </td></tr>
                  ) : leads.map((lead, idx) => (
                    <tr key={lead._id} className="hover:bg-indigo-50 transition-colors cursor-pointer"
                      onClick={(e) => { const t = e.target as HTMLElement; if (!t.closest("button")) setSelectedLead(lead); }}>
                      <td className="px-3 py-3 text-center text-xs font-medium text-slate-400 border-r border-gray-200 w-10 tabular-nums">{(page-1)*limit+idx+1}</td>
                      <td className="px-4 py-3 border-r border-gray-200">
                        <p className="font-medium text-slate-900">{lead.leadName}</p>
                        {lead.email && <p className="text-xs text-slate-400 truncate max-w-32">{lead.email}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-mono text-xs border-r border-gray-200">{lead.phone}</td>
                      <td className="px-4 py-3 text-slate-500 hidden lg:table-cell border-r border-gray-200">{lead.projectName ?? <span className="text-slate-300">—</span>}</td>
                      <td className="px-4 py-3 hidden xl:table-cell border-r border-gray-200">
                        {lead.agentName ? <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">{lead.agentName}</span> : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3 border-r border-gray-200">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${CALL_STATUS_COLORS[lead.call_status] ?? "bg-slate-100 text-slate-500"}`}>{formatStatus(lead.call_status)}</span>
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell border-r border-gray-200">
                        {lead.aiRecommendInterest ? <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${INTEREST_COLORS[lead.aiRecommendInterest] ?? "bg-slate-100 text-slate-500"}`}>{lead.aiRecommendInterest.charAt(0).toUpperCase()+lead.aiRecommendInterest.slice(1)}</span> : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell border-r border-gray-200">
                        {lead.callbackAt ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
                            <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                            {(() => { const d=new Date(lead.callbackAt!); return `${d.getDate()} ${d.toLocaleString("en-IN",{month:"short"})} at ${d.toLocaleString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true}).toUpperCase()}`; })()}
                          </span>
                        ) : lead.callbackRequired ? <span className="text-xs text-amber-600 font-medium">Requested</span> : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 justify-end">
                          <button onClick={() => handleCall(lead._id)}
                            disabled={callingId===lead._id||["queued","initiated","ringing","in_progress"].includes(lead.call_status)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-green-100 text-green-700 hover:bg-green-200 border border-green-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                            {callingId===lead._id
                              ? <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"/></svg>
                              : <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 6.75z"/></svg>
                            }
                            Call
                          </button>
                          <button onClick={() => setSelectedLead(lead)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                            History
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {total > 0 && (
                  <tfoot>
                    <tr>
                      <td colSpan={9} className="px-4 py-2.5 bg-gray-50 border-t border-gray-200">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-slate-500 tabular-nums">{(page-1)*limit+1}–{Math.min(page*limit,total)} of {total}</span>
                          <div className="flex items-center gap-2">
                            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                              className="px-2 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition">
                              {[10,20,50,100].map(n=><option key={n} value={n}>{n}/page</option>)}
                            </select>
                            <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white disabled:opacity-40 transition-colors">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
                              Prev
                            </button>
                            <span className="text-sm font-medium text-slate-700 tabular-nums px-1">{page}/{totalPages||1}</span>
                            <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white disabled:opacity-40 transition-colors">
                              Next
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Toasts */}
      {saveError && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl shadow-lg">
          {saveError}
        </div>
      )}
      {callError && (
        <div className="fixed bottom-4 right-4 z-50 flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl shadow-lg max-w-sm">
          <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
          <span className="flex-1">{callError}</span>
          <button onClick={() => setCallError(null)} className="shrink-0 text-red-400 hover:text-red-600">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <LeadModal open={modalOpen} onClose={() => setModalOpen(false)} onSave={handleSave} saving={createLead.isPending} />
      {selectedLead && (
        <LeadCallHistoryPanel key={selectedLead._id} lead={selectedLead} onClose={() => setSelectedLead(null)} />
      )}
    </div>
  );
}
