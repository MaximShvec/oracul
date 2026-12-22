import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { readLegal } from "@/lib/legal/documents";

export const metadata: Metadata = {
  title: "Excluir conta — Oracul",
  alternates: { canonical: "/delete-account" },
};

export default async function DeleteAccountPage() {
  return <LegalPage source={await readLegal("delete-account")} />;
}
