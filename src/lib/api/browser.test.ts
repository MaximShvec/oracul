import { expect, it } from "vitest";
import { buildApiInit, consumeSse } from "./browser";

it("keeps the cookie session and does not add a bearer token", () => {
  const init = buildApiInit({ method: "POST", body: "{}" });
  expect(init.credentials).toBe("same-origin");
  const headers = new Headers(init.headers);
  expect(headers.get("content-type")).toBe("application/json");
  expect(headers.get("authorization")).toBeNull();
});

it("parses complete SSE events and keeps a partial chunk", () => {
  const first = consumeSse('event: token\ndata: {"text":"oi"}\n\nevent: meta\ndata: ');
  expect(first.events).toEqual([{ event: "token", data: { text: "oi" } }]);
  const second = consumeSse(`${first.rest}{"left":1}\n\n`);
  expect(second.events).toEqual([{ event: "meta", data: { left: 1 } }]);
  expect(second.rest).toBe("");
});
