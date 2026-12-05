"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { VeilLink } from "@/components/fx/veil";
import { Icon, type IconName } from "@/components/ui/icons";

const tabs: {
  href: string;
  key: "chat" | "tarot" | "dreams" | "chart" | "profile";
  icon: IconName;
}[] = [
  { href: "/chat", key: "chat", icon: "orb" },
  { href: "/tarot", key: "tarot", icon: "cards" },
  { href: "/sonhos", key: "dreams", icon: "moon" },
  { href: "/mapa", key: "chart", icon: "wheel" },
  { href: "/perfil", key: "profile", icon: "sigil" },
];

export function BottomNav() {
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <nav
      aria-label={t("label")}
      className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full pb-[env(safe-area-inset-bottom)] md:w-[480px]"
      style={{
        background: "linear-gradient(180deg, rgba(14,11,31,0.72), rgba(14,11,31,0.94))",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
      }}
    >
      <span
        aria-hidden
        className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-gold/45 to-transparent"
      />
      <ul className="grid h-[var(--nav-h)] grid-cols-5 px-2">
        {tabs.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <VeilLink
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-1.5 transition-colors duration-300 ${
                  active ? "text-[#f1d99a]" : "text-mist/80"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute top-1.5 h-1 w-1 rotate-45 bg-gold transition-all duration-500 ${
                    active
                      ? "scale-100 opacity-100 shadow-[0_0_8px_2px_rgba(217,182,100,0.6)]"
                      : "scale-0 opacity-0"
                  }`}
                />
                <span className={active ? "glow-gold" : undefined}>
                  <Icon name={tab.icon} className="h-[1.6rem] w-[1.6rem]" />
                </span>
                <span className="font-display text-[0.6rem] tracking-[0.14em] uppercase">
                  {t(tab.key)}
                </span>
              </VeilLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
