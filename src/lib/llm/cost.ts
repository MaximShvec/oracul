import { priceFor, type ModelPrice } from "./config";

export type TokenUsage = {
  tokensIn: number;
  tokensOut: number;
  cacheHitTokens: number;
};

export function costUsd(usage: TokenUsage, price: ModelPrice): number {
  const miss = Math.max(0, usage.tokensIn - usage.cacheHitTokens);
  const dollars =
    (usage.cacheHitTokens * price.cachedInputPerM +
      miss * price.inputPerM +
      usage.tokensOut * price.outputPerM) /
    1_000_000;
  return Math.round(dollars * 1e8) / 1e8;
}

type RawUsage = {
  prompt_tokens?: number;
  completion_tokens?: number;
  prompt_cache_hit_tokens?: number;
};

export function usageFromApi(
  raw: RawUsage | undefined,
  model: string,
): TokenUsage & { costUsd: number } {
  const usage: TokenUsage = {
    tokensIn: raw?.prompt_tokens ?? 0,
    tokensOut: raw?.completion_tokens ?? 0,
    cacheHitTokens: Math.min(raw?.prompt_cache_hit_tokens ?? 0, raw?.prompt_tokens ?? 0),
  };
  return { ...usage, costUsd: costUsd(usage, priceFor(model)) };
}
