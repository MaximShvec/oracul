import type { MetadataRoute } from "next";
import { t } from "@/i18n";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: t("pwa.name"),
    short_name: t("home.title"),
    description: t("home.description"),
    lang: "pt-BR",
    dir: "ltr",
    start_url: "/chat",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0E0B1F",
    theme_color: "#0E0B1F",
    categories: ["entertainment", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
      {
        src: "/screenshots/splash.webp",
        sizes: "1080x1920",
        type: "image/webp",
        form_factor: "narrow",
        label: t("pwa.screenshotWelcome"),
      },
      {
        src: "/screenshots/cards.webp",
        sizes: "1080x1920",
        type: "image/webp",
        form_factor: "narrow",
        label: t("pwa.screenshotCards"),
      },
    ],
  };
}
