import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { AnalyticsProvider } from "@/components/analytics/analytics-provider";
import { AppProviders } from "@/components/app/app-providers";
import { AppShell } from "@/components/app/app-shell";
import { PwaProvider } from "@/components/pwa/pwa-provider";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AppProviders>
        <AnalyticsProvider>
          <PwaProvider>
            <AppShell>{children}</AppShell>
          </PwaProvider>
        </AnalyticsProvider>
      </AppProviders>
    </NextIntlClientProvider>
  );
}
