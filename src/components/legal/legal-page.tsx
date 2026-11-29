import Link from "next/link";
import { t } from "@/i18n";
import { LegalLinks } from "./legal-links";
import { MarkdownView } from "./markdown-view";

export function LegalPage({ source }: { source: string }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-12">
      <Link href="/" className="inline-flex min-h-11 items-center text-gold">
        ← {t("legal.back")}
      </Link>
      <div className="mt-4">
        <MarkdownView source={source} />
      </div>
      <LegalLinks className="mt-10 border-t border-gold/20 pt-4" />
    </main>
  );
}
