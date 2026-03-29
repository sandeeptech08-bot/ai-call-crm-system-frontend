"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export interface Project {
  _id: string;
  name: string;
  phoneNumber?: string | null;
  agentId?: string | null;
  agentName?: string | null;
  agentStatus?: string | null;
  agentWelcomeMessage?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectPayload {
  name: string;
  phoneNumber?: string | null;
  agentId?: string | null;
  agentName?: string | null;
  agentStatus?: string | null;
  agentWelcomeMessage?: string | null;
  description?: string | null;
}

export interface ProjectsParams {
  search?: string;
  page?: number;
  limit?: number;
}

export interface ProjectsResult {
  projects: Project[];
  total: number;
  page: number;
  totalPages: number;
}

async function fetchProjects(params?: ProjectsParams): Promise<ProjectsResult> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const url = `/api/projects${qs.toString() ? `?${qs.toString()}` : ""}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message ?? "Failed to fetch projects");
  return {
    projects: data?.projects ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    totalPages: data?.totalPages ?? 1,
  };
}

export function useProjects(params?: ProjectsParams) {
  return useQuery<ProjectsResult>({
    queryKey: ["projects", params],
    queryFn: () => fetchProjects(params),
    staleTime: 60 * 1000,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ProjectPayload) => {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? "Failed to create project");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Project created");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: ProjectPayload }) => {
      const res = await fetch(`/api/projects/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? "Failed to update project");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Project updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? "Failed to delete project");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Project deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
