"use client";

import { useEffect, useState, useRef } from "react";
import { useCallHistory, useRefreshCallHistory } from "@/hooks/useCallHistory";
import type { CallRecord } from "@/hooks/useCallHistory";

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
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// ─── Transcript Parser ────────────────────────────────────────────────────────

interface TranscriptLine {
  speaker: "agent" | "user" | "unknown";
  text: string;
}

function parseTranscript(transcript: string): TranscriptLine[] {
  if (!transcript?.trim()) return [];
  // Split on newlines followed by a speaker prefix so multi-line speech stays together
  const chunks = transcript.split(/\n(?=(?:agent|assistant|bot|ai|user|human|caller|customer):\s)/i).filter((l) => l.trim());
  const result: TranscriptLine[] = [];
  for (const chunk of chunks) {
    const agentMatch = chunk.match(/^(Agent|Assistant|Bot|AI):\s*/i);
    const userMatch = chunk.match(/^(User|Human|Caller|Customer):\s*/i);
    if (agentMatch) {
      result.push({ speaker: "agent", text: chunk.replace(agentMatch[0], "").trim() });
    } else if (userMatch) {
      result.push({ speaker: "user", text: chunk.replace(userMatch[0], "").trim() });
    } else {
      result.push({ speaker: "unknown", text: chunk.trim() });
    }
  }
  return result;
}

// ─── Custom Audio Player ──────────────────────────────────────────────────────

