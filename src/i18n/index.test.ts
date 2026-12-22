import { expect, it } from "vitest";
import { locales, t } from "./index";

it("uses Brazilian Portuguese by default", () => {
  expect(t("home.lead")).toBe(
    "Tarô, sonhos e mapa astral em uma conversa com quem sabe ouvir.",
  );
});

it("has a title in every locale", () => {
  for (const locale of locales) {
    expect(t("home.title", locale)).toBe("Oracul");
    expect(t("home.lead", locale).length).toBeGreaterThan(0);
  }
});
