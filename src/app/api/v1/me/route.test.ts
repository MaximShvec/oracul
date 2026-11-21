import { beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GET, PATCH } from "./route";

const createClient = vi.mocked(createSupabaseServerClient);

function asClient(user: { id: string; is_anonymous: boolean } | null) {
  createClient.mockResolvedValue({
    auth: {
      getUser: async () => ({ data: { user }, error: null }),
    },
  } as never);
}

beforeEach(() => {
  createClient.mockReset();
});

it("returns 401 when there is no session", async () => {
  asClient(null);
  const response = await GET(new Request("http://localhost/api/v1/me"));
  expect(response.status).toBe(401);
  await expect(response.json()).resolves.toEqual({
    error: { code: "unauthorized", message: "Sign in required." },
  });
});

it("rejects an invalid profile patch before touching the database", async () => {
  asClient({ id: "11111111-1111-4111-8111-111111111111", is_anonymous: true });
  const response = await PATCH(
    new Request("http://localhost/api/v1/me", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: "", birthDate: "21-03-1994" }),
    }),
  );
  expect(response.status).toBe(400);
  await expect(response.json()).resolves.toEqual({
    error: { code: "invalid_body", message: "Invalid request body." },
  });
});
