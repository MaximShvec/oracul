import { DateTime } from "luxon";

export type ResolvedTime = {
  utc: Date;
  warning: "gap" | "ambiguous" | null;
};

/**
 * Местное гражданское время → UTC по правилам tzdb.
 * Двойной час: более ранний момент. Несуществующий час: смещение, которое действовало до разрыва.
 */
export function resolveLocalTime(input: {
  date: string;
  time: string;
  timeZone: string;
}): ResolvedTime {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.date);
  const clock = /^(\d{2}):(\d{2})$/.exec(input.time);
  if (!date || !clock) throw new Error("invalid birth date or time");
  const year = Number(date[1]);
  const month = Number(date[2]);
  const day = Number(date[3]);
  const hour = Number(clock[1]);
  const minute = Number(clock[2]);
  if (hour > 23 || minute > 59) throw new Error("invalid birth date or time");

  const local = DateTime.fromObject(
    { year, month, day, hour, minute, second: 0, millisecond: 0 },
    { zone: input.timeZone },
  );
  if (!local.isValid) {
    throw new Error(
      local.invalidReason === "unsupported zone"
        ? "unknown time zone"
        : "invalid birth date or time",
    );
  }

  const options = local.getPossibleOffsets();
  if (options.length > 1) {
    const earliest = options.reduce((best, item) =>
      item.toMillis() < best.toMillis() ? item : best,
    );
    return { utc: new Date(earliest.toMillis()), warning: "ambiguous" };
  }

  const matchesWall =
    local.year === year &&
    local.month === month &&
    local.day === day &&
    local.hour === hour &&
    local.minute === minute;
  return {
    utc: new Date(local.toMillis()),
    warning: matchesWall ? null : "gap",
  };
}
