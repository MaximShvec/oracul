import { z } from "zod";
import { sunSigns } from "./sun-sign";

export const DAILY_DEFAULT_TZ = "America/Sao_Paulo";

export const dailyViewSchema = z.object({
  date: z.string(),
  sign: z.enum(sunSigns).nullable(),
  signText: z.string().nullable(),
  personal: z.string().nullable(),
  personalStatus: z.enum(["ready", "needs_birth", "unavailable"]),
});

export type DailyView = z.infer<typeof dailyViewSchema>;

/** Календарная дата `YYYY-MM-DD` в часовом поясе пользователя. Неизвестный пояс → Бразилия. */
export function localDate(now: Date, timeZone: string | null | undefined): string {
  const format = (zone: string) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  try {
    return format(timeZone || DAILY_DEFAULT_TZ);
  } catch {
    return format(DAILY_DEFAULT_TZ);
  }
}

export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
