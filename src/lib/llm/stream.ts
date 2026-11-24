import "server-only";
import { logger } from "@/lib/log";
import { llmConfig, providers, type LlmProfileName, type LlmTarget } from "./config";
import { usageFromApi, type TokenUsage } from "./cost";
import {
  LlmError,
  LlmFirstTokenTimeoutError,
  LlmHttpError,
  LlmNotConfiguredError,
} from "./errors";
import { consumeSse } from "./sse";

const FIRST_TOKEN_MS = 8_000;

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type LlmStreamEvent =
  | { type: "token"; text: string }
  | {
      type: "done";
      usage: TokenUsage;
      costUsd: number;
      model: string;
      provider: LlmTarget["provider"];
    };

type CompletionBody = {
  choices?: { delta?: { content?: string }; message?: { content?: string } }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    prompt_cache_hit_tokens?: number;
  };
};

function apiKey(target: LlmTarget): string | undefined {
  const value = process.env[providers[target.provider].apiKeyEnv];
  return value && value.length > 0 ? value : undefined;
}

function targetsFor(profile: LlmProfileName): LlmTarget[] {
  const config = llmConfig[profile];
  return [config.primary, config.fallback].filter((target): target is LlmTarget => {
    return Boolean(target && apiKey(target));
  });
}

function headers(target: LlmTarget, key: string): HeadersInit {
  const result: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  if (target.provider === "openrouter") {
    result["HTTP-Referer"] = process.env.NEXT_PUBLIC_APP_URL ?? "https://oracul.app";
    result["X-Title"] = "Oracul";
  }
  return result;
}

function requestBody(
  target: LlmTarget,
  profile: LlmProfileName,
  messages: ChatMessage[],
  stream: boolean,
  json: boolean,
): string {
  const config = llmConfig[profile];
  const extra = target.provider === "openrouter" ? providers.openrouter.extraBody : {};
  return JSON.stringify({
    model: target.model,
    messages,
    temperature: config.temperature,
    max_tokens: config.maxTokens,
    stream,
    ...(stream ? { stream_options: { include_usage: true } } : {}),
    ...(json ? { response_format: { type: "json_object" } } : {}),
    ...extra,
  });
}

async function* readStream(
  response: Response,
  target: LlmTarget,
  signal: AbortSignal,
  onFirstToken: () => void,
): AsyncGenerator<LlmStreamEvent> {
  const reader = response.body?.getReader();
  if (!reader) throw new LlmError("LLM response has no body.");
  const decoder = new TextDecoder();
  let rest = "";
  let rawUsage: CompletionBody["usage"];
  let sawToken = false;

  while (true) {
    if (signal.aborted) throw signal.reason ?? new DOMException("Aborted", "AbortError");
    const { done, value } = await reader.read();
    if (done) break;
    const consumed = consumeSse(rest + decoder.decode(value, { stream: true }));
    rest = consumed.rest;
    for (const event of consumed.events) {
      if (event.kind !== "data" || event.data === "[DONE]") continue;
      let chunk: CompletionBody;
      try {
        chunk = JSON.parse(event.data) as CompletionBody;
      } catch {
        continue;
      }
      if (chunk.usage) rawUsage = chunk.usage;
      const text = chunk.choices?.[0]?.delta?.content ?? "";
      if (!text) continue;
      if (!sawToken) {
        sawToken = true;
        onFirstToken();
      }
      yield { type: "token", text };
    }
  }

  if (!sawToken) throw new LlmFirstTokenTimeoutError();
  const priced = usageFromApi(rawUsage, target.model);
  yield {
    type: "done",
    usage: {
      tokensIn: priced.tokensIn,
      tokensOut: priced.tokensOut,
      cacheHitTokens: priced.cacheHitTokens,
    },
    costUsd: priced.costUsd,
    model: target.model,
    provider: target.provider,
  };
}

async function* requestStream(
  target: LlmTarget,
  profile: LlmProfileName,
  messages: ChatMessage[],
  signal: AbortSignal,
): AsyncGenerator<LlmStreamEvent> {
  const key = apiKey(target);
  if (!key) throw new LlmNotConfiguredError();

  const controller = new AbortController();
  const timeout = new LlmFirstTokenTimeoutError();
  const timer = setTimeout(() => controller.abort(timeout), FIRST_TOKEN_MS);
  const onAbort = () => controller.abort(signal.reason);
  signal.addEventListener("abort", onAbort);
  let sawToken = false;

  try {
    const response = await fetch(
      `${providers[target.provider].baseUrl}/chat/completions`,
      {
        method: "POST",
        headers: headers(target, key),
        body: requestBody(target, profile, messages, true, false),
        signal: controller.signal,
      },
    );
    if (!response.ok) throw new LlmHttpError(response.status);
    yield* readStream(response, target, controller.signal, () => {
      sawToken = true;
      clearTimeout(timer);
    });
  } catch (error) {
    if (signal.aborted) throw error;
    if (
      !sawToken &&
      (controller.signal.aborted || error instanceof LlmFirstTokenTimeoutError)
    ) {
      throw timeout;
    }
    throw error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}

export async function* streamCompletion(input: {
  profile: LlmProfileName;
  messages: ChatMessage[];
  signal?: AbortSignal;
  /** Одна модель без фолбэка. Нужен скрипту сравнения (шаг 3.8). */
  target?: LlmTarget;
}): AsyncGenerator<LlmStreamEvent> {
  const signal = input.signal ?? new AbortController().signal;
  const targets = input.target ? [input.target] : targetsFor(input.profile);
  if (targets.length === 0) throw new LlmNotConfiguredError();

  let lastError: unknown;
  for (let index = 0; index < targets.length; index += 1) {
    const target = targets[index];
    if (!target) continue;
    let yieldedToken = false;
    try {
      for await (const event of requestStream(
        target,
        input.profile,
        input.messages,
        signal,
      )) {
        if (event.type === "token") yieldedToken = true;
        yield event;
      }
      return;
    } catch (error) {
      if (signal.aborted || yieldedToken || index === targets.length - 1) throw error;
      lastError = error;
      logger.warn(
        { provider: target.provider, model: target.model },
        "llm primary failed, trying fallback",
      );
    }
  }
  throw lastError instanceof Error ? lastError : new LlmError("LLM request failed.");
}

export async function completeText(input: {
  profile: LlmProfileName;
  messages: ChatMessage[];
  json: boolean;
  signal?: AbortSignal;
  target?: LlmTarget;
}): Promise<{
  text: string;
  usage: TokenUsage;
  costUsd: number;
  model: string;
  provider: LlmTarget["provider"];
}> {
  const target = input.target ?? llmConfig[input.profile].primary;
  const key = apiKey(target);
  if (!key) throw new LlmNotConfiguredError();
  const response = await fetch(`${providers[target.provider].baseUrl}/chat/completions`, {
    method: "POST",
    headers: headers(target, key),
    body: requestBody(target, input.profile, input.messages, false, input.json),
    signal: input.signal,
  });
  if (!response.ok) throw new LlmHttpError(response.status);
  const body = (await response.json()) as CompletionBody;
  const usage = usageFromApi(body.usage, target.model);
  return {
    text: body.choices?.[0]?.message?.content ?? "",
    usage,
    costUsd: usage.costUsd,
    model: target.model,
    provider: target.provider,
  };
}

export function configuredTargets(profile: LlmProfileName): LlmTarget[] {
  return targetsFor(profile);
}
