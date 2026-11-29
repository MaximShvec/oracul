import type { Locale } from "@/i18n";
import en from "../../../messages/en.json";
import es from "../../../messages/es.json";
import ptBR from "../../../messages/pt-BR.json";

const catalogs: Record<Locale, unknown> = { "pt-BR": ptBR, es, en };

/** Строка из каталога сообщений по точечному пути; для серверных карточек вне next-intl. */
export function messageText(locale: Locale, path: string): string {
  let node: unknown = catalogs[locale] ?? catalogs["pt-BR"];
  for (const part of path.split(".")) {
    if (!node || typeof node !== "object") return path;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : path;
}
