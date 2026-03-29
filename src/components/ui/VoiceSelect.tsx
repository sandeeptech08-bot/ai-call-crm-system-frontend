"use client";

import { useState, useRef, useEffect, useCallback } from "react";
  import { createPortal } from "react-dom";
import { BolnaVoice } from "@/hooks/useVoices";

interface Props {
  voices: BolnaVoice[];
  value: string;
  onChange: (voiceId: string) => void;
}

interface DropdownPos {
  top: number;
  left: number;
  width: number;
  openUp: boolean;
}

export function VoiceSelect({ voices, value, onChange }: Props) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<DropdownPos>({ top: 0, left: 0, width: 300, openUp: false });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selected = voices.find((v) => v.voice_id === value) ?? null;

  const filtered = voices.filter((v) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      v.name.toLowerCase().includes(q) ||
      v.provider.toLowerCase().includes(q) ||
      (v.model ?? "").toLowerCase().includes(q) ||
      (v.accent ?? "").toLowerCase().includes(q)
    );
  });

  const calcPos = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const dropdownHeight = Math.min(filtered.length * 48 + 100, 320);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < dropdownHeight && rect.top > dropdownHeight;
    setPos({
      top: openUp ? rect.top + window.scrollY - dropdownHeight - 4 : rect.bottom + window.scrollY + 4,
      left: rect.left + window.scrollX,
      width: rect.width,
      openUp,
    });
  }, [filtered.length]);

  useEffect(() => {
    if (!open) return;
    calcPos();

    function onScroll() { calcPos(); }
    function onResize() { calcPos(); }
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, calcPos]);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current && !triggerRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function handleOpen() {
    if (!open) {
      setSearch("");
      setOpen(true);
    } else {
      setOpen(false);
    }
  }

  function handleSelect(voiceId: string) {
    onChange(voiceId);
    setOpen(false);
    setSearch("");
  }

  const dropdown = open && typeof document !== "undefined" ? createPortal(
    <div
      ref={dropdownRef}
      style={{
        position: "absolute",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        zIndex: 99999,
      }}
      className="rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
    >
      {/* Search input */}
      <div className="p-2 border-b border-slate-100">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 focus-within:border-violet-400 transition-colors">
          <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            autoFocus
            type="text"
            placeholder="Search voices…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-sm text-slate-700 placeholder:text-slate-400 outline-none"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} className="text-slate-400 hover:text-slate-600 transition-colors">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Voice list */}
      <ul className="max-h-56 overflow-y-auto">
        {filtered.length === 0 ? (
          <li className="px-4 py-4 text-sm text-slate-400 text-center">
            No voices match &ldquo;{search}&rdquo;
          </li>
        ) : (
          filtered.map((v, i) => (
            <li key={v.id || `${v.voice_id}-${i}`}>
              <button
                type="button"
                onClick={() => handleSelect(v.voice_id)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                  v.voice_id === value ? "bg-violet-50 text-violet-700" : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{v.name}</div>
                  {(v.provider || v.model) && (
                    <div className="text-xs text-slate-400 mt-0.5">
                      {[v.provider, v.model, v.accent].filter(Boolean).join(" · ")}
                    </div>
                  )}
                </div>
                {v.voice_id === value && (
                  <svg className="w-4 h-4 shrink-0 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            </li>
          ))
        )}
      </ul>

      {/* Footer count */}
      {voices.length > 0 && (
        <div className="px-4 py-2 border-t border-slate-100 text-xs text-slate-400">
          {filtered.length === voices.length
            ? `${voices.length} voice${voices.length !== 1 ? "s" : ""}`
            : `${filtered.length} of ${voices.length} voices`}
        </div>
      )}
    </div>,
    document.body
  ) : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-left hover:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-colors"
      >
        {selected ? (
          <div className="flex flex-col min-w-0">
            <span className="font-medium text-slate-800 truncate">{selected.name}</span>
            <span className="text-xs text-slate-400 mt-0.5">
              {[selected.provider, selected.model, selected.accent].filter(Boolean).join(" · ")}
            </span>
          </div>
        ) : (
          <span className="text-slate-400">Select a voice…</span>
        )}
        <svg
          className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {dropdown}
    </>
  );
}
