# Oracul

Веб-сервис и PWA: таро, сонник и натальная карта. Рынок — Бразилия.

## База

Схема — Drizzle, `src/lib/db/schema.ts`. Миграции лежат в `drizzle/`. Подключение — `DATABASE_URL` в `.env.local` (Supabase, режим Session pooler). Тот же URL потом ставится в Coolify у ресурса `oracul-web`. В git строку не кладите.

```bash
pnpm db:generate   # пересобрать SQL после правки схемы
pnpm db:migrate    # применить drizzle/ к DATABASE_URL
pnpm db:seed       # тестовый пользователь (нужны уже применённые миграции)
```

`db:migrate` создаёт таблицы, включает RLS (читать свои строки может только владелец, писать из браузера нельзя) и триггер: новый `auth.users` получает `profiles` и `wallets` с балансом 0. Если команда падает, пришлите текст ошибки — без `DATABASE_URL` она не к чему подключаться.
