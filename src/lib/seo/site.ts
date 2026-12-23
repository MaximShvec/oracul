const fallbackUrl = "http://localhost:3000";

/** Канонический адрес сайта. Домен задаёт только NEXT_PUBLIC_APP_URL. */
export function siteUrl(path = "/"): string {
  return new URL(path, process.env.NEXT_PUBLIC_APP_URL || fallbackUrl).toString();
}

/** Публичные страницы для sitemap. Экраны приложения закрыты noindex и сюда не входят. */
export const indexablePaths = [
  "/",
  "/legal/termos-de-uso",
  "/legal/politica-de-privacidade",
  "/legal/aviso-de-entretenimento",
  "/delete-account",
] as const;

/** `/tarot` и `/sonhos` заняты экранами приложения (noindex), поэтому у справочников свои адреса. */
export const cardsHub = "/cartas-de-tarot";
export const dreamsHub = "/significado-dos-sonhos";
