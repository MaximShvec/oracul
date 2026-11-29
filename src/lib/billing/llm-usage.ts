import "server-only";
import { getDb } from "@/lib/db";
import { llmUsage } from "@/lib/db/schema";
import { logger } from "@/lib/log";
import { invalidateSpentToday } from "./spent";

export type LlmUsageKind =
  | "natal"
  | "compat"
  | "daily_sign"
  | "daily_personal"
  | "dream_symbols"
  | "memory"
  | "summary"
  | "safety";

export type LlmCost = {
  costUsd: number;
  model?: string;
  usage?: { tokensIn: number; tokensOut: number };
};

/** Записывает стоимость вызова вне чата. Ошибка записи не должна ломать ответ пользователю. */
export async function recordLlmCost(
  kind: LlmUsageKind,
  userId: string | null,
  cost: LlmCost,
): Promise<void> {
  if (!(cost.costUsd > 0)) return;
  try {
    await getDb()
      .insert(llmUsage)
      .values({
        userId,
        kind,
        model: cost.model ?? null,
        tokensIn: cost.usage?.tokensIn ?? null,
        tokensOut: cost.usage?.tokensOut ?? null,
        costUsd: cost.costUsd.toFixed(6),
      });
    invalidateSpentToday();
  } catch (error) {
    logger.error(
      { err: error instanceof Error ? error.name : "error", kind },
      "llm cost was not recorded",
    );
  }
}
