import { describe, expect, it } from "vitest";
import { installPlatform, shouldOfferInstall, type InstallState } from "./install-policy";

const base: InstallState = {
  messages: 3,
  spreads: 0,
  standalone: false,
  installed: false,
  dismissedAt: null,
  now: 1_000_000_000_000,
};

describe("shouldOfferInstall", () => {
  it("waits for the third message", () => {
    expect(shouldOfferInstall({ ...base, messages: 2 })).toBe(false);
    expect(shouldOfferInstall(base)).toBe(true);
  });

  it("offers after the first spread", () => {
    expect(shouldOfferInstall({ ...base, messages: 0, spreads: 1 })).toBe(true);
  });

  it("stays quiet in an installed PWA", () => {
    expect(shouldOfferInstall({ ...base, standalone: true })).toBe(false);
    expect(shouldOfferInstall({ ...base, installed: true })).toBe(false);
  });

  it("does not repeat within seven days of a refusal", () => {
    const day = 24 * 60 * 60 * 1000;
    expect(shouldOfferInstall({ ...base, dismissedAt: base.now - 6 * day })).toBe(false);
    expect(shouldOfferInstall({ ...base, dismissedAt: base.now - 7 * day })).toBe(true);
  });
});

describe("installPlatform", () => {
  it("prefers the captured prompt", () => {
    expect(
      installPlatform({
        userAgent: "Android Chrome",
        maxTouchPoints: 5,
        hasDeferredPrompt: true,
      }),
    ).toBe("prompt");
  });

  it("detects iPhone and iPadOS", () => {
    expect(
      installPlatform({
        userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
        maxTouchPoints: 5,
        hasDeferredPrompt: false,
      }),
    ).toBe("ios");
    expect(
      installPlatform({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        maxTouchPoints: 5,
        hasDeferredPrompt: false,
      }),
    ).toBe("ios");
  });

  it("has nothing to offer on a desktop without the prompt", () => {
    expect(
      installPlatform({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        maxTouchPoints: 0,
        hasDeferredPrompt: false,
      }),
    ).toBe("none");
  });
});
