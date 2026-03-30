"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUpdateAgent } from "@/hooks/useUpdateAgent";
import { useVoices, BolnaVoice } from "@/hooks/useVoices";
import { VoiceSelect } from "@/components/ui/VoiceSelect";
import { LLM_BY_PROVIDER, LLM_BASE_URLS, LANGUAGES, ASR_MODELS, AMBIENT_NOISES, HOURS, STEPS } from "@/data/assistantOptions";
import { BACKEND_URL } from "@/lib/config";

function defaultWebhookUrl() {
  if (typeof window === "undefined") return "";
  return `${BACKEND_URL}/api/webhook/bolna`;
}

function detectASR(agent: Record<string, unknown>) {
  const task = (agent.tasks as Array<Record<string, unknown>>)?.[0];
  const asr = (task?.tools_config as Record<string, unknown>)?.transcriber as Record<string, unknown> | undefined;
  const i = ASR_MODELS.findIndex((m) => m.model === (asr?.model as string));
  return i >= 0 ? i : 0;
}

const inputCls =
  "w-full rounded-xl px-4 py-2.5 text-sm border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition shadow-sm";
const selectCls = `${inputCls} cursor-pointer`;

function Field({ label, hint, children }: { label?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-semibold text-slate-700">{label}</label>}
      {children}
      {hint && <p className="text-xs text-slate-400 leading-relaxed">{hint}</p>}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 border-b border-slate-100 last:border-0">
      <div>
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        {hint && <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 mt-0.5 w-11 h-6 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 ${
          checked ? "bg-violet-600" : "bg-slate-200"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

function RadioCard({
  selected,
  onClick,
  title,
  sub,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  sub: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 text-left transition-all ${
        selected
          ? "border-violet-500 bg-violet-50 shadow-sm"
          : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <div
        className={`shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
          selected ? "border-violet-500 bg-violet-500" : "border-slate-300"
        }`}
      >
        {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold truncate ${selected ? "text-violet-700" : "text-slate-900"}`}>{title}</p>
        <p className="text-xs text-slate-400 mt-0.5 truncate">{sub}</p>
      </div>
    </button>
  );
}

function Card({
  title,
  description,
  accent = "border-l-violet-500",
  children,
}: {
  title: string;
  description?: string;
  accent?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className={`px-5 py-4 border-b border-slate-100 border-l-4 ${accent}`}>
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
      </div>
      <div className="px-5 py-5 space-y-5">{children}</div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 animate-pulse">
      <header className="shrink-0 bg-white border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-200" />
          <div className="w-9 h-9 rounded-xl bg-slate-200" />
          <div className="flex-1 space-y-1.5">
            <div className="h-5 bg-slate-200 rounded-lg w-40" />
            <div className="h-3 bg-slate-100 rounded-lg w-24" />
          </div>
          <div className="w-20 h-7 bg-slate-200 rounded-full" />
          <div className="w-28 h-9 bg-slate-200 rounded-xl" />
        </div>
      </header>
      <div className="flex-1 flex min-h-0">
        <div className="w-52 shrink-0 bg-slate-900" />
        <div className="flex-1 p-6 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="h-4 bg-slate-100 rounded-lg w-32" />
            <div className="h-10 bg-slate-100 rounded-xl" />
            <div className="h-32 bg-slate-100 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EditAssistantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { mutate, isPending, isSuccess, error } = useUpdateAgent();
  const { data: voiceList = [], isLoading: voicesLoading } = useVoices();
  const voices = voiceList as BolnaVoice[];

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [agentName, setAgentName] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [llmProvider, setLlmProvider] = useState("azure");
  const [llmModel, setLlmModel] = useState("gpt-4.1-mini");
  const [maxTokens, setMaxTokens] = useState("370");
  const [temperature, setTemperature] = useState("0.35");
  const [llmLanguage, setLlmLanguage] = useState("en");
  const [selectedVoiceId, setSelectedVoiceId] = useState("");
  const [bufferSize, setBufferSize] = useState("240");
  const [speedRate, setSpeedRate] = useState("1");
  const [similarityBoost, setSimilarityBoost] = useState("0.6");
  const [stability, setStability] = useState("1");
  const [styleExaggeration, setStyleExaggeration] = useState("0.5");
  const [selectedASR, setSelectedASR] = useState(0);
  const [ambientNoise, setAmbientNoise] = useState("");
  const [hangupSilence, setHangupSilence] = useState("10");
  const [callTerminate, setCallTerminate] = useState("90");
  const [wordsToInterrupt, setWordsToInterrupt] = useState("2");
  const [incrementalDelay, setIncrementalDelay] = useState("400");
  const [voicemail, setVoicemail] = useState(false);
  const [enableGuardrails, setEnableGuardrails] = useState(false);
  const [callStartHour, setCallStartHour] = useState(9);
  const [callEndHour, setCallEndHour] = useState(17);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/agents/${id}`);
        const data = await res.json();
        if (!res.ok || !data.agent) { setFetchError(data?.message ?? "Failed to load agent"); return; }
        const ag = data.agent as Record<string, unknown>;
        const task = (ag.tasks as Array<Record<string, unknown>>)?.[0];
        const tc = task?.task_config as Record<string, unknown> | undefined;
        const gr = ag.calling_guardrails as Record<string, number> | undefined;
        const sysPrompt = (ag.agent_prompts as Record<string, Record<string, string>>)?.task_1?.system_prompt ?? "";
        setAgentName((ag.agent_name as string) ?? "");
        setWelcomeMessage((ag.agent_welcome_message as string) ?? "");
        setSystemPrompt(sysPrompt);
        setWebhookUrl((ag.webhook_url as string) ?? defaultWebhookUrl());
        const llmCfg = ((task?.tools_config as Record<string, unknown>)?.llm_agent as Record<string, unknown>)?.llm_config as Record<string, unknown> | undefined;
        const detectedProvider = ((llmCfg?.provider as string) || (llmCfg?.family as string) || "azure");
        setLlmProvider(detectedProvider in LLM_BY_PROVIDER ? detectedProvider : "azure");
        setLlmModel((llmCfg?.model as string)?.replace(/^azure\//, "") || "gpt-4.1-mini");
        setSelectedASR(detectASR(ag));
        setMaxTokens(String((llmCfg?.max_tokens as number) ?? 370));
        setTemperature(String((llmCfg?.temperature as number) ?? 0.35));
        const transcriberCfg = (task?.tools_config as Record<string, unknown>)?.transcriber as Record<string, unknown> | undefined;
        setLlmLanguage((transcriberCfg?.language as string) ?? "en");
        const synthCfg = (task?.tools_config as Record<string, unknown>)?.synthesizer as Record<string, unknown> | undefined;
        const synthProv = synthCfg?.provider_config as Record<string, string> | undefined;
        setSelectedVoiceId(synthProv?.voice_id ?? "");
        setBufferSize(String((synthCfg?.buffer_size as number) ?? 240));
        setSpeedRate(synthProv?.speed ?? "1");
        setSimilarityBoost(synthProv?.similarity_boost ?? "0.6");
        setStability(synthProv?.stability ?? "1");
        setStyleExaggeration(synthProv?.style ?? "0.5");
        setHangupSilence(String((tc?.hangup_after_silence as number) ?? 10));
        setCallTerminate(String((tc?.call_terminate as number) ?? 90));
        setWordsToInterrupt(String((tc?.number_of_words_for_interruption as number) ?? 2));
        setIncrementalDelay(String((tc?.incremental_delay as number) ?? 400));
        setAmbientNoise((tc?.ambient_noise_track as string) ?? "");
        setVoicemail((tc?.voicemail as boolean) ?? false);
        if (gr) { setEnableGuardrails(true); setCallStartHour(gr.call_start_hour ?? 9); setCallEndHour(gr.call_end_hour ?? 17); }
      } catch { setFetchError("Network error \u2014 could not load agent."); }
      finally { setLoading(false); }
    })();
  }, [id]);

  useEffect(() => {
    if (isSuccess) { const t = setTimeout(() => router.push("/assistants"), 1500); return () => clearTimeout(t); }
  }, [isSuccess, router]);

  function friendlyError(msg: string): string {
    if (/elevenlabs config requires.*voice|requires.*voice.*voice_id/i.test(msg)) {
      return "Please select a voice for your agent in the Audio step (step 3).";
    }
    if (/validation failed/i.test(msg)) {
      return "Some settings are invalid. Please review your configuration and try again.";
    }
    return msg;
  }

  function validate() {
    if (!agentName.trim()) { setValidationError("Agent name is required."); setStep(1); return false; }
    if (!systemPrompt.trim()) { setValidationError("System prompt is required."); setStep(1); return false; }
    if (!voicesLoading && voices.length === 0) {
      setValidationError("No voices imported. Please visit Bolna Voice Lab to add voices, then refresh and try again.");
      return false;
    }
    if (!voicesLoading && !selectedVoiceId) {
      setValidationError("Please select a voice in the Audio step.");
      setStep(3);
      return false;
    }
    setValidationError(null);
    return true;
  }

  function handleNext() {
    if (step === 1 && !validate()) return;
    setValidationError(null);
    setStep((s) => Math.min(s + 1, 5));
  }

  function handleBack() {
    setValidationError(null);
    setStep((s) => Math.max(s - 1, 1));
  }

  function handleSave() {
    if (!validate()) return;
    const selectedVoice = voices.find((v) => v.voice_id === selectedVoiceId) ?? null;
    const asr = ASR_MODELS[selectedASR];
    mutate({
      agentId: id,
      payload: {
        agent_config: {
          agent_name: agentName.trim(),
          agent_type: "outbound",
          ...(welcomeMessage.trim() ? { agent_welcome_message: welcomeMessage.trim() } : {}),
          webhook_url: webhookUrl.trim() || null,
          ...(enableGuardrails
            ? { calling_guardrails: { call_start_hour: callStartHour, call_end_hour: callEndHour } }
            : {}),
          tasks: [
            {
              task_type: "conversation",
              toolchain: { execution: "parallel", pipelines: [["transcriber", "llm", "synthesizer"]] },
              tools_config: {
                llm_agent: {
                  agent_type: "simple_llm_agent",
                  agent_flow_type: "streaming",
                  llm_config: {
                    agent_flow_type: "streaming",
                    provider: llmProvider,
                    family: llmProvider,
                    model: llmProvider === "azure" ? `azure/${llmModel}` : llmModel,
                    base_url: LLM_BASE_URLS[llmProvider] ?? "",
                    max_tokens: parseInt(maxTokens) || 370,
                    temperature: parseFloat(temperature) || 0.35,
                    top_p: 0.9,
                    presence_penalty: 0,
                    frequency_penalty: 0,
                    request_json: false,
                  },
                },
                synthesizer: {
                  provider: selectedVoice?.provider ?? "elevenlabs",
                  provider_config: {
                    voice: selectedVoice?.name ?? "",
                    voice_id: selectedVoiceId,
                    model: selectedVoice?.model ?? "eleven_turbo_v2_5",
                    ...(selectedVoice?.provider === "elevenlabs"
                      ? {
                          stability: String(parseFloat(stability) || 1),
                          similarity_boost: String(parseFloat(similarityBoost) || 0.6),
                          style: String(parseFloat(styleExaggeration) || 0.5),
                          speed: String(parseFloat(speedRate) || 1),
                        }
                      : {}),
                  },
                  stream: true,
                  buffer_size: parseInt(bufferSize) || 240,
                  audio_format: "wav",
                },
                transcriber: {
                  provider: "deepgram",
                  model: asr.model,
                  language: llmLanguage || asr.language,
                  stream: true,
                  sampling_rate: 16000,
                  encoding: "linear16",
                  endpointing: 250,
                },
                input: { provider: "twilio", format: "wav" },
                output: { provider: "twilio", format: "wav" },
              },
              task_config: {
                hangup_after_silence: parseInt(hangupSilence) || 10,
                incremental_delay: parseInt(incrementalDelay) || 400,
                number_of_words_for_interruption: parseInt(wordsToInterrupt) || 2,
                hangup_after_LLMCall: false,
                call_terminate: parseInt(callTerminate) || 90,
                ambient_noise_track: ambientNoise || null,
                voicemail,
                call_cancellation_prompt: null,
              },
            },
          ],
        },
        agent_prompts: { task_1: { system_prompt: systemPrompt.trim() } },
      },
    });
  }

  if (loading) return <Skeleton />;

  if (fetchError) {
    return (
      <div className="flex-1 flex items-center justify-center bg-linear-to-br from-slate-50 to-red-50 p-8">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto shadow-lg">
            <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9.303 3.376c.866 1.5-.217 3.374-1.948 3.374H4.645c-1.73 0-2.813-1.874-1.948-3.374l7.5-12.984c.866-1.5 3.032-1.5 3.898 0l7.5 12.984z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Failed to load agent</h2>
            <p className="text-sm text-slate-500 mt-1">{fetchError}</p>
          </div>
          <button
            onClick={() => router.push("/assistants")}
            className="px-5 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Back to Assistants
          </button>
        </div>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="flex-1 flex items-center justify-center bg-linear-to-br from-slate-50 to-violet-50 p-6">
        <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-xl p-10 text-center space-y-5">
          <div className="w-20 h-20 rounded-full bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center mx-auto shadow-lg shadow-emerald-200">
            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Changes Saved!</h2>
            <p className="text-sm text-slate-500 mt-1">Redirecting you back\u2026</p>
          </div>
        </div>
      </div>
    );
  }

  const currentStepIndex = step - 1;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50">
      {/* ── Header ── */}
      <header className="shrink-0 bg-white border-b border-slate-200 shadow-sm z-10">
        <div className="flex items-center gap-4 px-6 py-4">
          <button onClick={() => router.push("/assistants")} title="Back"
            className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all border border-slate-200">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
          </button>
          <div className="shrink-0 w-9 h-9 rounded-xl bg-linear-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-md shadow-violet-200">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" /></svg>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <input type="text" placeholder="Agent name..." value={agentName}
                onChange={(e) => { setAgentName(e.target.value); setValidationError(null); }}
                className="text-lg font-bold text-slate-900 bg-transparent outline-none placeholder-slate-300 min-w-0" />
              <span className="shrink-0 text-xs font-bold bg-amber-100 text-amber-700 px-2.5 py-0.5 rounded-full tracking-wide">EDITING</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-mono truncate">{id.slice(0, 28)}…</p>
          </div>
          <button type="button" onClick={handleSave} disabled={isPending}
            className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-linear-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold hover:from-violet-700 hover:to-indigo-700 disabled:opacity-60 transition-all shadow-md shadow-violet-200">
            {isPending ? (
              <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Saving…</>
            ) : (
              <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>Save Agent</>
            )}
          </button>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex-1 flex min-h-0">
        {/* ── Dark Sidebar with Steps ── */}
        <aside className="hidden sm:flex w-52 shrink-0 bg-slate-950 flex-col py-4 gap-1 overflow-y-auto">
          <div className="px-4 pb-3 mb-1 border-b border-slate-800">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Steps</p>
          </div>
          {STEPS.map((s) => {
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <button key={s.num}
                onClick={() => { if (s.num === 1 || step > s.num || s.num === step + 1) setStep(s.num); }}
                className={`mx-2 flex items-center gap-3 px-3.5 py-3 rounded-xl text-left transition-all ${isActive ? "bg-linear-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-900/30" : isDone ? "text-emerald-400 hover:bg-slate-800" : "text-slate-500 hover:bg-slate-800 hover:text-slate-200"}`}>
                <div className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${isActive ? "bg-white/20 border-white/30 text-white" : isDone ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400" : "bg-slate-800 border-slate-700 text-slate-500"}`}>
                  {isDone ? (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  ) : s.num}
                </div>
                <span className={`text-sm font-semibold ${isActive ? "text-white" : isDone ? "text-emerald-400" : "text-slate-500"}`}>{s.label}</span>
                {isActive && (
                  <svg className="w-3.5 h-3.5 text-white/60 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                )}
              </button>
            );
          })}
          <div className="mt-auto px-4 pt-4 pb-2 border-t border-slate-800">
            <p className="text-xs text-slate-500 mb-2">Step {currentStepIndex + 1} of {STEPS.length}</p>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-linear-to-r from-violet-500 to-indigo-500 rounded-full transition-all"
                style={{ width: `${((currentStepIndex + 1) / STEPS.length) * 100}%` }} />
            </div>
          </div>
        </aside>

        {/* ── Content ── */}
        <main className="flex-1 overflow-y-auto">
          {/* ── Mobile step pills (sm:hidden) ── */}
          <div className="sm:hidden flex items-center gap-2 px-4 pt-4 pb-2 overflow-x-auto border-b border-gray-100">
            {STEPS.map((s) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              return (
                <button key={s.num}
                  onClick={() => { if (s.num === 1 || step > s.num || s.num === step + 1) setStep(s.num); }}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isActive ? "bg-indigo-600 text-white shadow" : isDone ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"
                  }`}>
                  {isDone
                    ? <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    : <span>{s.num}</span>
                  }
                  {s.label}
                </button>
              );
            })}
          </div>
          <div className="px-4 sm:px-6 lg:px-10 py-5 sm:py-7 space-y-5">
            {(validationError || error) && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
                {validationError ?? friendlyError(error!.message)}
              </div>
            )}

          {/* ── Step 1: Identity ── */}
          {step === 1 && (
            <>
              <Card title="Identity" description="Configure your agent's identity and purpose.">
                <Field label="Welcome Message" hint="First thing your agent says when the call connects.">
                  <input
                    type="text"
                    placeholder="e.g. Hello! How can I help you today?"
                    value={welcomeMessage}
                    onChange={(e) => setWelcomeMessage(e.target.value)}
                    className={inputCls}
                  />
                </Field>
              </Card>
              <Card title="System Prompt" description="Define the agent's role, personality and instructions." accent="border-l-indigo-500">
                <Field hint="Write detailed instructions to guide your agent's behaviour.">
                  <textarea
                    rows={12}
                    placeholder="You are a helpful AI voice assistant..."
                    value={systemPrompt}
                    onChange={(e) => { setSystemPrompt(e.target.value); setValidationError(null); }}
                    className={`${inputCls} resize-none font-mono text-xs leading-relaxed`}
                  />
                </Field>
              </Card>
            </>
          )}

          {/* ── Step 2: LLM ── */}
          {step === 2 && (
            <>
              <Card title="Language Model" description="Choose an LLM provider and model." accent="border-l-blue-500">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Provider</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(LLM_BY_PROVIDER).map(([key, val]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setLlmProvider(key);
                          setLlmModel(LLM_BY_PROVIDER[key].models[0].model);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-all ${
                          llmProvider === key
                            ? "bg-violet-600 text-white border-violet-600 shadow"
                            : "bg-white text-slate-600 border-slate-200 hover:border-violet-400 hover:text-violet-600"
                        }`}
                      >
                        {val.label}
                      </button>
                    ))}
                  </div>
                </div>
                <Field label="Model">
                  <select value={llmModel} onChange={(e) => setLlmModel(e.target.value)} className={selectCls}>
                    {LLM_BY_PROVIDER[llmProvider]?.models.map((m) => (
                      <option key={m.model} value={m.model}>{m.label}</option>
                    ))}
                  </select>
                </Field>
              </Card>
              <Card title="Parameters" description="Tune how the LLM generates responses." accent="border-l-violet-500">
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field label={`Max Tokens \u00b7 ${maxTokens}`} hint="Higher = longer responses.">
                    <input type="range" min="50" max="1000" step="10" value={maxTokens} onChange={(e) => setMaxTokens(e.target.value)} className="w-full accent-violet-600 mt-1" />
                    <div className="flex justify-between text-xs text-slate-400 mt-1"><span>50</span><span>1000</span></div>
                  </Field>
                  <Field label={`Temperature \u00b7 ${temperature}`} hint="Lower = focused, Higher = creative.">
                    <input type="range" min="0" max="1" step="0.05" value={temperature} onChange={(e) => setTemperature(e.target.value)} className="w-full accent-violet-600 mt-1" />
                    <div className="flex justify-between text-xs text-slate-400 mt-1"><span>0</span><span>1</span></div>
                  </Field>
                </div>
              </Card>
              <Card title="Language" description="Set the agent's response language." accent="border-l-emerald-500">
                <Field label="Language">
                  <select value={llmLanguage} onChange={(e) => setLlmLanguage(e.target.value)} className={selectCls}>
                    {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                </Field>
              </Card>
            </>
          )}

          {/* ── Step 3: Audio ── */}
          {step === 3 && (
            <>
              <Card title="Voice" description="Select from voices imported in Bolna Voice Lab." accent="border-l-pink-500">
                {voicesLoading ? (
                  <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Loading voices...
                  </div>
                ) : voices.length === 0 ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3.5">
                    <p className="text-sm font-medium text-amber-800">No voices imported</p>
                    <p className="text-xs text-amber-600 mt-1">
                      Go to{" "}
                      <a href="https://platform.bolna.ai/voices" target="_blank" rel="noopener noreferrer" className="underline font-semibold">
                        Bolna Voice Lab
                      </a>{" "}
                      to import voices.
                    </p>
                  </div>
                ) : (
                  <VoiceSelect voices={voices} value={selectedVoiceId} onChange={setSelectedVoiceId} />
                )}
              </Card>
              <Card title="Speech-to-Text" description="Choose the transcription model." accent="border-l-orange-500">
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {ASR_MODELS.map((a, i) => (
                    <RadioCard key={i} selected={selectedASR === i} onClick={() => setSelectedASR(i)} title={a.label} sub={a.sub} />
                  ))}
                </div>
              </Card>
              <Card title="Ambient Noise" description="Background audio to make calls feel natural." accent="border-l-teal-500">
                <Field label="Soundscape">
                  <select value={ambientNoise} onChange={(e) => setAmbientNoise(e.target.value)} className={selectCls}>
                    {AMBIENT_NOISES.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
                  </select>
                </Field>
              </Card>
              <Card title="TTS Parameters" description="ElevenLabs-specific voice tuning sliders." accent="border-l-rose-500">
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field label={`Buffer \u00b7 ${bufferSize}ms`} hint="Lower = faster, Higher = smoother.">
                    <input type="range" min="50" max="500" step="10" value={bufferSize} onChange={(e) => setBufferSize(e.target.value)} className="w-full accent-violet-600 mt-1" />
                  </Field>
                  <Field label={`Speed \u00b7 ${speedRate}x`}>
                    <input type="range" min="0.5" max="2" step="0.05" value={speedRate} onChange={(e) => setSpeedRate(e.target.value)} className="w-full accent-violet-600 mt-1" />
                  </Field>
                  <Field label={`Similarity \u00b7 ${similarityBoost}`}>
                    <input type="range" min="0" max="1" step="0.05" value={similarityBoost} onChange={(e) => setSimilarityBoost(e.target.value)} className="w-full accent-violet-600 mt-1" />
                  </Field>
                  <Field label={`Stability \u00b7 ${stability}`}>
                    <input type="range" min="0" max="1" step="0.05" value={stability} onChange={(e) => setStability(e.target.value)} className="w-full accent-violet-600 mt-1" />
                  </Field>
                  <Field label={`Style \u00b7 ${styleExaggeration}`}>
                    <input type="range" min="0" max="1" step="0.05" value={styleExaggeration} onChange={(e) => setStyleExaggeration(e.target.value)} className="w-full accent-violet-600 mt-1" />
                  </Field>
                </div>
              </Card>
            </>
          )}

          {/* ── Step 4: Call ── */}
          {step === 4 && (
            <>
              <Card title="Timing" description="Control call duration and silence detection." accent="border-l-green-500">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Silence timeout (s)" hint="Hangs up after this many silent seconds.">
                    <input type="number" min="3" max="60" value={hangupSilence} onChange={(e) => setHangupSilence(e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Max duration (s)" hint="Auto-ends the call at this limit.">
                    <input type="number" min="30" max="3600" value={callTerminate} onChange={(e) => setCallTerminate(e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Words to interrupt" hint="Min words before agent can be cut off.">
                    <input type="number" min="1" max="10" value={wordsToInterrupt} onChange={(e) => setWordsToInterrupt(e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Incremental delay (ms)" hint="LLM streaming buffer delay.">
                    <input type="number" min="100" max="2000" step="50" value={incrementalDelay} onChange={(e) => setIncrementalDelay(e.target.value)} className={inputCls} />
                  </Field>
                </div>
              </Card>
              <Card title="Behaviour" accent="border-l-purple-500">
                <Toggle
                  checked={voicemail}
                  onChange={setVoicemail}
                  label="Leave voicemail"
                  hint="Automatically leave voicemail for unanswered outbound calls."
                />
              </Card>
              <Card title="Calling Hours" description="Restrict when your agent can make calls." accent="border-l-amber-500">
                <Toggle
                  checked={enableGuardrails}
                  onChange={setEnableGuardrails}
                  label="Restrict to specific hours"
                  hint="Agent will not make calls outside the allowed window."
                />
                {enableGuardrails && (
                  <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                    <Field label="Start hour">
                      <select value={callStartHour} onChange={(e) => setCallStartHour(Number(e.target.value))} className={selectCls}>
                        {HOURS.map((h) => <option key={h.value} value={h.value}>{h.label}</option>)}
                      </select>
                    </Field>
                    <Field label="End hour">
                      <select value={callEndHour} onChange={(e) => setCallEndHour(Number(e.target.value))} className={selectCls}>
                        {HOURS.map((h) => <option key={h.value} value={h.value}>{h.label}</option>)}
                      </select>
                    </Field>
                  </div>
                )}
              </Card>
            </>
          )}

          {/* ── Step 5: Webhook ── */}
          {step === 5 && (
            <>
              <Card title="Webhook" description="Bolna will POST call events to this URL in real time." accent="border-l-cyan-500">
                <Field label="Webhook URL" hint="Must be a publicly accessible HTTPS URL.">
                  <input
                    type="url"
                    placeholder="https://your-server.com/api/webhook/bolna"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    className={inputCls}
                  />
                </Field>
                {webhookUrl && (
                  <div className="rounded-xl bg-blue-50 border border-blue-100 px-4 py-3">
                    <p className="text-xs text-blue-700 font-mono break-all">{webhookUrl}</p>
                  </div>
                )}
              </Card>
            </>
          )}
            {/* Navigation buttons */}
            <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
              {step > 1 && (
                <button type="button" onClick={handleBack}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
                  Back
                </button>
              )}
              {step < 5 && (
                <button type="button" onClick={handleNext}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors shadow-sm">
                  Continue
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                </button>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
