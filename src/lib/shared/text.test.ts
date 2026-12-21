import { expect, it } from "vitest";
import { plainReply } from "./text";

it("drops markdown and spaced em dashes", () => {
  expect(plainReply("Virou a carta: o **Louco**.")).toBe("Virou a carta: o Louco.");
  expect(plainReply("não é castigo — é um convite")).toBe("não é castigo, é um convite");
  expect(plainReply("## Sol\ntexto")).toBe("Sol\ntexto");
  expect(plainReply("1990—1993")).toBe("1990—1993");
});
