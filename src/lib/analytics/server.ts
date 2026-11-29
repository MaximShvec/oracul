import "server-only";
import { PostHog } from "posthog-node";
import { parseConsent } from "./consent";
import { sanitizeProps, type AnalyticsEvent, type EventProps } from "./events";
import { logger } from "@/lib/log";

let client: PostHog | null | undefined;

function getClient(): PostHog | null {
  if (client !== undefined) return client;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  client = key
    ? new PostHog(key, {
        host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
        flushAt: 1,
        flushInterval: 0,
      })
    : null;
  return client;
}

/** Согласие читаем из заголовка запроса заранее: после ответа cookies() уже недоступны. */
export function hasAnalyticsConsent(request: Request): boolean {
  return parseConsent(request.headers.get("cookie")) === "granted";
}

/**
 * Серверное событие (safety, лимиты). Уважает отказ пользователя от аналитики;
 * без ключа PostHog и без cookie согласия ничего не отправляет. Ошибки аналитики не ломают запрос.
 */
export async function trackServer(
  userId: string,
  event: AnalyticsEvent,
  props: EventProps | undefined,
  consent: boolean,
): Promise<void> {
  const posthog = getClient();
  if (!posthog || !consent) return;
  try {
    await posthog.captureImmediate({
      distinctId: userId,
      event,
      properties: sanitizeProps(props),
    });
  } catch (error) {
    logger.warn({ err: error }, "posthog capture failed");
  }
}
