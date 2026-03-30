"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

export interface CreateAgentPayload {
  agent_config: {
    agent_name: string;
    agent_welcome_message?: string;
    agent_type?: string;
    webhook_url?: string | null;
    calling_guardrails?: {
      call_start_hour: number;
      call_end_hour: number;
    };
    tasks: Array<{
      task_type: "conversation";
      toolchain: {
        execution: "parallel";
        pipelines: [["transcriber", "llm", "synthesizer"]];
      };
      tools_config: {
        llm_agent: {
          agent_type: "simple_llm_agent";
          agent_flow_type: "streaming";
          llm_config: {
            agent_flow_type: "streaming";
            provider: string;
            family: string;
            model: string;
            base_url: string;
            max_tokens: number;
            temperature: number;
            top_p: number;
            presence_penalty: number;
            frequency_penalty: number;
            request_json: false;
          };
        };
        synthesizer: {
          provider: string;
          provider_config: Record<string, string>;
          stream: true;
          buffer_size: number;
          audio_format: "wav";
        };
        transcriber: {
          provider: "deepgram";
          model: string;
          language: string;
          stream: true;
          sampling_rate: number;
          encoding: "linear16";
          endpointing: number;
        };
        input: { provider: string; format: "wav" };
        output: { provider: string; format: "wav" };
      };
      task_config: {
        hangup_after_silence: number;
        incremental_delay: number;
        number_of_words_for_interruption: number;
        hangup_after_LLMCall: boolean;
        call_terminate: number;
        ambient_noise_track: string | null;
        voicemail: boolean;
        call_cancellation_prompt: string | null;
      };
    }>;
  };
  agent_prompts: {
    task_1: {
      system_prompt: string;
    };
  };
}

export interface CreatedAgent {
  agent_id: string;
  status: string;
}

async function createAgent(payload: CreateAgentPayload): Promise<CreatedAgent> {
  const res = await fetch("/api/agents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message ?? "Failed to create assistant. Please try again.");
  }
  return { agent_id: json.agent_id, status: json.status };
}

export function useCreateAgent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createAgent,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assistants"] });
    },
  });
}
