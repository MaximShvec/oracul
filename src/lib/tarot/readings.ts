import "server-only";
import { randomInt } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Locale } from "@/i18n";
import { billing } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { messages, profiles, tarotReadings } from "@/lib/db/schema";
import {
  drawnReadingSchema,
  readingListItemSchema,
  type DrawnReading,
  type ReadingListItem,
  type SpreadId,
} from "@/lib/shared/tarot";
import { cardById } from "./deck";
import { drawSpread, type DrawnSlot } from "./draw";
import { formatReading } from "./format";
import type { TarotCardId } from "./ids";
import { spreadById, textOf } from "./spreads";

const storedCardSchema = z.object({
  cardId: z.string(),
  position: z.string(),
  reversed: z.boolean(),
});

function asLocale(value: string | null | undefined): Locale {
  if (value === "es" || value === "en" || value === "pt-BR") return value;
  return "pt-BR";
}

async function localeOf(userId: string): Promise<Locale> {
  const rows = await getDb()
    .select({ locale: profiles.locale })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);
  return asLocale(rows[0]?.locale);
}

function asSlots(cards: unknown): DrawnSlot[] | null {
  const parsed = z.array(storedCardSchema).safeParse(cards);
  if (!parsed.success) return null;
  const slots: DrawnSlot[] = [];
  for (const card of parsed.data) {
    if (!cardById(card.cardId)) return null;
    slots.push({
      cardId: card.cardId as TarotCardId,
      position: card.position,
      reversed: card.reversed,
    });
  }
  return slots;
}

function viewOf(spreadId: SpreadId, slots: DrawnSlot[], locale: Locale) {
  const spread = spreadById(spreadId);
  if (!spread) return null;
  const cards = [];
  for (const slot of slots) {
    const card = cardById(slot.cardId);
    const position = spread.positions.find((item) => item.id === slot.position);
    if (!card || !position) return null;
    cards.push({
      cardId: slot.cardId,
      position: slot.position,
      positionName: textOf(position.name, locale),
      reversed: slot.reversed,
      name: textOf(card.names, locale),
    });
  }
  return cards;
}

export async function createReading(input: {
  userId: string;
  spread: SpreadId;
  question: string | null;
}): Promise<DrawnReading> {
  const locale = await localeOf(input.userId);
  const slots = drawSpread(
    input.spread,
    (max) => randomInt(max),
    () => randomInt(100) < 30,
  );
  const cards = viewOf(input.spread, slots, locale);
  if (!cards) throw new Error("drawn cards could not be named");
  const inserted = await getDb()
    .insert(tarotReadings)
    .values({
      userId: input.userId,
      spread: input.spread,
      question: input.question,
      cards: slots,
    })
    .returning({ id: tarotReadings.id });
  const id = inserted[0]?.id;
  if (!id) throw new Error("reading was not saved");
  await billing.spend(input.userId, "tarot", 0);
  return drawnReadingSchema.parse({
    readingId: id,
    spread: input.spread,
    question: input.question,
    cards,
  });
}

export async function listReadings(userId: string, limit: number): Promise<ReadingListItem[]> {
  const locale = await localeOf(userId);
  const rows = await getDb()
    .select()
    .from(tarotReadings)
    .where(eq(tarotReadings.userId, userId))
    .orderBy(desc(tarotReadings.createdAt))
    .limit(limit);
  const items: ReadingListItem[] = [];
  for (const row of rows) {
    const spread = spreadById(row.spread);
    const slots = asSlots(row.cards);
    if (!spread || !slots) continue;
    const cards = viewOf(spread.id, slots, locale);
    if (!cards) continue;
    const item = readingListItemSchema.safeParse({
      readingId: row.id,
      spread: spread.id,
      question: row.question,
      createdAt: row.createdAt.toISOString(),
      cards,
    });
    if (item.success) items.push(item.data);
  }
  return items;
}

export async function readingPrompt(userId: string, readingId: string) {
  const rows = await getDb()
    .select()
    .from(tarotReadings)
    .where(and(eq(tarotReadings.id, readingId), eq(tarotReadings.userId, userId)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  const spread = spreadById(row.spread);
  const slots = asSlots(row.cards);
  if (!spread || !slots) return null;
  const locale = await localeOf(userId);
  return {
    ...formatReading({
      spreadId: spread.id,
      question: row.question,
      cards: slots,
      locale,
    }),
    spreadId: spread.id,
    interpreted: row.messageId !== null,
  };
}

export async function attachReadingMessage(
  userId: string,
  readingId: string,
  messageId: string,
): Promise<void> {
  await getDb()
    .update(tarotReadings)
    .set({ messageId })
    .where(and(eq(tarotReadings.id, readingId), eq(tarotReadings.userId, userId)));
}

export type SharedReading = {
  spreadId: SpreadId;
  locale: Locale;
  cards: { cardId: string; name: string; reversed: boolean }[];
  /** Толкование персонажа, если оно уже сохранено. */
  text: string | null;
};

export async function readingForShare(
  userId: string,
  readingId: string,
): Promise<SharedReading | null> {
  const rows = await getDb()
    .select()
    .from(tarotReadings)
    .where(and(eq(tarotReadings.id, readingId), eq(tarotReadings.userId, userId)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  const spread = spreadById(row.spread);
  const slots = asSlots(row.cards);
  if (!spread || !slots) return null;
  const locale = await localeOf(userId);
  const cards = viewOf(spread.id, slots, locale);
  if (!cards) return null;
  let text: string | null = null;
  if (row.messageId) {
    const saved = await getDb()
      .select({ content: messages.content })
      .from(messages)
      .where(and(eq(messages.id, row.messageId), eq(messages.userId, userId)))
      .limit(1);
    text = saved[0]?.content ?? null;
  }
  return {
    spreadId: spread.id,
    locale,
    cards: cards.map((card) => ({
      cardId: card.cardId,
      name: card.name,
      reversed: card.reversed,
    })),
    text,
  };
}
