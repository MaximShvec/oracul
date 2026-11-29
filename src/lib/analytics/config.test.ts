import { describe, expect, it } from "vitest";
import { posthogAssetsHost } from "./config";

describe("posthogAssetsHost", () => {
  it("maps ingestion hosts to the assets hosts", () => {
    expect(posthogAssetsHost("https://us.i.posthog.com")).toBe(
      "https://us-assets.i.posthog.com",
    );
    expect(posthogAssetsHost("https://eu.i.posthog.com")).toBe(
      "https://eu-assets.i.posthog.com",
    );
  });
});
