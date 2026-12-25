import type { Metadata } from "next";
import Link from "next/link";
import { CharacterPortrait } from "@/components/landing/character-portrait";
import { GuideLinks } from "@/components/guide/guide-links";
import { LegalLinks } from "@/components/legal/legal-links";
import { Astrolabe } from "@/components/scene/astrolabe";
import { EntryPreloader } from "@/components/scene/entry-preloader";
import { Room } from "@/components/scene/room";
import { Comets, heroComets } from "@/components/scene/sky-backdrop";
import { Icon, type IconName } from "@/components/ui/icons";
import { Ornament } from "@/components/ui/ornament";
import { t, type MessageKey } from "@/i18n";
import { siteUrl } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: t("home.metaTitle"),
  description: t("home.description"),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: t("home.title"),
    title: t("home.metaTitle"),
    description: t("home.description"),
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

const features: { icon: IconName; title: MessageKey; text: MessageKey }[] = [
  { icon: "cards", title: "home.tarot.title", text: "home.tarot.text" },
  { icon: "moon", title: "home.dreams.title", text: "home.dreams.text" },
  { icon: "wheel", title: "home.natal.title", text: "home.natal.text" },
  { icon: "rings", title: "home.compat.title", text: "home.compat.text" },
];

const faq: { q: MessageKey; a: MessageKey }[] = [
  { q: "home.faq1.q", a: "home.faq1.a" },
  { q: "home.faq2.q", a: "home.faq2.a" },
  { q: "home.faq3.q", a: "home.faq3.a" },
];

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: t("home.title"),
  url: siteUrl("/"),
  description: t("home.description"),
  inLanguage: "pt-BR",
};

function StartLink({ className = "" }: { className?: string }) {
  // Экран приложения тяжёлый: не тянем его код, пока человек не нажал.
  return (
    <Link href="/chat" prefetch={false} className={`btn btn-primary ${className}`}>
      {t("home.cta")}
      <EntryPreloader brand={t("home.title")} text={t("home.opening")} />
    </Link>
  );
}

function SectionHeading({ children }: { children: string }) {
  return (
    <>
      <h2 className="text-gilded text-center font-display text-[1.6rem] leading-tight md:text-3xl">
        {children}
      </h2>
      <Ornament className="mx-auto mt-3 max-w-60" />
    </>
  );
}

export default function HomePage() {
  return (
    <div className="grain relative overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <div aria-hidden className="scene-hero hidden md:block">
        <Room character="luna" />
        <Comets items={heroComets} />
      </div>
      <main className="relative mx-auto w-full max-w-5xl px-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <section className="flex flex-col items-center gap-7 md:min-h-[88dvh] md:flex-row-reverse md:justify-between md:gap-12">
          <div className="relative flex w-full max-w-[21rem] items-end justify-center pt-2 md:max-w-[27rem] lg:max-w-[29rem]">
            <Astrolabe className="absolute top-1/2 left-1/2 hidden w-[136%] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-60 lg:block" />
            <CharacterPortrait
              id="luna"
              alt={t("home.portraitAlt.luna")}
              className="-mr-4 mb-6 w-[50%] -rotate-3"
            />
            <CharacterPortrait
              id="dante"
              alt={t("home.portraitAlt.dante")}
              className="z-[1] -ml-4 w-[50%] rotate-3"
            />
          </div>
          <div className="w-full max-w-md text-center md:text-left">
            <h1>
              <span className="text-gilded block font-display text-[2.6rem] leading-tight tracking-[0.18em] uppercase md:text-6xl">
                {t("home.title")}
              </span>
              <span className="mt-3 block font-serif text-[1.4rem] leading-snug text-parchment/85 italic md:text-2xl">
                {t("home.lead")}
              </span>
            </h1>
            <StartLink className="mt-6 w-full md:w-auto md:px-10" />
            <p className="mt-3 text-sm text-mist">{t("home.ctaNote")}</p>
          </div>
        </section>

        <section className="mt-20 md:mt-10">
          <SectionHeading>{t("home.featuresTitle")}</SectionHeading>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {features.map((feature) => (
              <li key={feature.title} className="surface rounded-card p-6">
                <Icon
                  name={feature.icon}
                  className="h-8 w-8 text-gold"
                  strokeWidth={1.1}
                />
                <h3 className="mt-3 font-display text-lg text-[#f1d99a]">
                  {t(feature.title)}
                </h3>
                <p className="mt-2 leading-relaxed text-parchment/80">
                  {t(feature.text)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-20">
          <SectionHeading>{t("home.charactersTitle")}</SectionHeading>
          <dl className="mx-auto mt-8 grid max-w-3xl gap-8 text-center sm:grid-cols-2">
            <div>
              <dt className="font-display text-xl text-[#f1d99a]">Luna</dt>
              <dd className="mt-2 font-serif text-xl leading-snug text-parchment/85">
                {t("home.luna.text")}
              </dd>
            </div>
            <div>
              <dt className="font-display text-xl text-[#f1d99a]">Dante</dt>
              <dd className="mt-2 font-serif text-xl leading-snug text-parchment/85">
                {t("home.dante.text")}
              </dd>
            </div>
          </dl>
        </section>

        <section className="mx-auto mt-20 max-w-2xl">
          <SectionHeading>{t("home.faqTitle")}</SectionHeading>
          <dl className="mt-8 space-y-6">
            {faq.map((item) => (
              <div key={item.q}>
                <dt className="font-medium text-parchment">{t(item.q)}</dt>
                <dd className="mt-1.5 leading-relaxed text-parchment/75">{t(item.a)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-20 text-center">
          <p className="font-serif text-2xl leading-snug text-parchment/85 italic">
            {t("home.closing")}
          </p>
          <StartLink className="mt-6 w-full max-w-md md:w-auto md:px-10" />
        </section>
      </main>
      <footer className="relative mx-auto mt-16 max-w-5xl px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <GuideLinks className="border-t border-gold/20 pt-4" />
        <LegalLinks className="mt-2 justify-center" />
      </footer>
    </div>
  );
}
