import Link from "next/link";
import { t } from "@/i18n";

export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="legal" className={`flex flex-wrap gap-x-5 gap-y-1 ${className}`}>
      <Link
        href="/legal/termos-de-uso"
        className="min-h-11 py-2 text-gold underline-offset-2"
      >
        {t("legal.terms")}
      </Link>
      <Link
        href="/legal/politica-de-privacidade"
        className="min-h-11 py-2 text-gold underline-offset-2"
      >
        {t("legal.privacy")}
      </Link>
      <Link
        href="/legal/aviso-de-entretenimento"
        className="min-h-11 py-2 text-gold underline-offset-2"
      >
        {t("legal.entertainment")}
      </Link>
      <Link href="/delete-account" className="min-h-11 py-2 text-gold underline-offset-2">
        {t("legal.deleteAccount")}
      </Link>
    </nav>
  );
}
