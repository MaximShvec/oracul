import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown } from "./markdown";

describe("parseMarkdown", () => {
  it("splits headings, paragraphs and lists", () => {
    const blocks = parseMarkdown(
      "# Título\n\nPrimeira linha\nsegunda linha.\n\n- um\n- dois\n\n1. a\n2. b\n",
    );
    expect(blocks.map((block) => block.type)).toEqual([
      "heading",
      "paragraph",
      "list",
      "list",
    ]);
    expect(blocks[1]).toMatchObject({
      inline: [{ type: "text", text: "Primeira linha segunda linha." }],
    });
    expect(blocks[3]).toMatchObject({ ordered: true });
  });
});

describe("parseInline", () => {
  it("handles bold, links and review markers", () => {
    expect(parseInline("a **b** [c](/legal/x) [ПРОВЕРИТЬ: prazo]")).toEqual([
      { type: "text", text: "a " },
      { type: "strong", text: "b" },
      { type: "text", text: " " },
      { type: "link", text: "c", href: "/legal/x" },
      { type: "text", text: " " },
      { type: "todo", text: "[ПРОВЕРИТЬ: prazo]" },
    ]);
  });

  it("drops unsafe link targets", () => {
    expect(parseInline("[x](javascript:alert)")).toEqual([{ type: "text", text: "x" }]);
  });
});
