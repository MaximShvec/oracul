import Link from "next/link";
import type { ReactNode } from "react";
import { LegalLinks } from "@/components/legal/legal-links";
import { EntryPreloader } from "@/components/scene/entry-preloader";
import { Ornament } from "@/components/ui/ornament";
import { t } from "@/i18n";
import { siteUrl } from "@/lib/seo/site";
import { GuideLinks } from "./guide-links";

export type Crumb = { name: string; path: string };

function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", ...data }),
      }}
    />
  );
}

/** Каркас страниц справочника: крошки, заголовок, разметка schema.org, подвал. */
export function GuidePage({
  title,
  lead,
  trail,
  article = false,
  children,
}: {
  title: string;
  lead?: string;
  /** Путь от главной до текущей страницы включительно. */
  trail: Crumb[];
  article?: boolean;
  children: ReactNode;
}) {
  const crumbs = [{ name: t("guide.home"), path: "/" }, ...trail];
  const current = crumbs[crumbs.length - 1];
  return (
    <div className="grain overflow-x-clip">
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map((crumb, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: crumb.name,
            item: siteUrl(crumb.path),
          })),
        }}
      />
      {article && current ? (
        <JsonLd
          data={{
            "@type": "Article",
            headline: title,
            inLanguage: "pt-BR",
            mainEntityOfPage: siteUrl(current.path),
            author: { "@type": "Organization", name: "Oracul", url: siteUrl("/") },
            publisher: { "@type": "Organization", name: "Oracul", url: siteUrl("/") },
          }}
        />
      ) : null}
      <main className="mx-auto w-full max-w-3xl px-6 pt-[max(1rem,env(safe-area-inset-top))]">
        <nav aria-label={t("guide.breadcrumb")} className="text-sm text-mist">
          <ol className="flex flex-wrap items-center gap-x-2">
            {crumbs.map((crumb, index) => (
              <li key={crumb.path} className="flex items-center gap-x-2">
                {index > 0 ? <span aria-hidden>›</span> : null}
                {crumb === current ? (
                  <span aria-current="page">{crumb.name}</span>
                ) : (
                  <Link
                    href={crumb.path}
                    className="inline-flex min-h-11 items-center underline decoration-gold/30 underline-offset-4 hover:text-parchment"
                  >
                    {crumb.name}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="text-gilded mt-4 text-center font-display text-[2rem] leading-[1.15] md:text-5xl">
          {title}
        </h1>
        <Ornament className="mx-auto mt-3 max-w-60" />
        {lead ? (
          <p className="mx-auto mt-5 max-w-xl text-center font-serif text-xl leading-snug text-parchment/85">
            {lead}
          </p>
        ) : null}
        {children}
        <p className="mt-14 text-center text-sm text-mist">{t("guide.note")}</p>
      </main>
      <footer className="mx-auto mt-8 max-w-3xl px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <GuideLinks className="border-t border-gold/20 pt-4" />
        <LegalLinks className="mt-2 justify-center" />
      </footer>
    </div>
  );
}

export function GuideSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-9">
      <h2 className="font-display text-xl text-[#f1d99a]">{title}</h2>
      <div className="mt-2 text-[1.05rem] leading-relaxed text-parchment/85">
        {children}
      </div>
    </section>
  );
}

export function GuideCta({
  text,
  button,
  href,
}: {
  text: string;
  button: string;
  href: string;
}) {
  return (
    <aside className="surface mt-12 rounded-card p-7 text-center">
      <p className="mx-auto max-w-md font-serif text-xl leading-snug text-parchment/90">
        {text}
      </p>
      <Link
        href={href}
        prefetch={false}
        className="btn btn-primary mt-5 w-full sm:w-auto sm:px-10"
      >
        {button}
        <EntryPreloader brand={t("home.title")} text={t("home.opening")} />
      </Link>
    </aside>
  );
}

export function GuideList({
  title,
  items,
  all,
}: {
  title: string;
  items: { name: string; path: string }[];
  all?: Crumb;
}) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-xl text-[#f1d99a]">{title}</h2>
      <ul className="mt-4 flex flex-wrap gap-2.5">
        {items.map((item) => (
          <li key={item.path}>
            <Link href={item.path} prefetch={false} className="chip">
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
      {all ? (
        <Link
          href={all.path}
          className="mt-3 inline-flex min-h-11 items-center text-gold underline decoration-gold/30 underline-offset-4"
        >
          {all.name}
        </Link>
      ) : null}
    </section>
  );
}
