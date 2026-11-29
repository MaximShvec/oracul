// Публичные значения: вшиваются в бандл при сборке. Пустой ключ — аналитика выключена целиком.
export const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";
export const posthogHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
export const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN ?? "";

/** Адрес статики PostHog для reverse proxy: us.i.posthog.com → us-assets.i.posthog.com. */
export function posthogAssetsHost(host: string): string {
  return host.replace(/^(https:\/\/)(\w+)\.i\.posthog\.com/, "$1$2-assets.i.posthog.com");
}
