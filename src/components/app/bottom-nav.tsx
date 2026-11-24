"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

const tabs = [
  { href: "/chat", key: "chat" },
  { href: "/tarot", key: "tarot" },
  { href: "/sonhos", key: "dreams" },
  { href: "/mapa", key: "chart" },
  { href: "/perfil", key: "profile" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <nav
      aria-label={t("label")}
      className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full rounded-t-3xl border-t border-gold/20 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:w-[480px]"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`mx-1 my-1 flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] tracking-wide ${
                  active ? "bg-velvet/70 text-gold" : "text-candle/70"
                }`}
              >
                <TabIcon name={tab.key} />
                {t(tab.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function TabIcon({ name }: { name: (typeof tabs)[number]["key"] }) {
  const common = "h-5 w-5";
  if (name === "chat") {
    return (
      <svg
        viewBox="0 0 24 24"
        className={common}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M5 6.5h14v8.5H9l-4 3v-3H5z" />
      </svg>
    );
  }
  if (name === "tarot") {
    return (
      <svg
        viewBox="0 0 24 24"
        className={common}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <rect x="7" y="4" width="10" height="16" rx="1.5" />
        <path d="M12 9.5v5M9.5 12h5" />
      </svg>
    );
  }
  if (name === "dreams") {
    return (
      <svg
        viewBox="0 0 24 24"
        className={common}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M16 16.5A6 6 0 1 1 15.5 6 4.5 4.5 0 0 1 16 16.5z" />
      </svg>
    );
  }
  if (name === "chart") {
    return (
      <svg
        viewBox="0 0 24 24"
        className={common}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <circle cx="12" cy="12" r="7.5" />
        <path d="M12 4.5v15M4.5 12h15" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className={common}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <circle cx="12" cy="9" r="3" />
      <path d="M6.5 18.5a5.5 5.5 0 0 1 11 0" />
    </svg>
  );
}
