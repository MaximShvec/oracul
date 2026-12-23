const DAY_MS = 24 * 60 * 60 * 1000;
export const OFFER_PAUSE_DAYS = 3;
export const OFFER_ACTIVE_DAYS = 3;

const DISMISSED_KEY = "oracul-account-dismissed";
const ACTIVE_KEY = "oracul-active-days";

export type ActiveDays = { last: string; count: number };

/** Отказ помним три дня: чаще не предлагаем. */
export function offerPaused(dismissedAt: number | null, now: number): boolean {
  return dismissedAt !== null && now - dismissedAt < OFFER_PAUSE_DAYS * DAY_MS;
}

export function nextActiveDays(current: ActiveDays | null, today: string): ActiveDays {
  if (!current) return { last: today, count: 1 };
  if (current.last === today) return current;
  return { last: today, count: current.count + 1 };
}

// localStorage бывает закрыт (приватный режим): тогда считаем, что данных нет.
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Предложение просто не запомнится.
  }
}

export function readOfferDismissedAt(): number | null {
  const raw = read(DISMISSED_KEY);
  const value = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function writeOfferDismissedAt(now: number): void {
  write(DISMISSED_KEY, String(now));
}

/** Отмечает сегодняшний день и возвращает, сколько разных дней человек был в приложении. */
export function bumpActiveDays(today: string): number {
  let current: ActiveDays | null = null;
  try {
    const parsed = JSON.parse(read(ACTIVE_KEY) ?? "null") as Partial<ActiveDays> | null;
    if (typeof parsed?.last === "string" && Number.isInteger(parsed.count)) {
      current = { last: parsed.last, count: Number(parsed.count) };
    }
  } catch {
    // Повреждённая запись: начинаем счёт заново.
  }
  const next = nextActiveDays(current, today);
  if (next !== current) write(ACTIVE_KEY, JSON.stringify(next));
  return next.count;
}

/** Встроенные браузеры соцсетей: Google отказывает им во входе (disallowed_useragent). */
export function googleBlockedIn(userAgent: string): boolean {
  return /FBAN|FBAV|Instagram|musical_ly|BytedanceWebview|TikTok|Kwai|Line\/|; wv\)/i.test(
    userAgent,
  );
}
