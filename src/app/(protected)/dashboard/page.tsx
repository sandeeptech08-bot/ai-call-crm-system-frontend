"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useDashboard } from "@/hooks/useDashboard";
import type { DashboardStats } from "@/hooks/useDashboard";

function StatCard({
  label,
  value,
  icon,
  colorClass,
  bgClass,
  href,
  loading,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  colorClass: string;
  bgClass: string;
  href: string;
  loading: boolean;
}) {
  return (
    <Link
      href={href}
      className="group relative bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col gap-3 hover:shadow-md hover:border-indigo-100 transition-all overflow-hidden"
    >
      <div className="flex items-center justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${bgClass}`}>
          <span className={colorClass}>{icon}</span>
        </div>
        <svg className="w-4 h-4 text-slate-200 group-hover:text-slate-300 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </div>
      <div>
        {loading ? (
          <div className="h-7 w-20 bg-slate-100 rounded-lg animate-pulse mb-1" />
        ) : (
          <p className={`text-2xl font-bold tabular-nums ${colorClass}`}>{value.toLocaleString()}</p>
        )}
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mt-0.5">{label}</p>
      </div>
    </Link>
  );
}

function CallAnalysisChart({ stats, loading }: { stats: DashboardStats | null; loading: boolean }) {
  if (loading || !stats) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-9 bg-slate-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  const total = stats.totalCalls || 1;
  const rows = [
    { label: "Completed",   value: stats.completedCalls, color: "bg-emerald-500", textColor: "text-emerald-700", badge: "bg-emerald-50" },
    { label: "No Answer",   value: stats.noAnswerCalls,  color: "bg-slate-400",   textColor: "text-slate-600",   badge: "bg-slate-100"  },
    { label: "Busy",        value: stats.busyCalls,       color: "bg-amber-400",   textColor: "text-amber-700",   badge: "bg-amber-50"   },
    { label: "Failed",      value: stats.failedCalls,     color: "bg-red-400",     textColor: "text-red-600",     badge: "bg-red-50"     },
    {
      label: "In Progress",
      value: Math.max(0, stats.totalCalls - stats.completedCalls - stats.noAnswerCalls - stats.busyCalls - stats.failedCalls),
      color: "bg-indigo-400", textColor: "text-indigo-700", badge: "bg-indigo-50",
    },
  ];

  return (
    <div className="space-y-2.5">
      {rows.map(({ label, value, color, textColor, badge }) => {
        const pct = Math.round((value / total) * 100);
        return (
          <div key={label} className="flex items-center gap-3">
            <span className={`text-xs font-semibold w-24 shrink-0 ${textColor}`}>{label}</span>
            <div className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full ${color} transition-all duration-700`}
                style={{ width: `${pct > 0 ? Math.max(pct, 2) : 0}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5 shrink-0 w-20 justify-end">
              <span className={`text-xs font-bold tabular-nums ${textColor}`}>{value.toLocaleString()}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${badge} ${textColor}`}>{pct}%</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RingChart({ stats, loading }: { stats: DashboardStats | null; loading: boolean }) {
  if (loading || !stats || stats.totalCalls === 0) {
    return (
      <div className="flex items-center justify-center h-32">
        {loading ? (
          <div className="w-24 h-24 rounded-full border-8 border-slate-100 animate-pulse" />
        ) : (
          <div className="text-center">
            <p className="text-3xl font-bold text-slate-200">0</p>
            <p className="text-xs text-slate-400 mt-1">No calls yet</p>
          </div>
        )}
      </div>
    );
  }

  const total = stats.totalCalls;
  const segments: { value: number; color: string }[] = [
    { value: stats.completedCalls, color: "#10b981" },
    { value: stats.noAnswerCalls,  color: "#94a3b8" },
    { value: stats.busyCalls,      color: "#fbbf24" },
    { value: stats.failedCalls,    color: "#f87171" },
  ];
  const other = Math.max(0, total - segments.reduce((s, x) => s + x.value, 0));
  if (other > 0) segments.push({ value: other, color: "#818cf8" });

  const R = 40;
  const circumference = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={R} fill="none" stroke="#f1f5f9" strokeWidth="16" />
          {segments.map(({ value, color }, i) => {
            const len = (value / total) * circumference;
            const el = (
              <circle
                key={i}
                cx="60" cy="60" r={R}
                fill="none"
                stroke={color}
                strokeWidth="16"
                strokeDasharray={`${len} ${circumference - len}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                transform="rotate(-90 60 60)"
              />
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-slate-800 tabular-nums">{total.toLocaleString()}</span>
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Calls</span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: stats, isLoading: statsLoading } = useDashboard();
  const avatarInitial = user?.name?.[0]?.toUpperCase() ?? "U";

  const topCards = [
    {
      label: "Assistants", value: stats?.totalAssistants ?? 0, href: "/assistants",
      colorClass: "text-violet-600", bgClass: "bg-violet-50",
      icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" /></svg>,
    },
    {
      label: "Projects", value: stats?.totalProjects ?? 0, href: "/projects",
      colorClass: "text-indigo-600", bgClass: "bg-indigo-50",
      icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" /></svg>,
    },
    {
      label: "Total Leads", value: stats?.totalLeads ?? 0, href: "/leads",
      colorClass: "text-blue-600", bgClass: "bg-blue-50",
      icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>,
    },
    {
      label: "Pending Leads", value: stats?.pendingLeads ?? 0, href: "/leads?call_status=pending",
      colorClass: "text-amber-600", bgClass: "bg-amber-50",
      icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    },
  ];

  const callCards = [
    {
      label: "Total Calls", value: stats?.totalCalls ?? 0, href: "/call-history",
      colorClass: "text-indigo-600", bgClass: "bg-indigo-50",
      icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" /></svg>,
    },
    {
      label: "Completed", value: stats?.completedCalls ?? 0, href: "/call-history?status=completed",
      colorClass: "text-emerald-600", bgClass: "bg-emerald-50",
      icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    },
    {
      label: "No Answer", value: stats?.noAnswerCalls ?? 0, href: "/call-history?status=no_answer",
      colorClass: "text-slate-600", bgClass: "bg-slate-100",
      icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 3.75L18 6m0 0l2.25 2.25M18 6l2.25-2.25M18 6l-2.25 2.25m1.5 13.5c-8.284 0-15-6.716-15-15V4.5A2.25 2.25 0 014.5 2.25h1.372c.516 0 .966.351 1.091.852l1.106 4.423c.11.44-.054.902-.417 1.173l-1.293.97a1.062 1.062 0 00-.38 1.21 12.035 12.035 0 007.143 7.143c.441.162.928-.004 1.21-.38l.97-1.293a1.125 1.125 0 011.173-.417l4.423 1.106c.5.125.852.575.852 1.091V19.5a2.25 2.25 0 01-2.25 2.25h-2.25z" /></svg>,
    },
    {
      label: "Busy", value: stats?.busyCalls ?? 0, href: "/call-history?status=busy",
      colorClass: "text-amber-600", bgClass: "bg-amber-50",
      icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>,
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-gray-50 min-h-full">
 


      {/* ── Top 4 cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {topCards.map((c) => (
          <StatCard key={c.label} {...c} loading={statsLoading} />
        ))}
      </div>

      {/* ── Call 4 cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {callCards.map((c) => (
          <StatCard key={c.label} {...c} loading={statsLoading} />
        ))}
      </div>

      {/* ── Analysis section ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        {/* Bar chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Call Status Analysis</h2>
              <p className="text-xs text-slate-400 mt-0.5">Breakdown of all {stats?.totalCalls ?? 0} calls</p>
            </div>
            <Link href="/call-history" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">
              View all →
            </Link>
          </div>
          <CallAnalysisChart stats={stats ?? null} loading={statsLoading} />
        </div>

        {/* Ring chart */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-slate-800 mb-4">Call Overview</h2>
          <RingChart stats={stats ?? null} loading={statsLoading} />
          {!statsLoading && stats && (
            <div className="mt-4 space-y-1.5">
              {[
                { label: "Completed", color: "bg-emerald-500", value: stats.completedCalls },
                { label: "No Answer", color: "bg-slate-400",   value: stats.noAnswerCalls  },
                { label: "Busy",      color: "bg-amber-400",   value: stats.busyCalls      },
                { label: "Failed",    color: "bg-red-400",     value: stats.failedCalls    },
              ].map(({ label, color, value }) => (
                <div key={label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
                    <span className="text-slate-500">{label}</span>
                  </div>
                  <span className="font-semibold text-slate-700 tabular-nums">{value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              label: "New Assistant", desc: "Set up AI voice agent", href: "/assistants/new",
              colorClass: "text-violet-600", bgClass: "bg-violet-50",
              icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" /></svg>,
            },
            {
              label: "New Project", desc: "Link assistant + number", href: "/projects",
              colorClass: "text-indigo-600", bgClass: "bg-indigo-50",
              icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" /></svg>,
            },
            {
              label: "Add Leads", desc: "Import contacts to call", href: "/leads",
              colorClass: "text-blue-600", bgClass: "bg-blue-50",
              icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" /></svg>,
            },
            {
              label: "Call History", desc: "Transcripts & recordings", href: "/call-history",
              colorClass: "text-emerald-600", bgClass: "bg-emerald-50",
              icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>,
            },
          ].map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className="group flex items-start gap-3 rounded-xl border border-slate-100 p-4 bg-slate-50/50 hover:bg-white hover:shadow-sm hover:border-indigo-100 transition-all"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${action.bgClass} ${action.colorClass}`}>
                {action.icon}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-700 group-hover:text-slate-900 transition-colors truncate">{action.label}</p>
                <p className="text-xs text-slate-400 mt-0.5 truncate">{action.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
