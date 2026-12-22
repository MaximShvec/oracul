import { afterEach, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { legalDocuments } from "@/lib/legal/documents";
import { indexablePaths } from "./site";

afterEach(() => vi.unstubAllEnvs());

it("builds sitemap and robots on the configured domain", () => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://example.com");
  expect(sitemap().map((entry) => entry.url)).toContain("https://example.com/");
  expect(robots().sitemap).toBe("https://example.com/sitemap.xml");
});

it("lists every legal page", () => {
  for (const slug of legalDocuments) {
    expect(indexablePaths).toContain(`/legal/${slug}`);
  }
});
