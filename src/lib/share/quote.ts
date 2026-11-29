const MAX = 140;

function plain(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/[*_#>`~]+/g, "")
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Короткая цитата для карточки: до ~140 символов, по возможности обрезана по границе фразы. */
export function shareQuote(raw: string | null | undefined, max = MAX): string | null {
  if (!raw) return null;
  const text = plain(raw);
  if (!text) return null;
  if (text.length <= max) return text;

  const head = text.slice(0, max);
  const stop = Math.max(
    head.lastIndexOf(". "),
    head.lastIndexOf("! "),
    head.lastIndexOf("? "),
  );
  if (stop >= max * 0.5) return head.slice(0, stop + 1);

  const space = head.lastIndexOf(" ");
  const cut = space > max * 0.5 ? head.slice(0, space) : head;
  return `${cut.replace(/[\s,;:.\-–—]+$/u, "")}…`;
}
