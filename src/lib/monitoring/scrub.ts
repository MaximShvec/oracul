import type { ErrorEvent } from "@sentry/nextjs";

const SENSITIVE_HEADERS = new Set(["cookie", "authorization", "x-forwarded-for", "x-real-ip"]);

/** Убирает из события тело запроса, cookie и IP: переписка и данные рождения в Sentry не попадают. */
export function scrubSentryEvent<T extends ErrorEvent>(event: T): T {
  const request = event.request;
  if (request) {
    delete request.data;
    delete request.cookies;
    delete request.query_string;
    if (request.headers) {
      for (const name of Object.keys(request.headers)) {
        if (SENSITIVE_HEADERS.has(name.toLowerCase())) delete request.headers[name];
      }
    }
  }
  if (event.user) {
    event.user = event.user.id ? { id: event.user.id } : {};
  }
  return event;
}
