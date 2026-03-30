"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

export interface UpdateAgentPayload {
  agent_config: {
    agent_name: string;
    agent_welcome_message?: string;
    agent_type?: string;
    webhook_url?: string | null;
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
        incremental_delay?: number;
        number_of_words_for_interruption?: number;
        hangup_after_LLMCall?: boolean;
        call_terminate?: number;
        ambient_noise_track?: string | null;
        voicemail?: boolean;
        call_cancellation_prompt?: string | null;
      };
    }>;
    calling_guardrails?: {
      call_start_hour: number;
      call_end_hour: number;
    };
  };
  agent_prompts: {
    task_1: {
      system_prompt: string;
    };
  };
}

async function updateAgent({ agentId, payload }: { agentId: string; payload: UpdateAgentPayload }): Promise<void> {
  const res = await fetch(`/api/agents/${agentId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message ?? "Failed to update assistant. Please try again.");
  }
}

export function useUpdateAgent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateAgent,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assistants"] });
    },
  });
}
