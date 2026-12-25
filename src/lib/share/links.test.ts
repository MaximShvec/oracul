import { describe, expect, it } from "vitest";
import { shareLink, shareTargets } from "./links";

const text = "Minha mensagem do dia & mais";
const url = "https://oracul.my";

describe("shareLink", () => {
  it("кодирует текст: амперсанд не обрывает параметр", () => {
    expect(new URL(shareLink("whatsapp", text, url)).searchParams.get("text")).toBe(
      `${text} ${url}`,
    );
    for (const target of ["telegram", "x"] as const) {
      const params = new URL(shareLink(target, text, url)).searchParams;
      expect(params.get("text")).toBe(text);
      expect(params.get("url")).toBe(url);
    }
  });

  it("каждая ссылка ведёт на https и содержит адрес сайта", () => {
    for (const target of shareTargets) {
      const link = shareLink(target, text, url);
      expect(link.startsWith("https://")).toBe(true);
      expect(decodeURIComponent(link)).toContain(url);
    }
  });
});
