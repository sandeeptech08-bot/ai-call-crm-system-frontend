"use client";

import { useQuery } from "@tanstack/react-query";

export interface PhoneNumber {
  id: string;
  phone_number: string;
  country?: string | null;
  agent_id?: string | null;
  agent_name?: string | null;
  telephony_provider?: string | null;
}

async function fetchPhoneNumbers(): Promise<PhoneNumber[]> {
  const res = await fetch("/api/phone-numbers");
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message ?? "Failed to fetch phone numbers");
  return data?.phoneNumbers ?? [];
}

export function usePhoneNumbers() {
  return useQuery({
    queryKey: ["phone-numbers"],
    queryFn: fetchPhoneNumbers,
    staleTime: 5 * 60 * 1000, // 5 min — phone numbers don't change often
  });
}
