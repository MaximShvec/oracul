import { describe, expect, it } from "vitest";
import { sanitizeProps } from "./events";

describe("sanitizeProps", () => {
  it("keeps short primitives", () => {
    expect(sanitizeProps({ spread: "three_cards", cards: 3, installed: true })).toEqual({
      spread: "three_cards",
      cards: 3,
      installed: true,
    });
  });

  it("drops keys that look like personal data", () => {
    expect(
      sanitizeProps({
        message: "oi",
        birthDate: "1990-01-01",
        birth_place: "São Paulo",
        email: "a@b.c",
        dream_text: "x",
        displayName: "Ana",
        action: "tarot",
      }),
    ).toEqual({ action: "tarot" });
  });

  it("drops long strings, nulls and non-finite numbers", () => {
    expect(
      sanitizeProps({ a: "x".repeat(41), b: null, c: undefined, d: Number.NaN, e: 1 }),
    ).toEqual({ e: 1 });
  });

  it("accepts no props", () => {
    expect(sanitizeProps(undefined)).toEqual({});
  });
});
