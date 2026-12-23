import "server-only";
import { and, gte, lt, sql } from "drizzle-orm";
import { rateLimiter } from "@/lib/api/rate-limit";
import { getDb } from "@/lib/db";
import { dailyUsage, llmUsage, messages } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env.server";
import { logger } from "@/lib/log";
import { INSUFFICIENT_FUNDS } from "@/lib/shared/velas";
import { budgetLevel } from "./budget";
import { recordLimitEvent } from "./limit-events";
import { spentTodayUsd } from "./spent";
import { canAfford, credit, debit, readWallet } from "./wallet";

export { spentTodayUsd };

export type SpendKind = "message" | "tarot" | "chart" | "compat" | "voice";

export type WalletState =
  | { enabled: false }
  | { enabled: true; balance: number; dailyNorm: number; resetsAt: string };

/** Цена действия в velas. ref делает списание одноразовым: повтор с тем же ref бесплатен. */
export type Charge = { cost: number; ref: string };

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

const velasMessage = "As velas de hoje se apagaram. Amanhã elas voltam.";

/** Прерванный клиентом ответ короче этого (около 50 токенов) не списывается. */
const MIN_CHARGED_CHARS = 200;

export function chargeableLength(text: string): boolean {
  return text.trim().length >= MIN_CHARGED_CHARS;
}

export function refusalStatus(code: string): 402 | 429 {
  return code === INSUFFICIENT_FUNDS ? 402 : 429;
}

function limited(userId: string): boolean {
  const env = getServerEnv();
  return env.LIMITS_ENABLED && !env.LIMITS_ALLOWLIST.includes(userId);
}

function walletOptions() {
  return { dailyNorm: getServerEnv().VELAS_DAILY };
}

// Velas действуют при LIMITS_ENABLED=true. Защита от злоупотреблений — в обоих режимах.
export const billing = {
  /** Только баланс, без rate limit: для действий, которые сами LLM не вызывают. */
  async hasFunds(
    userId: string,
    charge: { cost: number; ref?: string },
  ): Promise<BillingDecision> {
    if (charge.cost <= 0 || !limited(userId)) return { ok: true };
    if (await canAfford(userId, charge, walletOptions())) return { ok: true };
    void recordLimitEvent("velas", userId);
    return { ok: false, code: INSUFFICIENT_FUNDS, message: velasMessage };
  },

  async canSpend(
    userId: string,
    kind: SpendKind,
    charge?: Charge,
  ): Promise<BillingDecision> {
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
    return charge ? billing.hasFunds(userId, charge) : { ok: true };
  },

  /** Учёт действия и списание velas. Возвращает остаток или null, если лимита нет. */
  async spend(
    userId: string,
    kind: SpendKind,
    costUsd: number,
    charge?: Charge,
  ): Promise<number | null> {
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
    if (!charge || charge.cost <= 0 || !limited(userId)) return null;
    try {
      const result = await debit(userId, { ...charge, reason: kind }, walletOptions());
      // Параллельные запросы прошли проверку вместе, а velas хватило не всем.
      if (!result.ok) logger.warn({ kind }, "velas ran out before the charge");
      return result.balance;
    } catch (error) {
      // Ответ уже у пользователя: сбой списания не должен превращать его в ошибку.
      logger.error(
        { err: error instanceof Error ? error.name : "error", kind },
        "velas were not charged",
      );
      return null;
    }
  },

  async credit(
    userId: string,
    amount: number,
    reason: string,
    ref: string,
  ): Promise<number> {
    return credit(userId, amount, reason, ref, walletOptions());
  },

  async wallet(userId: string): Promise<WalletState> {
    if (!limited(userId)) return { enabled: false };
    const options = walletOptions();
    const { balance, resetsAt } = await readWallet(userId, options);
    return {
      enabled: true,
      balance,
      dailyNorm: options.dailyNorm,
      resetsAt: resetsAt.toISOString(),
    };
  },
};
