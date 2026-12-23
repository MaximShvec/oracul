import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  GuideCta,
  GuideList,
  GuidePage,
  GuideSection,
} from "@/components/guide/guide-page";
import { t } from "@/i18n";
import { dreamPages } from "@/lib/seo/content";
import { metaDescription } from "@/lib/seo/parse";
import { dreamsHub } from "@/lib/seo/site";

type Props = { params: Promise<{ sonho: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await dreamPages()).map((page) => ({ sonho: page.slug }));
}

async function find(props: Props) {
  const { sonho } = await props.params;
  const pages = await dreamPages();
  const page = pages.find((entry) => entry.slug === sonho);
  if (!page) notFound();
  return { page, pages };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page } = await find(props);
  return {
    title: `${page.title}: ${t("guide.dreamMeta")}`,
    description: metaDescription(page.resumo),
    alternates: { canonical: `${dreamsHub}/${page.slug}` },
  };
}

export default async function DreamPage(props: Props) {
  const { page, pages } = await find(props);
  const related = pages
    .filter((other) => other.category === page.category && other !== page)
    .map((other) => ({ name: other.title, path: `${dreamsHub}/${other.slug}` }));

  return (
    <GuidePage
      article
      title={page.title}
      lead={page.resumo}
      trail={[
        { name: t("guide.dreams"), path: dreamsHub },
        { name: page.title, path: `${dreamsHub}/${page.slug}` },
      ]}
    >
      <section className="mt-10">
        <h2 className="font-display text-xl text-[#f1d99a]">{t("guide.variants")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {page.variants.map((variant) => (
            <article key={variant.title} className="surface rounded-card p-5">
              <h3 className="font-display text-base text-[#f1d99a]">{variant.title}</h3>
              <p className="mt-2 leading-relaxed text-parchment/85">{variant.text}</p>
            </article>
          ))}
        </div>
      </section>
      <GuideSection title={t("guide.dreamQuestion")}>
        <p className="font-serif text-xl italic">{page.pergunta}</p>
      </GuideSection>
      <GuideCta
        text={t("guide.dreamCta")}
        button={t("guide.dreamButton")}
        href="/sonhos"
      />
      <GuideList
        title={t("guide.moreDreams")}
        items={related}
        all={{ name: t("guide.allDreams"), path: dreamsHub }}
      />
    </GuidePage>
  );
}
