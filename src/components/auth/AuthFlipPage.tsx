"use client";

import { useState } from "react";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";

/* Fixed height — register (4 stacked fields) sets the height */
const CARD_H = 580;

export function AuthFlipPage({ defaultSide }: { defaultSide: "login" | "register" }) {
  const [flipped, setFlipped] = useState(defaultSide === "register");

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-white relative overflow-hidden">

      {/* Subtle white bg decorations */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-indigo-100/70 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-violet-100/70 blur-3xl" />
        <div className="absolute inset-0 opacity-40"
          style={{ backgroundImage: "radial-gradient(circle, #e0e7ff 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
      </div>

      {/* Logo */}
      <div className="relative z-10 flex items-center gap-3 mb-8 select-none">
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-linear-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/40">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
          </svg>
        </div>
        <span className="font-bold text-xl tracking-tight text-slate-900">CallingAi</span>
      </div>

      {/* Flip card wrapper — fixed height so both sides match */}
      <div className="flip-perspective relative z-10 w-full max-w-md" style={{ height: CARD_H }}>
        <div className={`flip-inner w-full ${flipped ? "flipped" : ""}`} style={{ height: CARD_H }}>

          {/* ── FRONT: Login ── */}
          <div className="flip-face absolute inset-0 w-full h-full">
            <div className="h-full bg-white rounded-3xl shadow-xl shadow-slate-200 ring-1 ring-slate-200 px-8 py-6 overflow-hidden flex flex-col">
              <LoginForm onFlip={() => setFlipped(true)} compact />
            </div>
          </div>

          {/* ── BACK: Register ── */}
          <div className="flip-face flip-back absolute inset-0 w-full h-full">
            <div className="h-full bg-white rounded-3xl shadow-xl shadow-slate-200 ring-1 ring-slate-200 px-8 py-6 overflow-hidden flex flex-col">
              <RegisterForm onFlip={() => setFlipped(false)} compact />
            </div>
          </div>
        </div>
      </div>

      <p className="relative z-10 mt-6 text-xs text-slate-400">
        &copy; {new Date().getFullYear()} CallingAi. All rights reserved.
      </p>
    </div>
  );
}
