import { apiFetch } from "@/lib/api/browser";
import type { ShareType } from "./types";

export type ShareOutcome = "shared" | "cancelled" | "failed";

export async function fetchShareImage(
  type: ShareType,
  id: string,
  quote?: string | null,
): Promise<Blob | null> {
  const query = quote ? `?q=${encodeURIComponent(quote.slice(0, 1200))}` : "";
  try {
    const response = await apiFetch(
      `/api/v1/share/${type}/${encodeURIComponent(id)}${query}`,
    );
    if (!response.ok) return null;
    return await response.blob();
  } catch {
    return null;
  }
}

export function downloadImage(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function cardFile(blob: Blob, fileName: string): File {
  return new File([blob], `${fileName}.jpg`, { type: "image/jpeg" });
}

/** Умеет ли браузер отдать картинку системной панели «Поделиться». */
export function canShareFiles(): boolean {
  return (
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [cardFile(new Blob(), "probe")] })
  );
}

/**
 * Системная панель. `failed` — браузер отказал: чаще всего картинка готовилась дольше,
 * чем живёт разрешение от нажатия, и нужно новое нажатие.
 */
export async function shareFile(blob: Blob, fileName: string): Promise<ShareOutcome> {
  if (!canShareFiles()) return "failed";
  try {
    await navigator.share({ files: [cardFile(blob, fileName)] });
    return "shared";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError"
      ? "cancelled"
      : "failed";
  }
}

/** Буфер обмена принимает из картинок только PNG. */
async function toPng(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (png) => (png ? resolve(png) : reject(new Error("png failed"))),
      "image/png",
    );
  });
}

export async function copyImage(blob: Blob): Promise<boolean> {
  try {
    // Обещание, а не готовый файл: Safari требует вызвать write сразу после нажатия.
    await navigator.clipboard.write([new ClipboardItem({ "image/png": toPng(blob) })]);
    return true;
  } catch {
    return false;
  }
}
