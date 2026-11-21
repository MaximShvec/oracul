import { appVersion } from "@/lib/shared";
import { expect, it } from "vitest";
import { GET } from "./route";

it("answers ok with the package version", async () => {
  const response = GET();
  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual({ ok: true, version: appVersion });
});
