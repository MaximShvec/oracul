import { getTranslations } from "next-intl/server";

const titles = {
  onboarding: "onboardingTitle",
  chat: "chatTitle",
  tarot: "tarotTitle",
  dreams: "dreamsTitle",
  chart: "chartTitle",
  profile: "profileTitle",
} as const;

const leads = {
  onboarding: "onboardingLead",
  chat: "chatLead",
  tarot: "tarotLead",
  dreams: "dreamsLead",
  chart: "chartLead",
  profile: "profileLead",
} as const;

export async function FramePage({ page }: { page: keyof typeof titles }) {
  const t = await getTranslations("app");
  return (
    <main className="flex min-h-[70dvh] flex-col justify-end px-6 pb-8">
      <p className="font-display text-xs tracking-[0.35em] text-gold/70">{t("brand")}</p>
      <h1 className="mt-3 font-display text-4xl text-gold">{t(titles[page])}</h1>
      <p className="mt-4 max-w-sm font-serif text-xl leading-relaxed text-candle">
        {t(leads[page])}
      </p>
    </main>
  );
}
