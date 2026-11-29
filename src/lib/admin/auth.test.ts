import { describe, expect, it } from "vitest";
import { isAdminEmail, parseAdminEmails } from "./auth";

describe("ADMIN_EMAILS", () => {
  it("разбирает список с пробелами и регистром", () => {
    expect(parseAdminEmails(" Ana@Mail.com , bob@mail.com ,, ")).toEqual([
      "ana@mail.com",
      "bob@mail.com",
    ]);
  });

  it("пустой список никого не пускает", () => {
    expect(isAdminEmail("ana@mail.com", "")).toBe(false);
    expect(parseAdminEmails(undefined)).toEqual([]);
  });

  it("сравнивает без учёта регистра", () => {
    expect(isAdminEmail("ANA@mail.com", "ana@mail.com")).toBe(true);
    expect(isAdminEmail("eve@mail.com", "ana@mail.com")).toBe(false);
    expect(isAdminEmail(null, "ana@mail.com")).toBe(false);
  });
});
