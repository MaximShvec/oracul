import type { PostHog } from "posthog-js";
import { consentCookie, parseConsent, type Consent } from "./consent";
import { posthogKey } from "./config";
import { sanitizeProps, type AnalyticsEvent, type EventProps } from "./events";

export type PersonProps = {
  locale: string;
  character: string | null;
  sign: string | null;
  gender: string | null;
  is_pwa: boolean;
};

// undefined: сохранённый ответ ещё не прочитан, null: человек не отвечал.
let consent: Consent | null | undefined;
let instance: Promise<PostHog> | null = null;
let ready: Pick<PostHog, "isFeatureEnabled"> | null = null;
const listeners = new Set<() => void>();
// Пока человек не ответил на баннер, события ждут в памяти: ничего не уходит без согласия.
const pending: {
  event: AnalyticsEvent;
  props: Record<string, string | number | boolean>;
}[] = [];
const PENDING_MAX = 50;

function notify() {
  for (const listener of listeners) listener();
}

/** Подписка на готовность PostHog (флаги, смена согласия). */
export function subscribeAnalytics(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function load(): Promise<PostHog> {
  instance ??= import("posthog-js").then(({ default: posthog }) => {
    posthog.init(posthogKey, {
      // Запросы идут через наш origin (rewrites в next.config.ts): блокировщики их не режут.
      api_host: "/ingest",
      ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: "history_change",
      autocapture: false,
      disable_session_recording: true,
      persistence: "localStorage+cookie",
      loaded: (posthog) => {
        ready = posthog;
        posthog.onFeatureFlags(() => notify());
        notify();
      },
    });
    return posthog;
  });
  return instance;
}

/** Применяет выбор пользователя: без «granted» PostHog даже не загружается. */
export function applyConsent(value: Consent | null): void {
  consent = value;
  if (!posthogKey) return;
  if (value === "granted") {
    void load().then((posthog) => {
      posthog.opt_in_capturing();
      for (const item of pending.splice(0)) posthog.capture(item.event, item.props);
      notify();
    });
  } else if (value === "denied") {
    pending.length = 0;
    if (instance) void instance.then((posthog) => posthog.opt_out_capturing());
  }
  notify();
}

export function readStoredConsent(): Consent | null {
  return parseConsent(document.cookie);
}

export function getConsent(): Consent | null | undefined {
  return consent;
}

/** Выбор пользователя из баннера или настроек профиля; хранится в cookie на год. */
export function setConsent(value: Consent): void {
  document.cookie = consentCookie(value);
  applyConsent(value);
}

export function analyticsEnabled(): boolean {
  return Boolean(posthogKey) && consent === "granted";
}

export function track(event: AnalyticsEvent, props?: EventProps): void {
  const clean = sanitizeProps(props);
  if (process.env.NODE_ENV !== "production") console.debug("[analytics]", event, clean);
  if (!posthogKey || consent === "denied") return;
  if (!consent) {
    if (pending.length < PENDING_MAX) pending.push({ event, props: clean });
    return;
  }
  void load().then((posthog) => posthog.capture(event, clean));
}

const ONCE_PREFIX = "oracul-once-";

/** Событие, которое нужно отправить один раз на устройство (first_message_sent). */
export function trackOnce(event: AnalyticsEvent, props?: EventProps): void {
  try {
    if (window.localStorage.getItem(ONCE_PREFIX + event)) return;
    window.localStorage.setItem(ONCE_PREFIX + event, "1");
  } catch {
    // Хранилище закрыто: лучше продублировать событие, чем потерять.
  }
  track(event, props);
}

export function identify(userId: string, person: PersonProps): void {
  if (!analyticsEnabled()) return;
  void load().then((posthog) => posthog.identify(userId, person));
}

export function reset(): void {
  if (instance) void instance.then((posthog) => posthog.reset());
}

/** Значение флага PostHog; без согласия или ключа всегда false. */
export function isFlagOn(name: string): boolean {
  if (!analyticsEnabled() || !ready) return false;
  return Boolean(ready.isFeatureEnabled(name));
}
