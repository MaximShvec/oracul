import { expect, it } from "vitest";
import { resolveLocale } from "./locale";

it("prefers the locale cookie", () => {
  expect(resolveLocale("es", "en-US,en;q=0.8")).toBe("es");
});

it("reads Accept-Language and falls back to Brazilian Portuguese", () => {
  expect(resolveLocale(undefined, "pt,en;q=0.5")).toBe("pt-BR");
  expect(resolveLocale(undefined, "es-MX,es;q=0.9")).toBe("es");
  expect(resolveLocale(undefined, "fr-FR,fr;q=0.8")).toBe("pt-BR");
  expect(resolveLocale(undefined, null)).toBe("pt-BR");
});
