"use client";

import { useQuery } from "@tanstack/react-query";

export interface BolnaVoice {
  id: string;
  voice_id: string;
  provider: string;
  name: string;
  model?: string;
  accent?: string;
}

async function fetchVoices(): Promise<BolnaVoice[]> {
  const res = await fetch("/api/voices");
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message ?? "Failed to fetch voices");
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.voices)) return data.voices;
  return [];
}

export function useVoices() {
  return useQuery({
    queryKey: ["voices"],
    queryFn: fetchVoices,
    staleTime: 5 * 60 * 1000,
  });
}
