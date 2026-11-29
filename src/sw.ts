/// <reference lib="webworker" />
import {
  CacheableResponsePlugin,
  CacheFirst,
  ExpirationPlugin,
  NetworkOnly,
  Serwist,
  StaleWhileRevalidate,
  type PrecacheEntry,
  type SerwistGlobalConfig,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const cdn = process.env.NEXT_PUBLIC_ASSETS_URL;
const cdnOrigin = cdn ? new URL(cdn).origin : null;
const IMAGE = /\.(?:png|jpe?g|webp|avif|svg)$/i;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    // Ответы LLM, сессия и баланс — только сеть. Видео не кэшируем вовсе: нет правила — нет кэша.
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/api/"),
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ url }) => url.hostname.endsWith("gstatic.com"),
      handler: new CacheFirst({
        cacheName: "fonts",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 * 365 }),
        ],
      }),
    },
    // Постеры персонажей и карты таро с CDN: перекрёстный origin, ответ может быть opaque (статус 0).
    {
      matcher: ({ url, sameOrigin }) =>
        !sameOrigin && url.origin === cdnOrigin && IMAGE.test(url.pathname),
      handler: new StaleWhileRevalidate({
        cacheName: "cdn-images",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 }),
        ],
      }),
    },
    {
      matcher: ({ url, sameOrigin }) =>
        sameOrigin && (url.pathname.startsWith("/icons/") || IMAGE.test(url.pathname)),
      handler: new StaleWhileRevalidate({
        cacheName: "local-images",
        plugins: [
          new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 30 }),
        ],
      }),
    },
    // Страницы всегда с сети; без сети отдаём заглушку из прекэша.
    {
      matcher: ({ request }) => request.mode === "navigate",
      handler: new NetworkOnly(),
    },
  ],
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();
