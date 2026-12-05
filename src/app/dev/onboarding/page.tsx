import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { AppProviders } from "@/components/app/app-providers";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";

export default async function OnboardingDevPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AppProviders>
        <div className="grain mx-auto max-w-[480px]">
          <OnboardingFlow />
        </div>
      </AppProviders>
    </NextIntlClientProvider>
  );
}
