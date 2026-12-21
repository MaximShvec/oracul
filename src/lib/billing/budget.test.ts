import { describe, expect, it } from "vitest";
import {
  allowAnonymousAccount,
  budgetLevel,
  releaseAnonymousAccount,
  resetAnonymousAccounts,
} from "./budget";

describe("budgetLevel", () => {
  it("предупреждает с 80% и останавливает на 100%", () => {
    expect(budgetLevel(3.9, 5)).toBe("ok");
    expect(budgetLevel(4, 5)).toBe("warn");
    expect(budgetLevel(5, 5)).toBe("stop");
  });
});

describe("allowAnonymousAccount", () => {
  it("пускает три аккаунта с IP за сутки и четвёртый нет", () => {
    resetAnonymousAccounts();
    const now = new Date("2026-11-24T10:00:00.000Z");
    expect(allowAnonymousAccount("1.1.1.1", now)).toBe(true);
    expect(allowAnonymousAccount("1.1.1.1", now)).toBe(true);
    expect(allowAnonymousAccount("1.1.1.1", now)).toBe(true);
    expect(allowAnonymousAccount("1.1.1.1", now)).toBe(false);
    expect(allowAnonymousAccount("1.1.1.1", new Date("2026-11-25T00:00:00.000Z"))).toBe(
      true,
    );
  });
});

it("gives the slot back when the sign-in fails", () => {
  resetAnonymousAccounts();
  const now = new Date("2026-12-21T10:00:00.000Z");
  for (let i = 0; i < 3; i += 1) expect(allowAnonymousAccount("2.2.2.2", now)).toBe(true);
  releaseAnonymousAccount("2.2.2.2", now);
  expect(allowAnonymousAccount("2.2.2.2", now)).toBe(true);
  expect(allowAnonymousAccount("2.2.2.2", now)).toBe(false);
});
