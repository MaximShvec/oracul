# AGENTS.md — правила для AI-агентов в проекте Oracul

## О проекте
Oracul — мистический развлекательный веб-сервис и PWA для Бразилии (затем — Латинская Америка): чат с персонажем-гадалкой (Луна) или астрологом (Данте). Таро, сонник, натальная карта, совместимость, послание дня.

Перед любой задачей прочитай документы, на которые ссылается задача:
- `docs/01-concept.md` — продукт, персонажи, стиль, монетизация
- `docs/02-tz.md` — техническое задание (FR-*, NFR-*, архитектура, модель данных, API)
- `docs/PLAN.md` — план и порядок шагов
- `docs/02-tz.md`, Приложение А — промпты персонажей и режимов

## Стек
- Платформа: **веб + PWA**, mobile-first (основной сценарий — Android-телефон в Бразилии на 4G). Нативных приложений нет; позже — Google Play через Trusted Web Activity. App Store не используем.
- **Next.js (App Router) + React + TypeScript strict + Tailwind CSS**, один пакет pnpm (без монорепо), Node 22. Структура — `docs/02-tz.md`, раздел 2.
- Серверная часть — route handlers Next.js в `src/app/api/v1/*` (runtime `nodejs`), стриминг ответов LLM через `ReadableStream` (SSE).
- БД: Supabase Postgres + Drizzle. Auth: Supabase (`@supabase/ssr`, cookie-сессия, анонимный вход).
- LLM: DeepSeek API напрямую + OpenRouter как фолбэк (оба OpenAI-совместимы), только с сервера.
- PWA: manifest + service worker (Serwist), Web Push (VAPID).
- Хостинг: сервер Vultr, общий с проектом latingame, под управлением Coolify (проект oracul: `oracul-web` — Next.js, `oracul-cdn` — видео и карты). Образ собирается в GitHub Actions → GHCR → webhook Coolify. Пока без домена — `app.216-238-102-161.sslip.io`.
- Лимиты: до боевого релиза безлимит (`LIMITS_ENABLED=false`, только учёт и защитный rate limit); перед релизом — бесплатные velas в день (запуск только с velas, без рекламы); после запуска — веб-реклама (Monetag / Adsterra и аналоги — Google AdSense недоступен разработчику из Беларуси) за интерфейсом AdsProvider; платежи — позже. Закрытой беты нет: проверяем сами и сразу выходим в продакшен.
- Рынок — только Бразилия (pt-BR), позже испаноязычная Латинская Америка. Никаких сервисов и ориентиров на СНГ.
- Состояние клиента: zustand (UI), @tanstack/react-query (сервер). Анимации: CSS / Framer Motion.
- Тесты: vitest.

## Правила кода
1. Типы и zod-схемы — в `src/lib/shared`; один источник правды для клиента и route handlers.
2. Промпты LLM живут только в `src/lib/prompts`. Не хардкодь тексты промптов в route handlers.
3. Все пользовательские строки UI — через i18n (`pt-BR` основной, плюс `es`, `en`). Никаких строк в JSX напрямую.
4. Ключи и секреты — только в серверных env. В браузер попадают только `NEXT_PUBLIC_*` (URL и публичные ключи). Модули с секретами помечай `import 'server-only'`.
5. Деньги и баланс меняет только сервер, в транзакции, с идемпотентным `ref`.
6. Не логируй тексты сообщений пользователей, данные рождения, email.
7. `src/lib/astro`, `src/lib/prompts`, `src/lib/tarot` — чистый TypeScript без React и Next.js.
8. Минимум зависимостей; бандл клиента лёгкий (mobile-first). Серверные компоненты по умолчанию, `'use client'` — только где нужен интерактив.
9. Стиль: именованные экспорты, функции вместо классов (кроме случаев, где класс оправдан), ранние return'ы. Комментарии — только для неочевидных ограничений.
10. Каждый шаг заканчивается зелёными `pnpm lint`, `pnpm typecheck`, `pnpm test`.
11. Не меняй файлы в `docs/` без явной просьбы. Если нашёл противоречие в ТЗ — сообщи в ответе.

## Сервер (Vultr + Coolify)

Сервер **общий с рабочим проектом latingame** (сайт `bichoaovivo.com`, приносит трафик). Любая ошибка на сервере бьёт по нему. Подробности инфраструктуры — `docs/02-tz.md`, раздел 10.

**Подключение**
- SSH: `ssh -o BatchMode=yes root@216.238.102.161` — вход по ключу `~/.ssh/id_ed25519` на машине разработчика, пароль не нужен и не запрашивается. Если ключ не подошёл — остановись и спроси пользователя, не перебирай другие ключи и не пытайся войти по паролю.
- Панель Coolify закрыта снаружи, только через туннель:
  `ssh -N -L 8000:127.0.0.1:8000 -L 6001:127.0.0.1:6001 -L 6002:127.0.0.1:6002 root@216.238.102.161` → http://127.0.0.1:8000
- Сервер: Ubuntu 24.04, 2 vCPU, 4 ГБ RAM + 8 ГБ swap, часовой пояс America/Sao_Paulo.

**Правила**
1. По умолчанию — **только чтение**: `docker ps`, `docker logs`, `docker stats --no-stream`, `free -h`, `df -h`, `ss -tlnp`. Любое изменяющее действие (перезапуск, удаление, правка файлов, установка пакетов, правила файрвола) — только после явного согласия пользователя в чате.
2. Деплой oracul — только через Coolify: GitHub Actions собирает образ → GHCR → webhook Coolify. Не запускай `docker run` или `docker compose` руками, не собирай образы на сервере.
3. Не ставь веб-серверы и ничего не вешай на порты 80 и 443: их держит `coolify-proxy` (Traefik).
4. **Не трогать:** ресурсы проекта latingame в Coolify и их контейнеры (`6ejcubvnqzdonathuza2dfno-*`, `umami-*`, `postgresql-*`, `qu0yx9yk5etbduwgubllzqge`), контейнеры `coolify*`, правило `iptables DOCKER-USER` (закрывает порты 8000, 6001, 6002, 8080), службу `coolify-panel-lock.service`, ufw.
5. Ресурсы oracul в Coolify: проект `oracul` → `oracul-web`, `oracul-cdn`. Ассеты лежат в `/data/oracul/assets` (загрузка — `scripts/upload-assets.sh`).
6. Секреты (ключи API, токены Coolify) — только в переменных окружения Coolify и GitHub Secrets. Не выводи их в логи и в чат, не коммить.
7. После любого изменения на сервере проверь, что `https://bichoaovivo.com` отвечает 200.

## Дизайн
- Палитра: фон `#0E0B1F`, бархат `#2A1745`, бордо `#5A1424`, золото `#C9A24B`, свеча `#F3B562`, акцент `#3FA7A3`.
- Шрифты: Cinzel (заголовки), Inter (текст). Только тёмная тема.
- Чат: персонаж сверху (~65–70% экрана), сообщения и ввод снизу.

## Команды

Node.js 22. `dev:lan` слушает `0.0.0.0` — так телефон в той же сети открывает dev-сервер.

```bash
pnpm i
pnpm dev
pnpm dev:lan
pnpm build
pnpm start
pnpm lint
pnpm typecheck
pnpm test
pnpm format
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
