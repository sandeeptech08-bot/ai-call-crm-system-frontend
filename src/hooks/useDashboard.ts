"use client";

import { useQuery } from "@tanstack/react-query";

export interface DashboardStats {
  totalLeads: number;
  totalCalls: number;
  totalProjects: number;
  totalAssistants: number;
  pendingLeads: number;
  completedCalls: number;
  busyCalls: number;
  noAnswerCalls: number;
  failedCalls: number;
}

async function fetchDashboard(): Promise<DashboardStats> {
  const res = await fetch("/api/dashboard");
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message ?? "Failed to load dashboard stats");
  return data;
}

export function useDashboard() {
  return useQuery<DashboardStats>({
    queryKey: ["dashboard"],
    queryFn: fetchDashboard,
    staleTime: 60 * 1000,     // 1 min — stats are not real-time
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
