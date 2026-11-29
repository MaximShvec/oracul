import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  // `pnpm dev:lan`: телефон открывает dev-сервер по адресу из локальной сети.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  async headers() {
    return [
      {
        // Браузер должен всегда видеть свежий service worker.
        source: "/serwist/:path*",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
    ];
  },
  // CDN отдаёт CORS только localhost и боевому домену. В dev манифест идёт через свой origin,
  // чтобы телефон по LAN-адресу тоже видел аватар. Видео и картинкам CORS не нужен.
  async rewrites() {
    const cdn = process.env.NEXT_PUBLIC_ASSETS_URL;
    if (process.env.NODE_ENV !== "development" || !cdn) return [];
    return [
      { source: "/dev-cdn/:path*", destination: `${cdn.replace(/\/$/, "")}/:path*` },
    ];
  },
};

export default withSerwist(withNextIntl(nextConfig));
