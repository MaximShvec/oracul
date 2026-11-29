import type { Engagement } from "./install-policy";

const ENGAGEMENT_KEY = "oracul-engagement";
const DISMISSED_KEY = "oracul-install-dismissed";
const INSTALLED_KEY = "oracul-installed";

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
    // нечего делать: приглашение просто не запомнится
  }
}

export function readEngagement(): Engagement {
  const raw = read(ENGAGEMENT_KEY);
  if (!raw) return { messages: 0, spreads: 0 };
  try {
    const parsed = JSON.parse(raw) as Partial<Engagement>;
    return {
      messages: Number.isFinite(parsed.messages) ? Number(parsed.messages) : 0,
      spreads: Number.isFinite(parsed.spreads) ? Number(parsed.spreads) : 0,
    };
  } catch {
    return { messages: 0, spreads: 0 };
  }
}

export function bumpEngagement(kind: keyof Engagement): Engagement {
  const next = readEngagement();
  next[kind] += 1;
  write(ENGAGEMENT_KEY, JSON.stringify(next));
  return next;
}

export function readDismissedAt(): number | null {
  const raw = read(DISMISSED_KEY);
  const value = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function writeDismissedAt(now: number): void {
  write(DISMISSED_KEY, String(now));
}

export function readInstalled(): boolean {
  return read(INSTALLED_KEY) === "1";
}

export function writeInstalled(): void {
  write(INSTALLED_KEY, "1");
}
