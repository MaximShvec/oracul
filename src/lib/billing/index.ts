import "server-only";
import { and, gte, lt, sql } from "drizzle-orm";
import { rateLimiter } from "@/lib/api/rate-limit";
import { getDb } from "@/lib/db";
import { dailyUsage, llmUsage, messages } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env.server";
import { logger } from "@/lib/log";
import { budgetLevel } from "./budget";
import { recordLimitEvent } from "./limit-events";
import { spentTodayUsd } from "./spent";

export { spentTodayUsd };

export type SpendKind = "message" | "tarot" | "chart" | "compat" | "voice";

export type BillingDecision = { ok: true } | { ok: false; code: string; message: string };

const columns: Record<SpendKind, "messages" | "tarot" | "chart" | "compat" | "voice"> = {
  message: "messages",
  tarot: "tarot",
  chart: "chart",
  compat: "compat",
  voice: "voice",
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Стоимость LLM по пользователям за сутки UTC (чат и остальные вызовы), от дорогих к дешёвым. */
export async function costByUser(
  day = today(),
): Promise<{ userId: string; costUsd: number }[]> {
  const start = new Date(`${day}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 86_400_000);
  const db = getDb();
  const chat = await db
    .select({
      userId: messages.userId,
      total: sql<string>`coalesce(sum(${messages.costUsd}), 0)`,
    })
    .from(messages)
    .where(and(gte(messages.createdAt, start), lt(messages.createdAt, end)))
    .groupBy(messages.userId);
  const other = await db
    .select({
      userId: llmUsage.userId,
      total: sql<string>`coalesce(sum(${llmUsage.costUsd}), 0)`,
    })
    .from(llmUsage)
    .where(and(gte(llmUsage.createdAt, start), lt(llmUsage.createdAt, end)))
    .groupBy(llmUsage.userId);
  const totals = new Map<string, number>();
  for (const row of [...chat, ...other]) {
    if (!row.userId) continue;
    totals.set(row.userId, (totals.get(row.userId) ?? 0) + Number(row.total));
  }
  return [...totals.entries()]
    .map(([userId, costUsd]) => ({ userId, costUsd }))
    .sort((left, right) => right.costUsd - left.costUsd);
}

const calm = "Calma, meu bem… as cartas precisam descansar um pouco.";
const budgetMessage = "As cartas descansam até a meia-noite. Volte um pouco mais tarde.";

// Velas не проверяются (LIMITS_ENABLED ждёт шаг 6.6). Защита от злоупотреблений действует всегда.
export const billing = {
  async canSpend(userId: string, kind: SpendKind): Promise<BillingDecision> {
    void kind;
    const env = getServerEnv();
    const minute = rateLimiter.take(
      `chat-min:${userId}`,
      env.CHAT_RATE_PER_MINUTE,
      60_000,
    );
    if (!minute.ok) {
      void recordLimitEvent("rate_minute", userId);
      return { ok: false, code: "rate_limited", message: calm };
    }
    const day = rateLimiter.take(`chat-day:${userId}`, env.CHAT_RATE_PER_DAY, 86_400_000);
    if (!day.ok) {
      void recordLimitEvent("rate_day", userId);
      return { ok: false, code: "rate_limited", message: calm };
    }

    const spent = await spentTodayUsd();
    const level = budgetLevel(spent, env.LLM_DAILY_BUDGET_USD);
    if (level === "warn") {
      logger.warn(
        { spent, budget: env.LLM_DAILY_BUDGET_USD },
        "llm daily budget reached 80%",
      );
    }
    if (level === "stop") {
      logger.error(
        { spent, budget: env.LLM_DAILY_BUDGET_USD },
        "llm daily budget exhausted",
      );
      void recordLimitEvent("budget", userId);
      return { ok: false, code: "budget_exhausted", message: budgetMessage };
    }
    return { ok: true };
  },

  async spend(userId: string, kind: SpendKind, costUsd: number): Promise<void> {
    void costUsd;
    const column = columns[kind];
    const date = today();
    await getDb()
      .insert(dailyUsage)
      .values({ userId, date, [column]: 1 })
      .onConflictDoUpdate({
        target: [dailyUsage.userId, dailyUsage.date],
        set: { [column]: sql`${dailyUsage[column]} + 1` },
      });
  },
};
