import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { t } from "@/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: t("home.title"),
  description: t("home.description"),
};

export const viewport: Viewport = {
  themeColor: "#0E0B1F",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-background font-sans text-gold antialiased">
        {children}
      </body>
    </html>
  );
}
