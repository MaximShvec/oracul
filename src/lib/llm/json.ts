import "server-only";
import { ZodError, type ZodType } from "zod";
import type { TokenUsage } from "./cost";
import type { LlmProfileName, LlmTarget } from "./config";
import { LlmNotConfiguredError } from "./errors";
import { completeText, configuredTargets, type ChatMessage } from "./stream";

export type JsonCompletion<T> = {
  data: T;
  usage: TokenUsage;
  costUsd: number;
  model: string;
  provider: LlmTarget["provider"];
};

function isParseFailure(error: unknown): boolean {
  return error instanceof SyntaxError || error instanceof ZodError;
}

/** JSON-ответ с проверкой zod. Невалидный JSON или схема — один повтор, затем фолбэк-провайдер. */
export async function completeJson<T>(input: {
  profile: LlmProfileName;
  messages: ChatMessage[];
  schema: ZodType<T>;
  signal?: AbortSignal;
}): Promise<JsonCompletion<T>> {
  const targets = configuredTargets(input.profile);
  if (targets.length === 0) throw new LlmNotConfiguredError();

  let lastError: unknown;
  for (const target of targets) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const result = await completeText({
          profile: input.profile,
          messages: input.messages,
          json: true,
          signal: input.signal,
          target,
        });
        return {
          data: input.schema.parse(JSON.parse(result.text)),
          usage: result.usage,
          costUsd: result.costUsd,
          model: result.model,
          provider: result.provider,
        };
      } catch (error) {
        lastError = error;
        if (isParseFailure(error) && attempt === 0) continue;
        break;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new LlmNotConfiguredError();
}
