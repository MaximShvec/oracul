import { describe, expect, it } from "vitest";
import { assetUrl, clipsFor, parseCharacterManifest, posterFor } from "./characters";

const manifest = parseCharacterManifest({
  luna: {
    idle: [
      { webm: "characters/luna/v1/idle.webm", poster: "characters/luna/v1/idle.jpg" },
    ],
    speaking: [
      { webm: "characters/luna/v1/speaking.webm" },
      { mp4: "characters/luna/v1/speaking_2.mp4" },
      { poster: "only-poster.jpg" },
    ],
  },
});

describe("character manifest", () => {
  it("отклоняет мусор", () => {
    expect(parseCharacterManifest(null)).toBeNull();
    expect(parseCharacterManifest({ luna: { idle: "x" } })).toBeNull();
  });

  it("listening играет idle", () => {
    expect(clipsFor(manifest!, "luna", "listening")).toHaveLength(1);
  });

  it("отбрасывает клипы без видео и возвращает варианты", () => {
    expect(clipsFor(manifest!, "luna", "speaking")).toHaveLength(2);
  });

  it("не падает без персонажа или состояния", () => {
    expect(clipsFor(manifest!, "dante", "idle")).toEqual([]);
    expect(clipsFor(manifest!, "luna", "shuffle")).toEqual([]);
  });

  it("берёт постер idle", () => {
    expect(posterFor(manifest!, "luna")).toBe("characters/luna/v1/idle.jpg");
    expect(posterFor(manifest!, "dante")).toBeNull();
  });

  it("собирает URL ассета", () => {
    expect(assetUrl("https://cdn.x/", "/a/b.webm")).toBe("https://cdn.x/a/b.webm");
    expect(assetUrl("https://cdn.x", "https://other/y")).toBe("https://other/y");
  });
});
