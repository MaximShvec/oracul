import { describe, expect, it } from "vitest";
import { chatStreamSchema } from "./schema";

describe("chatStreamSchema", () => {
  it("принимает обычное сообщение", () => {
    const parsed = chatStreamSchema.parse({
      characterId: "luna",
      mode: "general",
      message: "Oi",
    });
    expect(parsed.message).toBe("Oi");
  });

  it("отклоняет пустое и слишком длинное", () => {
    expect(
      chatStreamSchema.safeParse({ characterId: "luna", mode: "general", message: "  " })
        .success,
    ).toBe(false);
    expect(
      chatStreamSchema.safeParse({
        characterId: "luna",
        mode: "general",
        message: "x".repeat(1501),
      }).success,
    ).toBe(false);
  });
});
