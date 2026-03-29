export const LLM_BY_PROVIDER: Record<string, { label: string; models: { label: string; model: string }[] }> = {
  azure: {
    label: "Azure OpenAI",
    models: [
      { label: "gpt-4.1-mini", model: "gpt-4.1-mini" },
      { label: "gpt-4.1", model: "gpt-4.1" },
      { label: "gpt-4.1-nano", model: "gpt-4.1-nano" },
      { label: "gpt-4o", model: "gpt-4o" },
      { label: "gpt-4o-mini", model: "gpt-4o-mini" },
      { label: "gpt-4", model: "gpt-4" },
      { label: "gpt-3.5-turbo", model: "gpt-3.5-turbo" },
    ],
  },
  openai: {
    label: "OpenAI",
    models: [
      { label: "gpt-4.1", model: "gpt-4.1" },
      { label: "gpt-4.1-mini", model: "gpt-4.1-mini" },
      { label: "gpt-4.1-nano", model: "gpt-4.1-nano" },
      { label: "gpt-4o-mini", model: "gpt-4o-mini" },
      { label: "gpt-4o", model: "gpt-4o" },
      { label: "gpt-3.5-turbo", model: "gpt-3.5-turbo" },
    ],
  },
  openrouter: {
    label: "OpenRouter",
    models: [
      { label: "gpt-4.1", model: "gpt-4.1" },
      { label: "gpt-4.1-mini", model: "gpt-4.1-mini" },
      { label: "gpt-4.1-nano", model: "gpt-4.1-nano" },
      { label: "gpt-4o", model: "gpt-4o" },
      { label: "gpt-4o-mini", model: "gpt-4o-mini" },
      { label: "gpt-4", model: "gpt-4" },
      { label: "claude-sonnet-4", model: "claude-sonnet-4" },
      { label: "gpt-oss-20b", model: "gpt-oss-20b" },
      { label: "gpt-oss-120b", model: "gpt-oss-120b" },
    ],
  },
  deepseek: {
    label: "Deepseek",
    models: [
      { label: "deepseek-chat", model: "deepseek-chat" },
    ],
  },
};

export const LLM_BASE_URLS: Record<string, string> = {
  openai: "https://api.openai.com/v1",
  openrouter: "https://openrouter.ai/api/v1",
  deepseek: "https://api.deepseek.com",
  azure: "",
};

export const LANGUAGES = [
  { label: "English", value: "en" },
  { label: "Hindi (हिंदी)", value: "hi" },
];

export const ASR_MODELS = [
  { label: "Nova-3", sub: "Deepgram · Best accuracy", model: "nova-3", language: "en" },
  { label: "Nova-2", sub: "Deepgram · Stable", model: "nova-2", language: "en" },
];

export const AMBIENT_NOISES = [
  { label: "None", value: "" },
  { label: "Coffee Shop", value: "coffee-shop" },
  { label: "Convention Hall", value: "convention-hall" },
  { label: "Restaurant", value: "restaurant" },
  { label: "Office", value: "office" },
];

export const HOURS = Array.from({ length: 24 }, (_, i) => ({
  label: `${String(i).padStart(2, "0")}:00`,
  value: i,
}));

export const STEPS = [
  {
    num: 1, label: "Identity",
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>,
  },
  {
    num: 2, label: "LLM",
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" /></svg>,
  },
  {
    num: 3, label: "Audio",
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" /></svg>,
  },
  {
    num: 4, label: "Call",
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" /></svg>,
  },
  {
    num: 5, label: "Webhook",
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" /></svg>,
  },
] as const;
