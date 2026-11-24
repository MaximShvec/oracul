// Цены — доллары за 1 млн токенов. Обновлять по прайсу провайдера.
// DeepSeek: cache hit дешевле cache miss. OpenRouter-фолбэк выберется окончательно после шага 3.8.
export type ModelPrice = {
  inputPerM: number;
  cachedInputPerM: number;
  outputPerM: number;
};

export const modelPrices: Record<string, ModelPrice> = {
  "deepseek-chat": { inputPerM: 0.27, cachedInputPerM: 0.07, outputPerM: 1.1 },
  "google/gemini-2.5-flash": { inputPerM: 0.15, cachedInputPerM: 0.15, outputPerM: 0.6 },
};

export const providers = {
  deepseek: {
    baseUrl: "https://api.deepseek.com",
    apiKeyEnv: "DEEPSEEK_API_KEY",
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    apiKeyEnv: "OPENROUTER_API_KEY",
    extraBody: { provider: { data_collection: "deny" } },
  },
} as const;

export type ProviderId = keyof typeof providers;

export type LlmTarget = { provider: ProviderId; model: string };

export type LlmProfileName = "chat" | "interpret" | "utility";

export type LlmProfile = {
  primary: LlmTarget;
  fallback?: LlmTarget;
  temperature: number;
  maxTokens: number;
};

const openRouterFallback: LlmTarget = {
  provider: "openrouter",
  model: "google/gemini-2.5-flash",
};

export const llmConfig: Record<LlmProfileName, LlmProfile> = {
  chat: {
    primary: { provider: "deepseek", model: "deepseek-chat" },
    fallback: openRouterFallback,
    temperature: 0.9,
    maxTokens: 600,
  },
  interpret: {
    primary: { provider: "deepseek", model: "deepseek-chat" },
    fallback: openRouterFallback,
    temperature: 0.8,
    maxTokens: 900,
  },
  utility: {
    primary: { provider: "deepseek", model: "deepseek-chat" },
    temperature: 0.1,
    maxTokens: 400,
  },
};

export function priceFor(model: string): ModelPrice {
  return (
    modelPrices[model] ?? {
      inputPerM: 0,
      cachedInputPerM: 0,
      outputPerM: 0,
    }
  );
}
