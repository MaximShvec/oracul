import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { SIGNS } from "@/lib/astro/angles";
import { getDb } from "@/lib/db";
import { dailyMessages } from "@/lib/db/schema";
import { logger } from "@/lib/log";
import type { Locale } from "@/i18n";
import { generateSignText } from "./generate";

// Произвольное число: общий ключ advisory lock для задачи «гороскопы дня».
const LOCK_KEY = 7_204_001;
const CONCURRENCY = 3;

export function validBearer(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false;
  const match = /^Bearer (.+)$/.exec(header);
  if (!match?.[1]) return false;
  const left = createHash("sha256").update(match[1]).digest();
  const right = createHash("sha256").update(secret).digest();
  return timingSafeEqual(left, right);
}

export type DailyCronResult =
  | { status: "busy" }
  | { status: "done"; date: string; created: number; skipped: number; failed: number };

/**
 * Заполняет daily_messages на дату. Повторный запуск пропускает готовые строки.
 * Блокировка транзакционная: пулер Supabase не гарантирует одно соединение между запросами,
 * а блокировка уровня сессии потерялась бы или осталась висеть.
 */
export async function runDailyCron(input: {
  date: string;
  locale: Locale;
  signal?: AbortSignal;
}): Promise<DailyCronResult> {
  return getDb().transaction(async (tx) => {
    const locked = await tx.execute(
      sql`select pg_try_advisory_xact_lock(${LOCK_KEY}) as locked`,
    );
    if (locked[0]?.locked !== true) return { status: "busy" } as const;

    const existing = await tx
      .select({ sign: dailyMessages.sign })
      .from(dailyMessages)
      .where(
        and(eq(dailyMessages.date, input.date), eq(dailyMessages.locale, input.locale)),
      );
    const have = new Set(existing.map((row) => row.sign));
    const missing = SIGNS.filter((sign) => !have.has(sign));

    let created = 0;
    let failed = 0;
    const queue = [...missing];
    const worker = async () => {
      for (let sign = queue.shift(); sign; sign = queue.shift()) {
        try {
          const content = await generateSignText({
            date: input.date,
            sign,
            locale: input.locale,
            signal: input.signal,
          });
          await tx
            .insert(dailyMessages)
            .values({ date: input.date, sign, locale: input.locale, content })
            .onConflictDoNothing();
          created += 1;
        } catch (error) {
          failed += 1;
          logger.error(
            { sign, err: error instanceof Error ? error.name : "error" },
            "daily horoscope failed",
          );
        }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));

    return {
      status: "done",
      date: input.date,
      created,
      skipped: SIGNS.length - missing.length,
      failed,
    } as const;
  });
}
