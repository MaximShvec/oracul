import Link from "next/link";
import { t } from "@/i18n";
import { cardsHub, dreamsHub } from "@/lib/seo/site";

const linkClass =
  "inline-flex min-h-11 items-center font-display text-sm text-gold underline decoration-gold/30 underline-offset-4 hover:text-parchment";

export function GuideLinks({ className = "" }: { className?: string }) {
  return (
    <nav
      aria-label={t("guide.nav")}
      className={`flex flex-wrap justify-center gap-x-6 gap-y-1 ${className}`}
    >
      <Link href={cardsHub} className={linkClass}>
        {t("guide.cards")}
      </Link>
      <Link href={dreamsHub} className={linkClass}>
        {t("guide.dreams")}
      </Link>
    </nav>
  );
}
