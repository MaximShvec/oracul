import "server-only";
import { getDb } from "@/lib/db";
import { limitEvents } from "@/lib/db/schema";
import { logger } from "@/lib/log";

export type LimitKind = "rate_minute" | "rate_day" | "budget" | "velas";

/** Срабатывание защиты для дашборда. Ошибка записи не должна влиять на ответ пользователю. */
export async function recordLimitEvent(kind: LimitKind, userId: string): Promise<void> {
  try {
    await getDb().insert(limitEvents).values({ kind, userId });
  } catch (error) {
    logger.error(
      { err: error instanceof Error ? error.name : "error", kind },
      "limit event was not recorded",
    );
  }
}
