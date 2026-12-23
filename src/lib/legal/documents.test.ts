import { describe, expect, it, vi } from "vitest";
import { legalDocuments, readLegal } from "./documents";
import { parseMarkdown } from "./markdown";

vi.mock("server-only", () => ({}));

describe("legal documents", () => {
  it.each([...legalDocuments, "delete-account"] as const)(
    "%s has no review notes or markup the page cannot show",
    async (name) => {
      const source = await readLegal(name);
      expect(source).not.toMatch(/[А-Яа-яЁё]/);
      // Таблиц разборщик не знает: строки с «|» выйдут на страницу как есть.
      expect(source).not.toMatch(/^\s*\|/m);
      expect(parseMarkdown(source)[0]).toMatchObject({ type: "heading", level: 1 });
    },
  );
});
