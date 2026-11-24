import "server-only";
import { sql } from "drizzle-orm";
import { rateLimiter } from "@/lib/api/rate-limit";
import { getDb } from "@/lib/db";
import { dailyUsage, messages } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env.server";
import { logger } from "@/lib/log";
import { budgetLevel } from "./budget";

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

export async function spentTodayUsd(): Promise<number> {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const rows = await getDb()
    .select({ total: sql<string>`coalesce(sum(${messages.costUsd}), 0)` })
    .from(messages)
    .where(sql`${messages.createdAt} >= ${start}`);
  return Number(rows[0]?.total ?? 0);
}

const calm = "Calma, meu bem… as cartas precisam descansar um pouco.";
const budgetMessage = "As cartas descansam até a meia-noite. Volte um pouco mais tarde.";

// Velas не проверяются (LIMITS_ENABLED ждёт шаг 6.5). Защита от злоупотреблений действует всегда.
export const billing = {
  async canSpend(userId: string, kind: SpendKind): Promise<BillingDecision> {
    void kind;
    const env = getServerEnv();
    const minute = rateLimiter.take(
      `chat-min:${userId}`,
      env.CHAT_RATE_PER_MINUTE,
      60_000,
    );
    if (!minute.ok) return { ok: false, code: "rate_limited", message: calm };
    const day = rateLimiter.take(`chat-day:${userId}`, env.CHAT_RATE_PER_DAY, 86_400_000);
    if (!day.ok) return { ok: false, code: "rate_limited", message: calm };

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
