import { describe, expect, it } from "vitest";
import { consentCookie, parseConsent } from "./consent";

describe("consent cookie", () => {
  it("reads the choice among other cookies", () => {
    expect(parseConsent("a=1; oracul-consent=granted; b=2")).toBe("granted");
    expect(parseConsent("oracul-consent=denied")).toBe("denied");
  });

  it("returns null when undecided or malformed", () => {
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent("a=1")).toBeNull();
    expect(parseConsent("oracul-consent=maybe")).toBeNull();
  });

  it("round-trips through the cookie string", () => {
    const cookie = consentCookie("granted");
    expect(parseConsent(cookie.split(";")[0])).toBe("granted");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
  });
});
