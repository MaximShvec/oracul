import { expect, it } from "vitest";
import { errorJson, parseBody } from "./http";
import { patchMeSchema } from "@/lib/shared";

it("returns the shared error shape", async () => {
  const response = errorJson("unauthorized", "Sign in required.", 401);
  expect(response.status).toBe(401);
  await expect(response.json()).resolves.toEqual({
    error: { code: "unauthorized", message: "Sign in required." },
  });
});

it("rejects a body that does not match the schema", async () => {
  const request = new Request("http://localhost/api/v1/me", {
    method: "PATCH",
    body: JSON.stringify({ gender: "other" }),
    headers: { "content-type": "application/json" },
  });
  const result = await parseBody(request, patchMeSchema);
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.response.status).toBe(400);
    await expect(result.response.json()).resolves.toEqual({
      error: { code: "invalid_body", message: "Invalid request body." },
    });
  }
});
