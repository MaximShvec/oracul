import { afterEach, describe, expect, it, vi } from "vitest";
import { costUsd } from "./cost";
import { modelPrices } from "./config";
import { consumeSse } from "./sse";
import { streamCompletion } from "./stream";
import { completeJson } from "./json";
import { z } from "zod";

const price = modelPrices["deepseek-chat"];
if (!price) throw new Error("missing price");

describe("consumeSse", () => {
  it("склеивает разорванный чанк и пропускает комментарии", () => {
    const first = consumeSse('data: {"a":1}\n\n: ping\ndata: {"b":');
    expect(first.events).toEqual([
      { kind: "data", data: '{"a":1}' },
      { kind: "comment", text: "ping" },
    ]);
    const second = consumeSse(`${first.rest}2}\n\ndata: [DONE]\n\n`);
    expect(
      second.events.map((event) => (event.kind === "data" ? event.data : "")),
    ).toEqual(['{"b":2}', "[DONE]"]);
    expect(second.rest).toBe("");
  });
});

describe("costUsd", () => {
  it("считает cache hit дешевле промаха", () => {
    const cost = costUsd({ tokensIn: 100, tokensOut: 10, cacheHitTokens: 40 }, price);
    const expected = (40 * 0.07 + 60 * 0.27 + 10 * 1.1) / 1_000_000;
    expect(cost).toBeCloseTo(expected, 8);
  });
});

function sse(text: string, model = "deepseek-chat"): Response {
  const token = JSON.stringify({ choices: [{ delta: { content: text } }] });
  const usage = JSON.stringify({
    usage: { prompt_tokens: 100, completion_tokens: 10, prompt_cache_hit_tokens: 40 },
    model,
  });
  return new Response(`data: ${token}\n\ndata: ${usage}\n\ndata: [DONE]\n\n`, {
    status: 200,
  });
}

describe("streamCompletion", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.DEEPSEEK_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
  });

  it("повторяет запрос на фолбэке, если основной провайдер упал до первого токена", async () => {
    process.env.DEEPSEEK_API_KEY = "primary";
    process.env.OPENROUTER_API_KEY = "fallback";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("no", { status: 503 }))
      .mockResolvedValueOnce(sse("oi"));
    vi.stubGlobal("fetch", fetchMock);

    const events = [];
    for await (const event of streamCompletion({
      profile: "chat",
      messages: [{ role: "user", content: "oi" }],
    })) {
      events.push(event);
    }

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("openrouter.ai");
    expect(events[0]).toMatchObject({ type: "token", text: "oi" });
    expect(events[1]).toMatchObject({
      type: "done",
      provider: "openrouter",
      model: "google/gemini-2.5-flash",
    });
  });

  it("не зовёт фолбэк, если его ключ не задан", async () => {
    process.env.DEEPSEEK_API_KEY = "primary";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("no", { status: 500 })),
    );

    await expect(
      streamCompletion({
        profile: "chat",
        messages: [{ role: "user", content: "oi" }],
      }).next(),
    ).rejects.toThrow(/500/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("completeJson", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.DEEPSEEK_API_KEY;
  });

  it("повторяет запрос, если первая попытка не проходит схему", async () => {
    process.env.DEEPSEEK_API_KEY = "primary";
    const json = (content: string) =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content } }],
          usage: { prompt_tokens: 10, completion_tokens: 4 },
        }),
        { status: 200 },
      );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json('{"nope":1}'))
      .mockResolvedValueOnce(json('{"ok":true}'));
    vi.stubGlobal("fetch", fetchMock);

    const result = await completeJson({
      profile: "utility",
      messages: [{ role: "user", content: "x" }],
      schema: z.object({ ok: z.boolean() }),
    });

    expect(result.data.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
