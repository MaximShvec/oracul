import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const legalDocuments = [
  "termos-de-uso",
  "politica-de-privacidade",
  "aviso-de-entretenimento",
] as const;

export type LegalSlug = (typeof legalDocuments)[number];

export function isLegalSlug(value: string): value is LegalSlug {
  return (legalDocuments as readonly string[]).includes(value);
}

/** Читается на сборке (страницы статические), поэтому в рантайме файлов контента нет. */
export async function readLegal(name: LegalSlug | "delete-account"): Promise<string> {
  return readFile(path.join(process.cwd(), "content", "legal", `${name}.md`), "utf8");
}
