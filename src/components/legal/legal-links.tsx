import Link from "next/link";
import { t } from "@/i18n";

const linkClass =
  "min-h-11 py-2 text-sm text-mist underline decoration-gold/30 underline-offset-4 transition-colors hover:text-parchment";

export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="legal" className={`flex flex-wrap gap-x-5 gap-y-1 ${className}`}>
      <Link href="/legal/termos-de-uso" className={linkClass}>
        {t("legal.terms")}
      </Link>
      <Link href="/legal/politica-de-privacidade" className={linkClass}>
        {t("legal.privacy")}
      </Link>
      <Link href="/legal/aviso-de-entretenimento" className={linkClass}>
        {t("legal.entertainment")}
      </Link>
      <Link href="/delete-account" className={linkClass}>
        {t("legal.deleteAccount")}
      </Link>
    </nav>
  );
}
