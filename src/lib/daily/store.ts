import "server-only";
import { and, eq, like, ne } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { dailyMessages, natalInterpretations } from "@/lib/db/schema";

const PERSONAL_PREFIX = "daily:";

export async function readSignText(
  date: string,
  sign: string,
  locale: string,
): Promise<string | null> {
  const rows = await getDb()
    .select({ content: dailyMessages.content })
    .from(dailyMessages)
    .where(
      and(
        eq(dailyMessages.date, date),
        eq(dailyMessages.sign, sign),
        eq(dailyMessages.locale, locale),
      ),
    )
    .limit(1);
  return rows[0]?.content ?? null;
}

/** Первая запись побеждает: параллельный запуск не перезаписывает готовый текст. */
export async function saveSignText(input: {
  date: string;
  sign: string;
  locale: string;
  content: string;
}): Promise<void> {
  await getDb().insert(dailyMessages).values(input).onConflictDoNothing();
}

// Личное послание кэшируется в natal_interpretations с секцией `daily:<дата>`:
// карта сменилась → loadNatalChart стирает кэш вместе с остальными толкованиями.
export async function readPersonal(input: {
  userId: string;
  date: string;
  locale: string;
  characterId: string;
}): Promise<string | null> {
  const rows = await getDb()
    .select({ content: natalInterpretations.content })
    .from(natalInterpretations)
    .where(
      and(
        eq(natalInterpretations.userId, input.userId),
        eq(natalInterpretations.section, `${PERSONAL_PREFIX}${input.date}`),
        eq(natalInterpretations.locale, input.locale),
        eq(natalInterpretations.characterId, input.characterId),
      ),
    )
    .limit(1);
  return rows[0]?.content ?? null;
}

export async function savePersonal(input: {
  userId: string;
  date: string;
  locale: string;
  characterId: string;
  content: string;
}): Promise<void> {
  const db = getDb();
  const section = `${PERSONAL_PREFIX}${input.date}`;
  await db
    .insert(natalInterpretations)
    .values({
      userId: input.userId,
      section,
      locale: input.locale,
      characterId: input.characterId,
      content: input.content,
    })
    .onConflictDoNothing();
  await db
    .delete(natalInterpretations)
    .where(
      and(
        eq(natalInterpretations.userId, input.userId),
        like(natalInterpretations.section, `${PERSONAL_PREFIX}%`),
        ne(natalInterpretations.section, section),
      ),
    );
}
