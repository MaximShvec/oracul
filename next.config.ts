import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";
import { posthogAssetsHost } from "./src/lib/analytics/config";
import { withSentryConfig } from "@sentry/nextjs/config";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  // PostHog ходит на /ingest/*; без этого Next обрежет слэш и запрос сломается.
  skipTrailingSlashRedirect: true,
  // geo-tz читает .dat через __dirname: в бандле путь ломается (/ROOT/...), а standalone-трейс
  // файл не видит. Пакет оставляем внешним и кладём в образ только нужные данные.
  serverExternalPackages: ["geo-tz"],
  outputFileTracingIncludes: {
    "/api/v1/geo/search": ["./node_modules/geo-tz/data/timezones-1970.geojson.*"],
  },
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
    const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
    const rules = [
      {
        source: "/ingest/static/:path*",
        destination: `${posthogAssetsHost(host)}/static/:path*`,
      },
      { source: "/ingest/:path*", destination: `${host}/:path*` },
    ];
    const cdn = process.env.NEXT_PUBLIC_ASSETS_URL;
    if (process.env.NODE_ENV === "development" && cdn) {
      rules.push({
        source: "/dev-cdn/:path*",
        destination: `${cdn.replace(/\/$/, "")}/:path*`,
      });
    }
    return rules;
  },
};

// Без SENTRY_AUTH_TOKEN сборка идёт как обычно, только без загрузки source maps.
export default withSentryConfig(withSerwist(withNextIntl(nextConfig)), {
  silent: !process.env.CI,
  telemetry: false,
  widenClientFileUpload: true,
  sourcemaps: { deleteSourcemapsAfterUpload: true },
});
