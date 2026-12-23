// События из раздела 9 ТЗ. Платёжные события второго этапа добавятся вместе с оплатой.
export const analyticsEvents = [
  "onboarding_started",
  "age_confirmed",
  "character_selected",
  "birth_data_entered",
  "first_message_sent",
  "quick_action_tapped",
  "tarot_drawn",
  "dream_logged",
  "natal_viewed",
  "limit_reached",
  "rewarded_offered",
  "rewarded_completed",
  "interstitial_shown",
  "voice_played",
  "share_created",
  "push_opened",
  "safety_triggered",
  "pwa_prompt_shown",
  "pwa_installed",
  "account_saved",
] as const;

export type AnalyticsEvent = (typeof analyticsEvents)[number];

export type EventProps = Record<string, string | number | boolean | null | undefined>;

// Тексты переписки, данные рождения и почту в аналитику не отправляем ни при каких условиях.
const FORBIDDEN_KEY =
  /message|text|content|prompt|birth|email|place|city|name|date|time/i;
const MAX_STRING = 40;

/** Оставляет только короткие безопасные значения и отбрасывает ключи, похожие на персональные данные. */
export function sanitizeProps(
  props: EventProps | undefined,
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  if (!props) return clean;
  for (const [key, value] of Object.entries(props)) {
    if (FORBIDDEN_KEY.test(key)) continue;
    if (typeof value === "string") {
      if (value.length <= MAX_STRING) clean[key] = value;
    } else if (typeof value === "number") {
      if (Number.isFinite(value)) clean[key] = value;
    } else if (typeof value === "boolean") {
      clean[key] = value;
    }
  }
  return clean;
}
