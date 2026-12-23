import { z } from "zod";

const text = z.string().min(20);

export const cardArticleSchema = z.object({
  resumo: text,
  amor: text,
  sentimentos: text,
  trabalho: text,
  invertida: text,
  conselho: text,
  verdict: z.enum(["sim", "não", "talvez"]),
  verdictText: text,
});

export type CardArticle = z.infer<typeof cardArticleSchema>;

export const dreamCategories = [
  "animais",
  "natureza",
  "corpo",
  "pessoas",
  "objetos",
] as const;

export type DreamCategory = (typeof dreamCategories)[number];

export const dreamArticleSchema = z.object({
  slug: z.string().regex(/^[a-z]+(-[a-z]+)*$/),
  title: z.string().startsWith("Sonhar "),
  category: z.enum(dreamCategories),
  resumo: text,
  pergunta: text,
  variants: z.array(z.object({ title: z.string().min(3), text })).min(4),
});

export type DreamArticle = z.infer<typeof dreamArticleSchema>;

function blocks(source: string): { head: string; lines: string[] }[] {
  return source
    .split(/^# /m)
    .slice(1)
    .map((block) => {
      const [head = "", ...lines] = block.split(/\r?\n/);
      return { head: head.trim(), lines: lines.map((l) => l.trim()).filter(Boolean) };
    });
}

function splitOnce(value: string, separator: string): [string, string] {
  const index = value.indexOf(separator);
  if (index < 0) throw new Error(`"${separator}" missing: ${value.slice(0, 60)}`);
  return [value.slice(0, index).trim(), value.slice(index + separator.length).trim()];
}

/** Формат файлов content/seo/tarot: «# id карты», затем строки «поле: текст». */
export function parseCardArticles(source: string): Map<string, CardArticle> {
  return new Map(
    blocks(source).map(({ head, lines }) => {
      const fields = Object.fromEntries(lines.map((l) => splitOnce(l, ":")));
      const [verdict, verdictText] = splitOnce(fields.sim_ou_nao ?? "", "|");
      return [head, cardArticleSchema.parse({ ...fields, verdict, verdictText })];
    }),
  );
}

/** Формат content/seo/sonhos.md: «# slug | заголовок | категория», варианты — строки «- сон: текст». */
export function parseDreamArticles(source: string): DreamArticle[] {
  return blocks(source).map(({ head, lines }) => {
    const [slug, title, category] = head.split("|").map((part) => part.trim());
    const variants = lines
      .filter((l) => l.startsWith("- "))
      .map((l) => splitOnce(l.slice(2), ":"))
      .map(([name, body]) => ({ title: name, text: capitalize(body) }));
    const fields = Object.fromEntries(
      lines.filter((l) => !l.startsWith("- ")).map((l) => splitOnce(l, ":")),
    );
    return dreamArticleSchema.parse({ ...fields, slug, title, category, variants });
  });
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Описание для выдачи: целые слова, не длиннее лимита. */
export function metaDescription(value: string, limit = 155): string {
  if (value.length <= limit) return value;
  return `${value.slice(0, value.lastIndexOf(" ", limit - 1)).replace(/[,.;:]$/, "")}…`;
}
