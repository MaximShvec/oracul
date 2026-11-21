import { expect, it } from "vitest";
import { createSseResponse } from "./sse";

it("streams an event and disables proxy buffering", async () => {
  const request = new Request("http://localhost/stream");
  const response = createSseResponse(request, {
    heartbeatMs: 60_000,
    async run(send) {
      send("token", { text: "oi" });
    },
  });

  expect(response.headers.get("content-type")).toContain("text/event-stream");
  expect(response.headers.get("cache-control")).toContain("no-transform");
  expect(response.headers.get("x-accel-buffering")).toBe("no");
  const body = await response.text();
  expect(body).toContain('event: token\ndata: {"text":"oi"}\n\n');
});

it("stops when the request is aborted", async () => {
  const controller = new AbortController();
  const request = new Request("http://localhost/stream", { signal: controller.signal });
  let sawAbort = false;
  const response = createSseResponse(request, {
    heartbeatMs: 60_000,
    run(_send, signal) {
      return new Promise((resolve) => {
        signal.addEventListener("abort", () => {
          sawAbort = true;
          resolve();
        });
      });
    },
  });

  const pending = response.text();
  await new Promise((resolve) => setTimeout(resolve, 20));
  controller.abort();
  await pending;
  expect(sawAbort).toBe(true);
});
