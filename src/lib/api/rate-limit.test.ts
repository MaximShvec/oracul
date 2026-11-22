import { expect, it } from "vitest";
import { clientIp } from "./ip";
import { MemoryRateLimiter } from "./rate-limit";

it("reads the proxy-appended last address from X-Forwarded-For", () => {
  const request = new Request("http://localhost/api/v1/auth/anonymous", {
    headers: { "x-forwarded-for": "6.6.6.6, 203.0.113.8" },
  });
  expect(clientIp(request)).toBe("203.0.113.8");
});

it("limits a key and forgets the least recently used bucket", () => {
  const limiter = new MemoryRateLimiter(2);
  expect(limiter.take("a", 1, 1_000, 0).ok).toBe(true);
  expect(limiter.take("a", 1, 1_000, 10).ok).toBe(false);
  expect(limiter.take("b", 1, 1_000, 20).ok).toBe(true);
  expect(limiter.take("c", 1, 1_000, 30).ok).toBe(true);
  expect(limiter.take("a", 1, 1_000, 40).ok).toBe(true);
});
