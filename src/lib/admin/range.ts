const DAY_MS = 86_400_000;
export const MAX_RANGE_DAYS = 90;
export const DEFAULT_RANGE_DAYS = 14;

const isoDay = /^\d{4}-\d{2}-\d{2}$/;

export type DateRange = { from: string; to: string };

function validDay(value: string | null | undefined): value is string {
  if (!value || !isoDay.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value);
}

function shift(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** Диапазон дат UTC включительно: по умолчанию последние 14 дней, не больше 90. */
export function parseRange(
  from: string | null | undefined,
  to: string | null | undefined,
  now = new Date(),
): DateRange {
  const today = now.toISOString().slice(0, 10);
  let end = validDay(to) ? to : today;
  if (end > today) end = today;
  let start = validDay(from) ? from : shift(end, -(DEFAULT_RANGE_DAYS - 1));
  if (start > end) start = end;
  const earliest = shift(end, -(MAX_RANGE_DAYS - 1));
  if (start < earliest) start = earliest;
  return { from: start, to: end };
}

export function daysIn(range: DateRange): string[] {
  const days: string[] = [];
  for (let day = range.from; day <= range.to; day = shift(day, 1)) days.push(day);
  return days;
}

export function rangeBounds(range: DateRange): { start: Date; end: Date } {
  const start = new Date(`${range.from}T00:00:00.000Z`);
  return { start, end: new Date(Date.parse(`${range.to}T00:00:00.000Z`) + DAY_MS) };
}