function AudioPlayer({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [loadError, setLoadError] = useState(false);

  // state resets automatically via key prop on component usage
  // (no synchronous setState in effect needed)

  function formatTime(s: number) {
    if (!s || isNaN(s)) return "0:00";
    return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
  }

  function handlePlayPause() {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    if (!audioRef.current) return;
    const t = Number(e.target.value);
    audioRef.current.currentTime = t;
    setCurrentTime(t);
  }

  const progressPct = duration ? (currentTime / duration) * 100 : 0;

  if (loadError) {
    return (
      <div className="bg-gray-50 rounded-2xl p-3 border border-gray-200 text-center text-xs text-gray-400">
        Recording not available
      </div>
    );
  }

  return (
    <div className="bg-gray-50 rounded-2xl p-2.5 border border-gray-200">
      <div className="flex items-center gap-2.5">
        {/* Play / Pause */}
        <button
          onClick={handlePlayPause}
          className="w-10 h-10 shrink-0 bg-indigo-500 hover:bg-indigo-600 rounded-full flex items-center justify-center transition-all shadow-md"
        >
          {isPlaying ? (
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg className="w-4 h-4 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        {/* Progress + time */}
        <div className="flex-1 space-y-1.5">
          <input
            type="range"
            min="0"
            max={duration || 0}
            step="0.1"
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #6366f1 0%, #6366f1 ${progressPct}%, #d1d5db ${progressPct}%, #d1d5db 100%)`,
            }}
          />
          <div className="flex justify-between items-center">
            <span className="bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
              {formatTime(currentTime)}
            </span>
            <span className="bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Mute + Download */}
        <div className="flex gap-1">
          <button
            onClick={() => {
              if (!audioRef.current) return;
              audioRef.current.muted = !isMuted;
              setIsMuted(!isMuted);
            }}
            className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-200 rounded-lg transition-all border border-gray-300"
          >
            {isMuted ? (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M12 6v12m0-12L8 8H5a1 1 0 00-1 1v6a1 1 0 001 1h3l4 2V6z" />
              </svg>
            )}
          </button>
          <a
            href={src}
            download="recording.mp3"
            className="w-8 h-8 flex items-center justify-center text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-indigo-200"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
          </a>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onEnded={() => setIsPlaying(false)}
        onError={() => setLoadError(true)}
        preload="metadata"
        className="hidden"
      />
    </div>
  );
}

// ─── Transcript Sidebar ───────────────────────────────────────────────────────

function TranscriptPanel({
  record,
  onClose,
}: {
  record: CallRecord;
  onClose: () => void;
}) {
  const transcriptLines = parseTranscript(record.transcript ?? "");

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="flex flex-col h-full bg-white shadow-xl overflow-hidden">
      {/* Indigo header */}
      <div className="bg-indigo-600 px-4 py-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h3 className="text-white text-sm font-bold">Call Transcript</h3>
              <p className="text-white/80 text-[10px] truncate">
                {record.leadId?.leadName ?? record.recipient_phone_number ?? "Unknown Lead"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-white hover:bg-white/20 rounded-lg transition-colors shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Meta row */}
      <div className="px-4 py-2.5 border-b border-slate-100 shrink-0 bg-white">
        <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
          <span>
            <span className="font-medium text-slate-700">Status:</span>{" "}
            <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[record.status] ?? "bg-slate-100 text-slate-500"}`}>
              {formatStatus(record.status)}
            </span>
          </span>
          <span><span className="font-medium text-slate-700">Duration:</span> {formatDuration(record.call_duration)}</span>
        </div>
      </div>

      {/* Custom audio player — proxied through Next.js to avoid Twilio Basic Auth dialog */}
      {record.recording_url && (
        <div className="px-4 py-3 border-b border-slate-100 shrink-0 bg-white">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Recording</p>
          <AudioPlayer key={record._id} src={`/api/call-history/${record._id}/recording`} />
        </div>
      )}

      {/* WhatsApp-style transcript */}
      <div className="flex-1 overflow-y-auto bg-[#f0f2f5] p-4">
        {transcriptLines.length > 0 ? (
          <div className="space-y-3">
            {transcriptLines.map((line, i) => {
              if (line.speaker === "agent") {
                return (
                  <div key={i} className="flex flex-col items-start">
                    <div className="relative max-w-[78%] px-2.5 py-1.5 text-[11px] leading-relaxed shadow-sm bg-white text-gray-800 rounded-lg rounded-tl-none">
                      <p className="whitespace-pre-wrap wrap-break-word">{line.text}</p>
                    </div>
                    <span className="text-[9px] text-gray-500 mt-0.5 px-1">assistant</span>
                  </div>
                );
              }
              if (line.speaker === "user") {
                return (
                  <div key={i} className="flex flex-col items-end">
                    <div className="relative max-w-[78%] px-2.5 py-1.5 text-[11px] leading-relaxed shadow-sm bg-[#dcf8c6] text-gray-800 rounded-lg rounded-tr-none">
                      <p className="whitespace-pre-wrap wrap-break-word">{line.text}</p>
                    </div>
                    <span className="text-[9px] text-gray-500 mt-0.5 px-1">user</span>
                  </div>
                );
              }
              return (
                <div key={i} className="w-full">
                  <p className="text-[10px] text-gray-400 italic text-center">{line.text}</p>
                </div>
              );
            })}
          </div>
        ) : record.transcript ? (
          <pre className="whitespace-pre-wrap text-xs text-slate-600 font-sans leading-relaxed bg-white rounded-xl p-3 shadow-sm">
            {record.transcript}
          </pre>
        ) : (
          <div className="flex flex-col items-center py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center mb-3">
              <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
              </svg>
            </div>
            <p className="text-xs text-slate-400 font-medium">No transcript available</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-white px-4 py-2 border-t border-gray-200 shrink-0 flex justify-between items-center">
        {record.transcript && (
          <button
            onClick={() => navigator.clipboard.writeText(record.transcript ?? "")}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Copy transcript
          </button>
        )}
        <button onClick={onClose} className="ml-auto px-4 py-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all text-xs font-semibold">
          Close
        </button>
      </div>
    </div>
  );
}

// ─── Extracted Data Sidebar ───────────────────────────────────────────────────

function DataPanel({
  record,
  onClose,
}: {
  record: CallRecord;
  onClose: () => void;
}) {
  const entries = Object.entries(record.extracted_data ?? {});

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="flex flex-col h-full bg-white shadow-xl overflow-hidden">
      {/* Indigo header */}
      <div className="bg-indigo-600 px-4 py-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h3 className="text-white text-sm font-bold">Extracted Data</h3>
              <p className="text-white/80 text-[10px] truncate">
                {record.leadId?.leadName ?? record.recipient_phone_number ?? "Unknown Lead"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-white hover:bg-white/20 rounded-lg transition-colors shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Data table */}
      <div className="flex-1 overflow-y-auto p-4 bg-linear-to-b from-gray-50 to-white">
        {entries.length > 0 ? (
          <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
            <table className="w-full">
              <tbody className="divide-y divide-gray-200">
                {entries.map(([key, value], index) => (
                  <tr key={key} className={`${index % 2 === 0 ? "bg-white" : "bg-gray-50"} hover:bg-indigo-50 transition-colors`}>
                    <td className="px-2 py-2 text-center border-r border-gray-200 w-8">
                      <span className="inline-flex items-center justify-center w-6 h-6 bg-indigo-100 text-indigo-700 rounded-full text-[10px] font-bold">
                        {index + 1}
                      </span>
                    </td>
                    <td className="px-3 py-2 border-r border-gray-200">
                      <span className="text-xs font-semibold text-gray-700 capitalize">
                        {key.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-xs text-gray-900 font-medium wrap-break-word">
                        {typeof value === "object" && value !== null
                          ? JSON.stringify(value, null, 2)
                          : String(value ?? "—")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center mb-3">
              <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
              </svg>
            </div>
            <p className="text-xs text-slate-400 font-medium">No extracted data</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-white px-4 py-2 border-t border-gray-200 shrink-0 flex justify-end">
        <button onClick={onClose} className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all text-xs font-semibold">
          Close
        </button>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CallHistoryPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  // Two separate sidebar states
  const [transcriptRecord, setTranscriptRecord] = useState<CallRecord | null>(null);
  const [dataRecord, setDataRecord] = useState<CallRecord | null>(null);

  // ── TanStack Query ──
  const { data, isLoading, error } = useCallHistory({
    page,
    limit,
    search,
    status: statusFilter,
  });
  const refreshCallHistory = useRefreshCallHistory();

  const records = data?.records ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // Debounce search input → backend query
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-gray-50">
      {/* Toolbar */}
      <div className="px-6 pt-4 pb-3 shrink-0">
        {/* Top row */}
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
              placeholder="Search phone numbers…"
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-sm bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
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
              statusFilter ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
            </svg>
            <span className="hidden sm:inline">Filters</span>
            {statusFilter && (
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold">1</span>
            )}
          </button>

          {/* Refresh */}
          <button
            onClick={refreshCallHistory}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors shrink-0"
            title="Refresh"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          </button>
        </div>

        {/* Desktop inline filter panel */}
        {filterOpen && (
          <div className="hidden md:block mt-3 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Status</span>
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition">
                  <option value="">All</option>
                  {["queued","initiated","ringing","in_progress","completed","call_disconnected","failed","no_answer","busy","cancelled"].map((s) => (
                    <option key={s} value={s}>{formatStatus(s)}</option>
                  ))}
                </select>
              </div>
              {statusFilter && (
                <button onClick={() => { setStatusFilter(""); setPage(1); }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors">
                  Clear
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
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition">
                  <option value="">All statuses</option>
                  {["queued","initiated","ringing","in_progress","completed","call_disconnected","failed","no_answer","busy","cancelled"].map((s) => (
                    <option key={s} value={s}>{formatStatus(s)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => { setStatusFilter(""); setPage(1); setFilterOpen(false); }}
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

        {/* Table */}
        <div className="flex-1 overflow-auto px-6 pb-6">
          {isLoading ? (
            <div className="space-y-3 mt-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-red-500 text-sm font-medium">{(error as Error).message}</p>
              <button onClick={refreshCallHistory} className="mt-3 text-sm text-indigo-600 hover:underline">Retry</button>
            </div>
          ) : (
            <>
              {/* ── Mobile cards (md:hidden) ── */}
              <div className="md:hidden">
                {records.length === 0 ? (
                  <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"/></svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 mb-1">No calls yet</h3>
                    <p className="text-sm text-slate-500">{search || statusFilter ? "Try adjusting your filters" : "Calls appear here after they are made"}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {records.map((record, idx) => {
                      const hasTranscript = !!(record.transcript || record.recording_url);
                      const hasExtracted = !!(record.extracted_data && Object.keys(record.extracted_data).length > 0);
                      return (
                        <div key={record._id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                          <div className="flex items-start gap-3 mb-3">
                            <div className="w-9 h-9 rounded-full bg-linear-to-br from-slate-600 to-slate-800 flex items-center justify-center shrink-0">
                              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"/></svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">{record.leadId?.leadName ?? "Unknown"}</p>
                              <p className="text-xs font-mono text-slate-400">{record.recipient_phone_number ?? "—"}</p>
                            </div>
                            <span className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[record.status] ?? "bg-slate-100 text-slate-500"}`}>
                              {formatStatus(record.status)}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-3">
                            {record.agent_name && <div><span className="text-gray-400">Agent: </span><span className="text-gray-700 font-medium">{record.agent_name}</span></div>}
                            {record.call_duration && <div><span className="text-gray-400">Duration: </span><span className="text-gray-700 font-medium">{formatDuration(record.call_duration)}</span></div>}
                            {record.leadId?.projectName && <div className="col-span-2"><span className="text-gray-400">Project: </span><span className="text-gray-700 font-medium">{record.leadId.projectName}</span></div>}
                            <div className="col-span-2"><span className="text-gray-400">Date: </span><span className="text-gray-700">{formatDate(record.createdAt)}</span></div>
                          </div>
                          <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                            {hasTranscript ? (
                              <button onClick={() => { setTranscriptRecord(record); setDataRecord(null); }}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"/></svg>
                                Transcript
                              </button>
                            ) : (
                              <span className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-50 text-slate-300 border border-slate-100 cursor-not-allowed">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"/></svg>
                                Transcript
                              </span>
                            )}
                            {hasExtracted ? (
                              <button onClick={() => { setDataRecord(record); setTranscriptRecord(null); }}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-100 text-indigo-700 border border-indigo-200 hover:bg-indigo-200 transition-colors">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"/></svg>
                                Data
                              </button>
                            ) : (
                              <span className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-50 text-slate-300 border border-slate-100 cursor-not-allowed">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"/></svg>
                                Data
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {/* Mobile pagination */}
                {total > 0 && (
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 tabular-nums">{(page-1)*limit+1}–{Math.min(page*limit,total)} of {total}</span>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1}
                        className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 disabled:opacity-40 transition-colors">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
                      </button>
                      <span className="text-sm font-semibold text-slate-700 tabular-nums min-w-10 text-center">{page}/{totalPages||1}</span>
                      <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages}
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
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200">Lead</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden lg:table-cell">Phone</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden xl:table-cell">Agent</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden lg:table-cell">Duration</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden xl:table-cell">Date</th>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {records.length === 0 ? (
                      <tr><td colSpan={8} className="px-4 py-16 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center">
                            <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"/></svg>
                          </div>
                          <h3 className="text-lg font-semibold text-slate-800">No calls yet</h3>
                          <p className="text-sm text-slate-500">{search || statusFilter ? "Try adjusting your filters" : "Calls appear here after they are made"}</p>
                        </div>
                      </td></tr>
                    ) : records.map((record, idx) => {
                      const hasTranscript = !!(record.transcript || record.recording_url);
                      const hasExtracted = !!(record.extracted_data && Object.keys(record.extracted_data).length > 0);
                      return (
                        <tr key={record._id} className="hover:bg-indigo-50 transition-colors">
                          <td className="px-3 py-3 text-center text-xs font-medium text-slate-400 border-r border-gray-200 w-10 tabular-nums">{(page-1)*limit+idx+1}</td>
                          <td className="px-4 py-3 border-r border-gray-200">
                            <p className="font-medium text-slate-900">{record.leadId?.leadName ?? <span className="text-slate-400 font-normal">Unknown</span>}</p>
                            {record.leadId?.projectName && <p className="text-xs text-slate-400 truncate max-w-32">{record.leadId.projectName}</p>}
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-mono text-xs hidden lg:table-cell border-r border-gray-200">{record.recipient_phone_number ?? <span className="text-slate-300">—</span>}</td>
                          <td className="px-4 py-3 text-slate-500 text-xs hidden xl:table-cell border-r border-gray-200">{record.agent_name ?? <span className="text-slate-300">—</span>}</td>
                          <td className="px-4 py-3 border-r border-gray-200">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[record.status] ?? "bg-slate-100 text-slate-500"}`}>{formatStatus(record.status)}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-sm hidden lg:table-cell border-r border-gray-200">{formatDuration(record.call_duration)}</td>
                          <td className="px-4 py-3 text-slate-400 text-xs hidden xl:table-cell whitespace-nowrap border-r border-gray-200">{formatDate(record.createdAt)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5 justify-center">
                              {hasTranscript ? (
                                <button onClick={() => { setTranscriptRecord(record); setDataRecord(null); }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 transition-colors">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"/></svg>
                                  Transcript
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-50 text-slate-300 border border-slate-100 cursor-not-allowed">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"/></svg>
                                  Transcript
                                </span>
                              )}
                              {hasExtracted ? (
                                <button onClick={() => { setDataRecord(record); setTranscriptRecord(null); }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-100 text-indigo-700 hover:bg-indigo-200 border border-indigo-200 transition-colors">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"/></svg>
                                  Data
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-50 text-slate-300 border border-slate-100 cursor-not-allowed">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"/></svg>
                                  Data
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {total > 0 && (
                    <tfoot>
                      <tr>
                        <td colSpan={8} className="px-4 py-2.5 bg-gray-50 border-t border-gray-200">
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

      {/* ── Transcript Sidebar ── */}
      {transcriptRecord && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setTranscriptRecord(null)} />
          <div className="fixed inset-y-0 right-0 w-full sm:w-105 z-50 overflow-hidden">
            <TranscriptPanel record={transcriptRecord} onClose={() => setTranscriptRecord(null)} />
          </div>
        </>
      )}

      {/* ── Data Sidebar ── */}
      {dataRecord && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setDataRecord(null)} />
          <div className="fixed inset-y-0 right-0 w-full sm:w-95 z-50 overflow-hidden">
            <DataPanel record={dataRecord} onClose={() => setDataRecord(null)} />
          </div>
        </>
      )}
    </div>
  );
}
