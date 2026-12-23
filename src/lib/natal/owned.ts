import "server-only";
import { and, eq, like, not } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { natalInterpretations, profiles } from "@/lib/db/schema";
import { readingKey } from "@/lib/shared/velas";

/** Сохранённые толкования карты и пар на языке пользователя: открыть их снова бесплатно. */
export async function ownedReadings(userId: string): Promise<string[]> {
  const rows = await getDb()
    .select({
      section: natalInterpretations.section,
      characterId: natalInterpretations.characterId,
    })
    .from(natalInterpretations)
    .innerJoin(profiles, eq(profiles.id, natalInterpretations.userId))
    .where(
      and(
        eq(natalInterpretations.userId, userId),
        eq(natalInterpretations.locale, profiles.locale),
        not(like(natalInterpretations.section, "daily:%")),
      ),
    );
  return rows.map(({ section, characterId }) =>
    // `compat:<партнёр>:<хэш>` → `compat:<партнёр>`
    readingKey(section.split(":").slice(0, 2).join(":"), characterId),
  );
}
