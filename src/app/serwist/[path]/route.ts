import { randomUUID } from "node:crypto";
import { createSerwistRoute } from "@serwist/turbopack";

// Service worker собирается при `next build` и отдаётся как /serwist/sw.js (scope "/").
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } =
  createSerwistRoute({
    swSrc: "src/sw.ts",
    useNativeEsbuild: true,
    // В воркере нет process: публичный адрес CDN вшиваем при сборке.
    esbuildOptions: {
      define: {
        "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "production"),
        "process.env.NEXT_PUBLIC_ASSETS_URL": JSON.stringify(
          process.env.NEXT_PUBLIC_ASSETS_URL ?? "",
        ),
      },
    },
    globPatterns: [
      ".next/static/**/*.{js,css,woff2}",
      "public/icons/icon-192.png",
      "public/icons/icon-512.png",
    ],
    additionalPrecacheEntries: [{ url: "/offline", revision: randomUUID() }],
  });
