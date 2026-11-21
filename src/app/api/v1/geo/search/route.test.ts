import { beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));

vi.mock("@/lib/geo/search", () => {
  class GeoNotConfiguredError extends Error {
    override name = "GeoNotConfiguredError";
  }
  return { GeoNotConfiguredError, searchPlaces: vi.fn() };
});

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GeoNotConfiguredError, searchPlaces } from "@/lib/geo/search";
import { GET } from "./route";

const createClient = vi.mocked(createSupabaseServerClient);
const search = vi.mocked(searchPlaces);

beforeEach(() => {
  search.mockReset();
  createClient.mockResolvedValue({
    auth: {
      getUser: async () => ({
        data: { user: { id: "user", is_anonymous: true } },
        error: null,
      }),
    },
  } as never);
});

it("returns no places for a short query", async () => {
  const response = await GET(new Request("http://localhost/api/v1/geo/search?q=a"));
  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual([]);
  expect(search).not.toHaveBeenCalled();
});

it("says when GeoNames is not configured", async () => {
  search.mockRejectedValue(new GeoNotConfiguredError());
  const response = await GET(new Request("http://localhost/api/v1/geo/search?q=sao"));
  expect(response.status).toBe(503);
  await expect(response.json()).resolves.toEqual({
    error: { code: "geo_unavailable", message: "Place search is not configured." },
  });
});
