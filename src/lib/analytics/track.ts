export type AnalyticsEvent = "pwa_prompt_shown" | "pwa_installed";

export type EventProps = Record<string, string | number | boolean>;

// Заглушка до шага 5.3: там сюда подключается PostHog. Тексты переписки и данные рождения не передаём.
export function track(event: AnalyticsEvent, props?: EventProps): void {
  if (process.env.NODE_ENV !== "production") {
    console.debug("[analytics]", event, props ?? {});
  }
}
