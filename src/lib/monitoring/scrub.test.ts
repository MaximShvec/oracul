import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { scrubSentryEvent } from "./scrub";

describe("scrubSentryEvent", () => {
  it("removes body, cookies and sensitive headers", () => {
    const event = {
      type: undefined,
      request: {
        url: "https://app.example/api/v1/chat/stream",
        data: { message: "meu sonho" },
        cookies: { sb: "token" },
        query_string: "a=1",
        headers: { Cookie: "x", Authorization: "y", "User-Agent": "ua" },
      },
      user: { id: "u1", email: "a@b.c", ip_address: "1.1.1.1" },
    } as ErrorEvent;
    const clean = scrubSentryEvent(event);
    expect(clean.request?.data).toBeUndefined();
    expect(clean.request?.cookies).toBeUndefined();
    expect(clean.request?.query_string).toBeUndefined();
    expect(clean.request?.headers).toEqual({ "User-Agent": "ua" });
    expect(clean.user).toEqual({ id: "u1" });
  });

  it("tolerates events without a request", () => {
    const event = { type: undefined } as ErrorEvent;
    expect(scrubSentryEvent(event)).toBe(event);
  });
});
