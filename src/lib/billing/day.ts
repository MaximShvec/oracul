import { DateTime, IANAZone } from "luxon";
import { DAILY_DEFAULT_TZ } from "@/lib/shared/daily";

/** Ближайшая полночь в часовом поясе пользователя. Неизвестный пояс → Бразилия. */
export function nextMidnight(now: Date, timeZone: string | null | undefined): Date {
  const zone = timeZone && IANAZone.isValidZone(timeZone) ? timeZone : DAILY_DEFAULT_TZ;
  return DateTime.fromJSDate(now, { zone }).plus({ days: 1 }).startOf("day").toJSDate();
}
