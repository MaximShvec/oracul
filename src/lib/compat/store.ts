import "server-only";
import { and, eq, like, ne } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { natalInterpretations } from "@/lib/db/schema";

type CompatKey = {
  userId: string;
  partnerId: string;
  /** Хэш данных пары: сменилась дата или имя — толкование пишется заново. */
  dataHash: string;
  locale: string;
  characterId: string;
};

// Толкование пары лежит в natal_interpretations с секцией `compat:<партнёр>:<хэш>`:
// повторное открытие той же пары не списывает velas и не вызывает LLM.
const prefix = (partnerId: string) => `compat:${partnerId}:`;
const sectionOf = (key: CompatKey) => `${prefix(key.partnerId)}${key.dataHash}`;

export async function readCompat(key: CompatKey): Promise<string | null> {
  const rows = await getDb()
    .select({ content: natalInterpretations.content })
    .from(natalInterpretations)
    .where(
      and(
        eq(natalInterpretations.userId, key.userId),
        eq(natalInterpretations.section, sectionOf(key)),
        eq(natalInterpretations.locale, key.locale),
        eq(natalInterpretations.characterId, key.characterId),
      ),
    )
    .limit(1);
  return rows[0]?.content ?? null;
}

export async function saveCompat(input: CompatKey & { content: string }): Promise<void> {
  const db = getDb();
  const section = sectionOf(input);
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
        like(natalInterpretations.section, `${prefix(input.partnerId)}%`),
        ne(natalInterpretations.section, section),
      ),
    );
}

export async function deleteCompat(userId: string, partnerId: string): Promise<void> {
  await getDb()
    .delete(natalInterpretations)
    .where(
      and(
        eq(natalInterpretations.userId, userId),
        like(natalInterpretations.section, `${prefix(partnerId)}%`),
      ),
    );
}
