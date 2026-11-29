import { apiFetch } from "@/lib/api/browser";
import type { ShareType } from "./types";

export type ShareOutcome = "shared" | "downloaded" | "cancelled" | "failed";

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

function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Web Share API Level 2 (файл), иначе скачивание PNG. */
export async function shareOrDownload(
  blob: Blob,
  fileName: string,
): Promise<ShareOutcome> {
  const file = new File([blob], `${fileName}.png`, { type: "image/png" });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        return "cancelled";
    }
  }
  download(blob, `${fileName}.png`);
  return "downloaded";
}
