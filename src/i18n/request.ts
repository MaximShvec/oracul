import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { resolveLocale } from "./locale";
import type { Locale } from "./index";

async function messages(locale: Locale) {
  switch (locale) {
    case "es":
      return (await import("../../messages/es.json")).default;
    case "en":
      return (await import("../../messages/en.json")).default;
    default:
      return (await import("../../messages/pt-BR.json")).default;
  }
}

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const locale = resolveLocale(
    cookieStore.get("oracul-locale")?.value,
    headerStore.get("accept-language"),
  );
  return { locale, messages: await messages(locale) };
});
