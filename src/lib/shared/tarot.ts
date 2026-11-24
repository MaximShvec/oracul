import { z } from "zod";

export const readingIdSchema = z.uuid();

export const spreadIds = ["one_card", "three_cards", "love", "celtic_cross"] as const;

export const spreadIdSchema = z.enum(spreadIds);

export type SpreadId = z.infer<typeof spreadIdSchema>;

export const drawRequestSchema = z.object({
  spread: spreadIdSchema,
  question: z.string().trim().max(300).optional(),
});

export type DrawRequest = z.infer<typeof drawRequestSchema>;

export const drawnCardSchema = z.object({
  cardId: z.string(),
  position: z.string(),
  positionName: z.string(),
  reversed: z.boolean(),
  name: z.string(),
});

export type DrawnCardView = z.infer<typeof drawnCardSchema>;

export const drawnReadingSchema = z.object({
  readingId: z.uuid(),
  spread: spreadIdSchema,
  question: z.string().nullable(),
  cards: z.array(drawnCardSchema).min(1),
});

export type DrawnReading = z.infer<typeof drawnReadingSchema>;

export const readingListItemSchema = drawnReadingSchema.extend({
  createdAt: z.string(),
});

export type ReadingListItem = z.infer<typeof readingListItemSchema>;

export function tarotFacePath(cardId: string, scale: 1 | 2 = 1): string {
  return scale === 2 ? `tarot/v1/${cardId}@2x.webp` : `tarot/v1/${cardId}.webp`;
}

export function tarotBackPath(scale: 1 | 2 = 1): string {
  return scale === 2 ? "tarot/v1/back@2x.webp" : "tarot/v1/back.webp";
}
