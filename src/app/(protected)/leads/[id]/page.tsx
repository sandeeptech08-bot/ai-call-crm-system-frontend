"use client";

import { use, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Lead {
  _id: string;
  leadName: string;
  phone: string;
  email?: string | null;
  notes?: string | null;
  source?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  agentId?: string | null;
  agentName?: string | null;
  fromPhoneNumber?: string | null;
  call_status: string;
  leadCallStatus?: string | null;
  aiRecommendInterest?: string | null;
  callbackRequired?: boolean;
  call_attempt_count?: number;
  createdAt: string;
}

interface ExtractedData {
  [key: string]: unknown;
}

interface CallRecord {
  _id: string;
  execution_id: string;
  status: string;
  call_duration?: number;
  transcript?: string;
  recording_url?: string | null;
  hangup_by?: string | null;
  hangup_reason?: string | null;
  extracted_data?: ExtractedData | null;
  from_phone_number?: string | null;
  recipient_phone_number?: string | null;
  agent_name?: string | null;
  completed_at?: string;
  createdAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-slate-100 text-slate-600",
  queued: "bg-blue-50 text-blue-600",
  initiated: "bg-blue-100 text-blue-700",
  ringing: "bg-yellow-50 text-yellow-600",
  in_progress: "bg-indigo-100 text-indigo-700",
  completed: "bg-green-100 text-green-700",
  call_disconnected: "bg-orange-100 text-orange-700",
  failed: "bg-red-100 text-red-600",
  no_answer: "bg-slate-100 text-slate-500",
  busy: "bg-yellow-100 text-yellow-700",
  cancelled: "bg-slate-100 text-slate-400",
};

const INTEREST_COLORS: Record<string, string> = {
  high: "bg-emerald-100 text-emerald-700 border-emerald-200",
  medium: "bg-amber-100 text-amber-700 border-amber-200",
  low: "bg-red-100 text-red-600 border-red-200",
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

function formatDateShort(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" });
}

// ─── Transcript ───────────────────────────────────────────────────────────────

interface TranscriptLine {
  speaker: "agent" | "user" | "unknown";
  text: string;
}

function parseTranscript(transcript: string): TranscriptLine[] {
  if (!transcript?.trim()) return [];
  return transcript
    .split(/\n/)
    .filter((l) => l.trim())
    .map((line) => {
      if (/^(Agent|Assistant|Bot|AI):\s*/i.test(line))
        return { speaker: "agent" as const, text: line.replace(/^(Agent|Assistant|Bot|AI):\s*/i, "").trim() };
      if (/^(User|Human|Caller|Customer):\s*/i.test(line))
        return { speaker: "user" as const, text: line.replace(/^(User|Human|Caller|Customer):\s*/i, "").trim() };
      return { speaker: "unknown" as const, text: line.trim() };
    });
}

// ─── Call Detail Panel ────────────────────────────────────────────────────────

function CallDetailPanel({ record, onClose }: { record: CallRecord; onClose: () => void }) {
  const lines = parseTranscript(record.transcript ?? "");
  const hasExtracted = record.extracted_data && Object.keys(record.extracted_data).length > 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="flex flex-col h-full bg-white border-l border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[record.status] ?? "bg-slate-100 text-slate-500"}`}>
              {formatStatus(record.status)}
            </span>
            <span className="text-xs text-slate-400 font-medium">{formatDuration(record.call_duration)}</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono truncate">{record.execution_id?.slice(0, 28)}…</p>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors shrink-0 ml-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Meta */}
        <div className="px-5 py-4 border-b border-slate-100">
          <div className="grid grid-cols-2 gap-3">
            <div><p className="text-xs text-slate-400 mb-0.5">From</p><p className="text-sm font-mono text-slate-700">{record.from_phone_number ?? "—"}</p></div>
            <div><p className="text-xs text-slate-400 mb-0.5">To</p><p className="text-sm font-mono text-slate-700">{record.recipient_phone_number ?? "—"}</p></div>
            {record.hangup_by && <div><p className="text-xs text-slate-400 mb-0.5">Hung up by</p><p className="text-sm text-slate-700 capitalize">{record.hangup_by}</p></div>}
            {record.hangup_reason && <div><p className="text-xs text-slate-400 mb-0.5">Reason</p><p className="text-sm text-slate-700">{record.hangup_reason}</p></div>}
            <div className="col-span-2"><p className="text-xs text-slate-400 mb-0.5">Date</p><p className="text-sm text-slate-700">{formatDate(record.createdAt)}</p></div>
          </div>
        </div>

        {/* Recording */}
        {record.recording_url && (
          <div className="px-5 py-4 border-b border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Recording</p>
            <audio controls src={record.recording_url} className="w-full rounded-lg" preload="metadata" />
            <div className="flex items-center gap-4 mt-2">
              <a href={record.recording_url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-medium">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
                Open recording
              </a>
            </div>
          </div>
        )}

        {/* Extracted Data */}
        {hasExtracted && (
          <div className="px-5 py-4 border-b border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">AI Extraction</p>
            <div className="bg-slate-50 rounded-xl overflow-hidden divide-y divide-slate-100">
              {Object.entries(record.extracted_data ?? {}).map(([key, value]) => (
                <div key={key} className="flex items-start gap-3 px-3 py-2.5">
                  <span className="text-xs font-medium text-slate-500 w-28 shrink-0 truncate capitalize">{key.replace(/_/g, " ")}</span>
                  <span className="text-xs text-slate-700 font-medium flex-1">
                    {typeof value === "boolean" ? (value ? "Yes" : "No") : String(value ?? "—")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Transcript */}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Transcript</p>
            {record.transcript && (
              <button onClick={() => navigator.clipboard.writeText(record.transcript ?? "")}
                className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 7.5V6.108c0-1.135.845-2.098 1.976-2.192.373-.03.748-.057 1.123-.08M15.75 18H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08M15.75 18.75v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5A3.375 3.375 0 006.375 7.5H5.25m11.25 0h1.5a2.25 2.25 0 010 4.5h-1.5" />
                </svg>
                Copy
              </button>
            )}
          </div>
          {lines.length > 0 ? (
            <div className="space-y-2">
              {lines.map((line, i) => (
                <div key={i} className={`flex ${line.speaker === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    line.speaker === "agent"
                      ? "bg-linear-to-br from-violet-500 to-indigo-600 text-white rounded-tl-sm"
                      : line.speaker === "user"
                      ? "bg-emerald-50 border border-emerald-200 text-slate-800 rounded-tr-sm"
                      : "bg-slate-100 text-slate-600 italic rounded-lg"
                  }`}>
                    {line.text}
                  </div>
                </div>
              ))}
            </div>
          ) : record.transcript ? (
            <pre className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 whitespace-pre-wrap leading-relaxed font-mono">{record.transcript}</pre>
          ) : (
            <p className="text-xs text-slate-400 italic text-center py-6">No transcript available</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [lead, setLead] = useState<Lead | null>(null);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [loadingLead, setLoadingLead] = useState(true);
  const [loadingCalls, setLoadingCalls] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);

  // Fetch lead info
  useEffect(() => {
    setLoadingLead(true);
    fetch(`/api/leads/${id}`)
      .then((r) => r.json())
      .then((data) => {
        const l = data?.lead ?? data;
        if (l?._id) setLead(l);
        else setError("Lead not found.");
      })
      .catch(() => setError("Failed to load lead."))
      .finally(() => setLoadingLead(false));
  }, [id]);

  // Fetch all calls for this lead
  const fetchCalls = useCallback(() => {
    setLoadingCalls(true);
    fetch(`/api/call-history?lead_id=${id}&limit=100`)
      .then((r) => r.json())
      .then((data) => {
        setCalls(data?.callHistory ?? data?.data ?? []);
      })
      .catch(() => {})
      .finally(() => setLoadingCalls(false));
  }, [id]);

  useEffect(() => {
    fetchCalls();
  }, [fetchCalls]);

  if (loadingLead) {
    return (
      <div className="flex-1 flex flex-col min-h-0 bg-slate-50 animate-pulse">
        <div className="shrink-0 bg-white border-b border-slate-200 h-16" />
        <div className="p-6 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 h-40" />
          <div className="bg-white rounded-2xl border border-slate-200 h-64" />
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="flex-1 flex items-center justify-center bg-linear-to-br from-slate-50 to-red-50 p-8">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9.303 3.376c.866 1.5-.217 3.374-1.948 3.374H4.645c-1.73 0-2.813-1.874-1.948-3.374l7.5-12.984c.866-1.5 3.032-1.5 3.898 0l7.5 12.984z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Lead not found</h2>
            <p className="text-sm text-slate-500 mt-1">{error}</p>
          </div>
          <button onClick={() => router.push("/leads")}
            className="px-5 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
            Back to Leads
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50">
      {/* Top Bar */}
      <header className="shrink-0 bg-white border-b border-slate-200 shadow-sm z-10">
        <div className="flex items-center gap-4 px-6 py-4">
          <button onClick={() => router.push("/leads")} title="Back to Leads"
            className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all border border-slate-200">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="shrink-0 w-9 h-9 rounded-xl bg-linear-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-200">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-slate-900 truncate">{lead.leadName}</h1>
              <p className="text-xs text-slate-400 font-mono">{lead.phone}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[lead.call_status] ?? "bg-slate-100 text-slate-500"}`}>
              {formatStatus(lead.call_status)}
            </span>
            {lead.aiRecommendInterest && (
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${INTEREST_COLORS[lead.aiRecommendInterest] ?? "bg-slate-100 text-slate-500 border-slate-200"}`}>
                {lead.aiRecommendInterest.charAt(0).toUpperCase() + lead.aiRecommendInterest.slice(1)} Interest
              </span>
            )}
            {lead.callbackRequired && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
                Callback
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 min-h-0">
        {/* Left: Lead Info + Calls */}
        <div className={`flex flex-col flex-1 min-w-0 overflow-y-auto transition-all ${selectedCall ? "hidden lg:flex" : ""}`}>
          <div className="p-6 space-y-5">

            {/* Lead Info Card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 border-l-4 border-l-emerald-500 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Lead Details</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Contact info, project assignment, and outcome</p>
                </div>
                <div className="text-xs text-slate-400">
                  Added {formatDate(lead.createdAt)}
                </div>
              </div>
              <div className="px-6 py-5">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Full Name</p>
                    <p className="text-sm font-semibold text-slate-800">{lead.leadName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Phone</p>
                    <p className="text-sm font-mono text-slate-800">{lead.phone}</p>
                  </div>
                  {lead.email && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Email</p>
                      <p className="text-sm text-slate-800 truncate">{lead.email}</p>
                    </div>
                  )}
                  {lead.projectName && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Project</p>
                      <p className="text-sm font-semibold text-slate-800">{lead.projectName}</p>
                    </div>
                  )}
                  {lead.agentName && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Agent</p>
                      <p className="text-sm text-slate-800">{lead.agentName}</p>
                    </div>
                  )}
                  {lead.fromPhoneNumber && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1">From Number</p>
                      <p className="text-sm font-mono text-slate-800">{lead.fromPhoneNumber}</p>
                    </div>
                  )}
                  {lead.source && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Source</p>
                      <p className="text-sm text-slate-800 capitalize">{lead.source}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Call Attempts</p>
                    <p className="text-sm font-semibold text-slate-800">{lead.call_attempt_count ?? 0}</p>
                  </div>
                  {lead.leadCallStatus && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Outcome</p>
                      <p className="text-sm text-slate-800">{formatStatus(lead.leadCallStatus)}</p>
                    </div>
                  )}
                </div>
                {lead.notes && (
                  <div className="mt-5 pt-5 border-t border-slate-100">
                    <p className="text-xs text-slate-400 mb-1.5">Notes</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{lead.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Call History */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 border-l-4 border-l-indigo-500 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Call History</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {loadingCalls ? "Loading…" : `${calls.length} call${calls.length !== 1 ? "s" : ""} total`}
                  </p>
                </div>
                <button onClick={fetchCalls} className="text-xs text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors" title="Refresh">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </svg>
                </button>
              </div>

              {loadingCalls ? (
                <div className="px-6 py-8 space-y-3 animate-pulse">
                  {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-slate-100 rounded-xl" />)}
                </div>
              ) : calls.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 6.75z" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-slate-600">No calls yet</p>
                  <p className="text-xs text-slate-400 mt-1">Calls will appear here once made</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Duration</th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide hidden md:table-cell">Agent</th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide hidden sm:table-cell">Date</th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide hidden lg:table-cell">Hangup</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {calls.map((call) => (
                        <tr
                          key={call._id}
                          className={`group hover:bg-indigo-50 transition-colors cursor-pointer ${selectedCall?._id === call._id ? "bg-indigo-50" : ""}`}
                          onClick={() => setSelectedCall(selectedCall?._id === call._id ? null : call)}
                        >
                          <td className="px-5 py-3.5">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[call.status] ?? "bg-slate-100 text-slate-500"}`}>
                              {formatStatus(call.status)}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-sm text-slate-700 font-medium">{formatDuration(call.call_duration)}</td>
                          <td className="px-5 py-3.5 text-xs text-slate-500 hidden md:table-cell truncate max-w-36">
                            {call.agent_name ?? "—"}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500 hidden sm:table-cell whitespace-nowrap">
                            {formatDateShort(call.createdAt)}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500 hidden lg:table-cell capitalize">
                            {call.hangup_reason ?? call.hangup_by ?? "—"}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              {call.recording_url && (
                                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
                                  </svg>
                                  Rec
                                </span>
                              )}
                              {call.transcript && (
                                <span className="inline-flex items-center gap-1 text-xs text-indigo-500 font-medium">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                                  </svg>
                                  Transcript
                                </span>
                              )}
                              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                              </svg>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Call Detail Panel */}
        {selectedCall && (
          <div className="w-full lg:w-[420px] shrink-0 flex flex-col min-h-0 overflow-hidden">
            <CallDetailPanel record={selectedCall} onClose={() => setSelectedCall(null)} />
          </div>
        )}
      </div>
    </div>
  );
}
