import { afterEach, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { legalDocuments } from "@/lib/legal/documents";
import { cardPages, dreamPages } from "./content";
import { indexablePaths } from "./site";

afterEach(() => vi.unstubAllEnvs());

it("builds sitemap and robots on the configured domain", async () => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://example.com");
  expect((await sitemap()).map((entry) => entry.url)).toContain("https://example.com/");
  expect(robots().sitemap).toBe("https://example.com/sitemap.xml");
});

it("lists every legal page", () => {
  for (const slug of legalDocuments) {
    expect(indexablePaths).toContain(`/legal/${slug}`);
  }
});

it("has an article for every tarot card and unique addresses", async () => {
  const cards = await cardPages();
  const dreams = await dreamPages();
  expect(cards).toHaveLength(78);
  expect(cards.find((page) => page.slug === "sete-de-espadas")?.card.suit).toBe("swords");
  for (const slugs of [cards.map((p) => p.slug), dreams.map((p) => p.slug)]) {
    expect(new Set(slugs).size).toBe(slugs.length);
  }
});
