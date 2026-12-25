import { afterEach, describe, expect, it, vi } from "vitest";
import { canShareFiles, shareFile } from "./client";

const blob = new Blob(["x"], { type: "image/jpeg" });
const withShare = (share: () => Promise<void>) =>
  vi.stubGlobal("navigator", { canShare: () => true, share });

afterEach(() => vi.unstubAllGlobals());

describe("shareFile", () => {
  it("без Web Share сообщает, что отправить нельзя, и ничего не скачивает", async () => {
    vi.stubGlobal("navigator", {});
    expect(canShareFiles()).toBe(false);
    expect(await shareFile(blob, "oracul")).toBe("failed");
  });

  it("отмену пользователем отличает от отказа браузера", async () => {
    withShare(() => Promise.reject(new DOMException("", "AbortError")));
    expect(await shareFile(blob, "oracul")).toBe("cancelled");
    withShare(() => Promise.reject(new DOMException("", "NotAllowedError")));
    expect(await shareFile(blob, "oracul")).toBe("failed");
  });

  it("успешная отправка", async () => {
    withShare(() => Promise.resolve());
    expect(await shareFile(blob, "oracul")).toBe("shared");
  });
});
