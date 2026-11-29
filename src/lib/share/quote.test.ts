import { describe, expect, it } from "vitest";
import { shareQuote } from "./quote";

describe("shareQuote", () => {
  it("возвращает null для пустого текста", () => {
    expect(shareQuote(null)).toBeNull();
    expect(shareQuote("  **  ")).toBeNull();
  });

  it("убирает разметку и эмодзи", () => {
    expect(shareQuote("**Calma**, _meu bem_ ✨ [link](http://x.y)")).toBe(
      "Calma, meu bem",
    );
  });

  it("короткий текст оставляет как есть", () => {
    expect(shareQuote("A Lua pede calma.")).toBe("A Lua pede calma.");
  });

  it("длинный режет по границе фразы", () => {
    const text = `${"Respire fundo e confie no caminho. ".repeat(3)}${"palavra ".repeat(30)}`;
    const quote = shareQuote(text) ?? "";
    expect(quote.length).toBeLessThanOrEqual(140);
    expect(quote.endsWith(".")).toBe(true);
  });

  it("без границы фразы режет по слову и ставит многоточие", () => {
    const quote = shareQuote("palavra ".repeat(40)) ?? "";
    expect(quote.length).toBeLessThanOrEqual(141);
    expect(quote.endsWith("…")).toBe(true);
    expect(quote).not.toMatch(/\s…$/);
  });
});
