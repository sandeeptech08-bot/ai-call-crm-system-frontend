"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

/* ─── Tour steps ─────────────────────────────────────────────────────── */

interface TourStep {
  route: string | null;
  title: string;
  description: string;
  hint: string;
  color: string;      // Tailwind text-* colour for the icon ring
  ringColor: string;  // Tailwind bg-* for the icon ring background
  icon: React.ReactNode;
}

const STEPS: TourStep[] = [
  {
    route: null,
    title: "Welcome to CallingAi! 🎉",
    description:
      "Your Bolna token is connected. This quick tour walks you through the app step by step so you can make your first AI voice call.",
    hint: "We'll visit each section of the app together.",
    color: "text-indigo-600",
    ringColor: "bg-indigo-50",
    icon: (
      <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
      </svg>
    ),
  },
  {
    route: "/assistants",
    title: "Assistants — your AI voice agents",
    description:
      "An assistant is the AI brain of your calls. It handles conversations with your leads: asking questions, collecting info, and taking decisions — all automatically.",
    hint: "Press New Assistant, fill in name and system prompt, pick a voice, then Save.",
    color: "text-violet-600",
    ringColor: "bg-violet-50",
    icon: (
      <svg className="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" />
      </svg>
    ),
  },
  {
    route: "/projects",
    title: "Projects — link agents to phone numbers",
    description:
      "A project bundles an assistant with a Bolna phone number. Think of it as a calling campaign — one project dials all its leads using one assistant on one number.",
    hint: "Press Create Project, pick an assistant and a phone number, then Save.",
    color: "text-blue-600",
    ringColor: "bg-blue-50",
    icon: (
      <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
      </svg>
    ),
  },
  {
    route: "/leads",
    title: "Leads — contacts to call",
    description:
      "Add the people you want the assistant to call. Each lead is assigned to a project. When you trigger a call, the assistant dials the lead's number automatically.",
    hint: "Press Add Lead, enter name, phone number and project, hit Save. Then press Call to dial your first lead.",
    color: "text-emerald-600",
    ringColor: "bg-emerald-50",
    icon: (
      <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
      </svg>
    ),
  },
  {
    route: "/call-history",
    title: "Call History — full audit trail",
    description:
      "Every call is logged here. You can see the duration, outcome, AI-generated summary, listen to the recording, and read the full transcript of what was said.",
    hint: "After making a call, come here to see it appear live. Click any row to expand details.",
    color: "text-amber-600",
    ringColor: "bg-amber-50",
    icon: (
      <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
      </svg>
    ),
  },
  {
    route: "/dashboard",
    title: "Dashboard — live overview",
    description:
      "The dashboard gives you a real-time summary of your activity: total leads, calls made, completion rate, and more. It updates automatically as your campaigns run.",
    hint: "Bookmark this page — it's your command centre.",
    color: "text-rose-600",
    ringColor: "bg-rose-50",
    icon: (
      <svg className="w-5 h-5 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
  },
  {
    route: "/assistants",
    title: "You're ready to go!",
    description:
      "That's the full tour. Your next step: create your first Assistant, then a Project, add a Lead, and hit Call. Your AI will handle the rest.",
    hint: "Tip: start from Assistants in the sidebar whenever you need to build something new.",
    color: "text-green-600",
    ringColor: "bg-green-50",
    icon: (
      <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
];

/* ─── Per-user localStorage key helpers ─────────────────────────────── */

function storageKey(base: string, userId: string) {
  return `${base}:${userId}`;
}

/* ─── Component ──────────────────────────────────────────────────────── */

interface OnboardingTourProps {
  userId: string;
  onDone: () => void;
}

export function OnboardingTour({ userId, onDone }: OnboardingTourProps) {
  const router = useRouter();
  const total = STEPS.length;

  const stepKey = storageKey("bolna_tour_step", userId);

  // Resume from wherever this user left off
  const [step, setStep] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(stepKey);
      const parsed = saved !== null ? parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 && parsed < total ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const [visible, setVisible] = useState(true);

  const current = STEPS[step];
  const isLast = step === total - 1;

  // Persist step so tour survives page navigations
  useEffect(() => {
    try {
      localStorage.setItem(stepKey, String(step));
    } catch {
      // ignore
    }
  }, [step, stepKey]);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(storageKey("bolna_onboarded", userId), "true");
      localStorage.removeItem(storageKey("bolna_onboarding_pending", userId));
      localStorage.removeItem(stepKey);
    } catch {
      // ignore
    }
    onDone();
  }, [onDone, userId, stepKey]);

  function handleNext() {
    if (isLast) {
      finish();
      return;
    }
    const nextStep = step + 1;
    setStep(nextStep);

    // Navigate to the route for the NEXT step
    const nextRoute = STEPS[nextStep].route;
    if (nextRoute) {
      setVisible(false);
      setTimeout(() => {
        router.push(nextRoute);
        setVisible(true);
      }, 120);
    }
  }

  function handleBack() {
    if (step === 0) return;
    const prevStep = step - 1;
    setStep(prevStep);
    const prevRoute = STEPS[prevStep].route;
    if (prevRoute) {
      setVisible(false);
      setTimeout(() => {
        router.push(prevRoute);
        setVisible(true);
      }, 120);
    }
  }

  return (
    <div
      className={[
        "fixed bottom-6 right-6 z-40 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200",
        "transition-all duration-200",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2",
      ].join(" ")}
    >
      {/* Top progress bar */}
      <div className="h-1 bg-slate-100 rounded-t-2xl overflow-hidden">
        <div
          className="h-full bg-indigo-500 transition-all duration-300"
          style={{ width: `${((step + 1) / total) * 100}%` }}
        />
      </div>

      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className={["w-9 h-9 rounded-xl flex items-center justify-center shrink-0", current.ringColor].join(" ")}>
            {current.icon}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
              Step {step + 1} of {total}
            </p>
            <h3 className="text-sm font-bold text-slate-800 leading-snug mt-0.5 truncate">
              {current.title}
            </h3>
          </div>
          <button
            onClick={finish}
            className="text-slate-300 hover:text-slate-500 transition-colors shrink-0 mt-0.5"
            aria-label="Close tour"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-600 leading-relaxed mb-2">
          {current.description}
        </p>

        {/* Hint pill */}
        {current.hint && (
          <div className="flex items-start gap-1.5 mb-4 bg-slate-50 rounded-lg px-3 py-2">
            <svg className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
            </svg>
            <p className="text-[11px] text-slate-500 leading-relaxed">{current.hint}</p>
          </div>
        )}

        {/* Footer: dots + buttons */}
        <div className="flex items-center justify-between gap-2">
          {/* Progress dots */}
          <div className="flex items-center gap-1">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={[
                  "rounded-full transition-all duration-200",
                  i === step
                    ? "w-4 h-1.5 bg-indigo-500"
                    : i < step
                      ? "w-1.5 h-1.5 bg-indigo-300"
                      : "w-1.5 h-1.5 bg-slate-200",
                ].join(" ")}
              />
            ))}
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {step > 0 && (
              <button
                onClick={handleBack}
                className="text-xs text-slate-400 hover:text-slate-600 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-slate-50"
              >
                Back
              </button>
            )}
            {step === 0 && (
              <button
                onClick={finish}
                className="text-xs text-slate-400 hover:text-slate-500 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-slate-50"
              >
                Skip
              </button>
            )}
            <button
              onClick={handleNext}
              className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-lg transition-colors"
            >
              {isLast ? "Finish ✓" : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
