export const CONSENT_COOKIE = "oracul-consent";
const YEAR_SECONDS = 365 * 24 * 60 * 60;

export type Consent = "granted" | "denied";

/** Читает выбор пользователя из заголовка Cookie или document.cookie. */
export function parseConsent(cookieHeader: string | null | undefined): Consent | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name !== CONSENT_COOKIE) continue;
    const value = rest.join("=");
    if (value === "granted" || value === "denied") return value;
  }
  return null;
}

/** Cookie хранит только сам выбор; читают и браузер, и сервер (для серверных событий). */
export function consentCookie(value: Consent): string {
  return `${CONSENT_COOKIE}=${value}; Max-Age=${YEAR_SECONDS}; Path=/; SameSite=Lax`;
}
