"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { keepPreviousData } from "@tanstack/react-query";

export interface Lead {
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
  callbackAt?: string | null;
  call_attempt_count?: number;
  createdAt: string;
}

export interface LeadFilters {
  page: number;
  limit: number;
  search?: string;
  call_status?: string;
  project_id?: string;
}

export interface LeadsResponse {
  leads: Lead[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateLeadPayload {
  leadName: string;
  phone: string;
  email?: string;
  notes?: string;
  source?: string;
  projectId: string;
  projectName?: string;
  agentId?: string;
  agentName?: string;
  fromPhoneNumber?: string;
}

async function fetchLeads(filters: LeadFilters): Promise<LeadsResponse> {
  const params = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit) });
  if (filters.search) params.set("search", filters.search);
  if (filters.call_status) params.set("call_status", filters.call_status);
  if (filters.project_id) params.set("project_id", filters.project_id);

  const res = await fetch(`/api/leads?${params}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message ?? "Failed to load leads");
  }
  const data = await res.json();
  return {
    leads: data.leads ?? data.data ?? [],
    total: data.total ?? 0,
    page: filters.page,
    limit: filters.limit,
  };
}

export function useLeads(filters: LeadFilters) {
  return useQuery<LeadsResponse>({
    queryKey: ["leads", filters],
    queryFn: () => fetchLeads(filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useCreateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateLeadPayload) => {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to create lead");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
  });
}

export function useCallLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (leadId: string) => {
      const res = await fetch(`/api/leads/${leadId}/call`, { method: "POST" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Call failed");
      }
      return res.json();
    },
    onSuccess: (_data, leadId) => {
      // Optimistically update call_status to queued in all cached lead pages
      queryClient.setQueriesData(
        { queryKey: ["leads"], exact: false },
        (old: LeadsResponse | undefined) => {
          if (!old) return old;
          return {
            ...old,
            leads: old.leads.map((l) =>
              l._id === leadId ? { ...l, call_status: "queued" } : l
            ),
          };
        }
      );
    },
  });
}

/**
 * Patch lead call-status fields in all cached lead query pages.
 * Used by socket event handlers to apply real-time updates.
 */
export function useLeadSocketUpdater() {
  const queryClient = useQueryClient();

  function patchLead(
    leadId: string,
    patch: Partial<Pick<Lead, "call_status" | "aiRecommendInterest" | "leadCallStatus" | "callbackRequired" | "callbackAt">>
  ) {
    queryClient.setQueriesData(
      { queryKey: ["leads"], exact: false },
      (old: LeadsResponse | undefined) => {
        if (!old) return old;
        return {
          ...old,
          leads: old.leads.map((l) => (l._id === leadId ? { ...l, ...patch } : l)),
        };
      }
    );
  }

  return { patchLead };
}
