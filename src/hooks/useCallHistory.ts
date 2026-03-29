"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

export interface CallRecord {
  _id: string;
  execution_id: string;
  leadId?: {
    _id: string;
    leadName?: string;
    phone?: string;
    email?: string;
    projectName?: string;
  } | null;
  agent_id?: string | null;
  agent_name?: string | null;
  recipient_phone_number?: string | null;
  from_phone_number?: string | null;
  status: string;
  call_duration?: number;
  transcript?: string;
  recording_url?: string | null;
  hangup_by?: string | null;
  hangup_reason?: string | null;
  extracted_data?: Record<string, unknown> | null;
  completed_at?: string;
  createdAt: string;
}

export interface CallHistoryFilters {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface CallHistoryResult {
  records: CallRecord[];
  total: number;
  page: number;
  totalPages: number;
}

async function fetchCallHistory(filters: CallHistoryFilters): Promise<CallHistoryResult> {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));

  const res = await fetch(`/api/call-history?${params.toString()}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message ?? "Failed to load call history");

  const total = data?.total ?? 0;
  const limit = filters.limit ?? 10;

  return {
    records: data?.callHistory ?? data?.calls ?? data?.data ?? [],
    total,
    page: data?.page ?? filters.page ?? 1,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function useCallHistory(filters: CallHistoryFilters = {}) {
  return useQuery<CallHistoryResult>({
    queryKey: ["call-history", filters],
    queryFn: () => fetchCallHistory(filters),
    staleTime: 30 * 1000,          // 30s — calls update frequently
    gcTime: 2 * 60 * 1000,
    retry: 1,
    placeholderData: (prev) => prev, // Keep old data while fetching next page
    refetchOnWindowFocus: false,
  });
}

/** Returns a stable invalidate function to use as the "Refresh" button action */
export function useRefreshCallHistory() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["call-history"] });
}
