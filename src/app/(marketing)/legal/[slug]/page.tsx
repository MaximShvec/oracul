import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal/legal-page";
import { isLegalSlug, legalDocuments, readLegal } from "@/lib/legal/documents";

export const dynamicParams = false;

export function generateStaticParams() {
  return legalDocuments.map((slug) => ({ slug }));
}

function titleOf(source: string): string {
  return /^#\s+(.+)$/m.exec(source)?.[1] ?? "Oracul";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isLegalSlug(slug)) return {};
  const source = await readLegal(slug);
  return {
    title: `${titleOf(source)} — Oracul`,
    alternates: { canonical: `/legal/${slug}` },
  };
}

export default async function LegalDocumentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isLegalSlug(slug)) notFound();
  return <LegalPage source={await readLegal(slug)} />;
}
