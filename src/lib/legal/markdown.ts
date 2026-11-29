// Минимальный разбор markdown для юридических страниц: заголовки, абзацы, списки, **жирный**, ссылки.
// Результат — данные, а не HTML: страница рендерит их React-элементами, без dangerouslySetInnerHTML.

export type Inline =
  | { type: "text"; text: string }
  | { type: "strong"; text: string }
  | { type: "link"; text: string; href: string }
  | { type: "todo"; text: string };

export type Block =
  | { type: "heading"; level: 1 | 2 | 3; inline: Inline[] }
  | { type: "paragraph"; inline: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] };

const TOKEN =
  /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(\[(?:ПРОВЕРИТЬ|ПЛЕЙСХОЛДЕР)[^\]]*\])/g;

function safeHref(href: string): string | null {
  if (href.startsWith("/") || href.startsWith("#")) return href;
  return /^(https?:|mailto:)/i.test(href) ? href : null;
}

export function parseInline(source: string): Inline[] {
  const result: Inline[] = [];
  let last = 0;
  for (const match of source.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) result.push({ type: "text", text: source.slice(last, index) });
    if (match[1] !== undefined) {
      result.push({ type: "strong", text: match[1] });
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const href = safeHref(match[3]);
      result.push(
        href ? { type: "link", text: match[2], href } : { type: "text", text: match[2] },
      );
    } else if (match[4] !== undefined) {
      result.push({ type: "todo", text: match[4] });
    }
    last = index + match[0].length;
  }
  if (last < source.length) result.push({ type: "text", text: source.slice(last) });
  return result;
}

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push({ type: "paragraph", inline: parseInline(paragraph.join(" ")) });
    paragraph = [];
  };
  const flushList = () => {
    if (!list) return;
    blocks.push({
      type: "list",
      ordered: list.ordered,
      items: list.items.map(parseInline),
    });
    list = null;
  };

  for (const raw of source.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (line === "") {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading?.[1] && heading[2]) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3,
        inline: parseInline(heading[2]),
      });
      continue;
    }
    const bullet = /^[-*]\s+(.+)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.+)$/.exec(line);
    const item = bullet?.[1] ?? numbered?.[1];
    if (item) {
      flushParagraph();
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) flushList();
      list ??= { ordered, items: [] };
      list.items.push(item);
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();
  return blocks;
}
