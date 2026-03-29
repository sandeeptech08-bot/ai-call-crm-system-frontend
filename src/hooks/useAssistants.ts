"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export interface AgentTask {
  task_type?: string;
  task_config?: { call_terminate?: number };
  tools_config?: {
    llm_agent?: { llm_config?: { provider?: string; model?: string } };
    synthesizer?: {
      provider?: string;
      provider_config?: { voice?: string; model?: string };
    };
    transcriber?: { provider?: string; model?: string; language?: string };
  };
}

export interface Assistant {
  id: string;
  agent_name: string;
  agent_status: "processed" | "pending" | string;
  agent_welcome_message?: string;
  agent_type?: string;
  webhook_url?: string | null;
  tasks?: AgentTask[];
  created_at?: string;
}

async function fetchAssistants(): Promise<Assistant[]> {
  const res = await fetch("/api/agents");
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message ?? "Failed to load assistants");
  return Array.isArray(data.agents) ? data.agents : [];
}

export function useAssistants() {
  return useQuery<Assistant[]>({
    queryKey: ["assistants"],
    queryFn: fetchAssistants,
    staleTime: 2 * 60 * 1000,   // 2 min — agents don't change often
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false, // Avoid surprise refetches while editing
  });
}

export function useDeleteAssistant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (agentId: string) => {
      const res = await fetch(`/api/agents/${agentId}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d?.message ?? "Failed to delete assistant");
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assistants"] });
      toast.success("Assistant deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ agentId, webhookUrl }: { agentId: string; webhookUrl: string }) => {
      const res = await fetch(`/api/agents/${agentId}/webhook`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhook_url: webhookUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message ?? "Failed to update webhook URL");
      return data;
    },
    onSuccess: (_data, { agentId, webhookUrl }) => {
      // Optimistic cache update — no refetch needed
      qc.setQueryData<Assistant[]>(["assistants"], (prev) =>
        prev?.map((a) => (a.id === agentId ? { ...a, webhook_url: webhookUrl } : a)) ?? []
      );
      toast.success("Webhook URL saved");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
