import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useLocale: () => "pt-BR",
  useTranslations: () => (key: string) => key,
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: undefined }) }));
vi.mock("@/lib/api/browser", () => ({ apiFetch: vi.fn(), ensureMe: vi.fn() }));
vi.mock("@/lib/analytics/config", () => ({ posthogKey: "phc_test" }));

describe("cookie banner", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("is not part of the server HTML, where the saved answer is unknown", async () => {
    const { AnalyticsProvider } = await import("./analytics-provider");
    const html = renderToString(createElement(AnalyticsProvider, null, "page"));
    expect(html).toContain("page");
    expect(html).not.toContain("dialog");
  });

  it("asks only when the cookie was read and holds no answer", async () => {
    const client = await import("@/lib/analytics/client");
    expect(client.getConsent()).toBeUndefined();
    vi.stubGlobal("document", { cookie: "oracul-consent=denied" });
    client.applyConsent(client.readStoredConsent());
    expect(client.getConsent()).toBe("denied");
    vi.stubGlobal("document", { cookie: "" });
    client.applyConsent(client.readStoredConsent());
    expect(client.getConsent()).toBeNull();
  });
});
