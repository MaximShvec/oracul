import "server-only";
import { and, gte, lt, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { llmUsage, messages } from "@/lib/db/schema";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

let cached: { day: string; at: number; value: number } | null = null;

export function invalidateSpentToday(): void {
  cached = null;
}

/** Postgres без таблицы llm_usage (миграция ещё не применена) считает только чат. */
function isMissingTable(error: unknown): boolean {
  const code = (error as { code?: string; cause?: { code?: string } } | null) ?? null;
  return code?.code === "42P01" || code?.cause?.code === "42P01";
}

async function sumSince(start: Date, end?: Date): Promise<number> {
  const db = getDb();
  const range = (column: typeof messages.createdAt | typeof llmUsage.createdAt) =>
    end ? and(gte(column, start), lt(column, end)) : gte(column, start);
  const chat = await db
    .select({ total: sql<string>`coalesce(sum(${messages.costUsd}), 0)` })
    .from(messages)
    .where(range(messages.createdAt));
  let other = 0;
  try {
    const rows = await db
      .select({ total: sql<string>`coalesce(sum(${llmUsage.costUsd}), 0)` })
      .from(llmUsage)
      .where(range(llmUsage.createdAt));
    other = Number(rows[0]?.total ?? 0);
  } catch (error) {
    if (!isMissingTable(error)) throw error;
  }
  return Number(chat[0]?.total ?? 0) + other;
}

// Сумма за день пересчитывается не чаще раза в 30 секунд: без кэша каждый запрос
// сканировал бы таблицы расходов за сутки.
export async function spentTodayUsd(): Promise<number> {
  const day = today();
  if (cached && cached.day === day && Date.now() - cached.at < 30_000)
    return cached.value;
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const value = await sumSince(start);
  cached = { day, at: Date.now(), value };
  return value;
}
