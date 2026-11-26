# Деплой Oracul в Coolify

Инструкция для человека. Код и файлы уже в репозитории. На сервере ничего компилировать не нужно: GitHub собирает образ, Coolify только скачивает его и перезапускает контейнер.

Сервер общий с рабочим сайтом latingame (`bichoaovivo.com`). Ошибка на нём роняет и тот сайт. Ниже есть блок «Что нельзя трогать» — его не пропускайте.

Адреса, пока нет своего домена:

- приложение: `https://app.216-238-102-161.sslip.io`
- картинки и видео: `https://cdn.216-238-102-161.sslip.io`
- образ: `ghcr.io/maximshvec/oracul-web` (теги `latest` и полный sha коммита)

`sslip.io` само направляет такое имя на IP из середины адреса. DNS покупать не нужно. Сертификат выпускает прокси Coolify.

## Что нельзя трогать

- Проект **latingame** в Coolify и его контейнеры (`6ejcubvnqzdonathuza2dfno-*`, `umami-*`, `postgresql-*`, `qu0yx9yk5etbduwgubllzqge`).
- Контейнеры `coolify*`.
- Правило файрвола `iptables DOCKER-USER` (закрывает порты 8000, 6001, 6002, 8080).
- Службу `coolify-panel-lock.service` и `ufw`.
- Порты 80 и 443: их занимает `coolify-proxy`. Свой nginx или Caddy туда ставить нельзя.
- Не нажимайте Deploy у ресурсов latingame и не меняйте их переменные.

Проверка, что сосед жив, после каждого изменения на сервере: откройте `https://bichoaovivo.com`. Должен открыться сайт, не страница ошибки.

## Что уже лежит в репозитории

| Файл                           | Зачем                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------ |
| `Dockerfile`                   | Образ приложения. Внутри уже есть проверка `GET /api/health`.                  |
| `.github/workflows/deploy.yml` | По push в `main` и по кнопке: сборка на GitHub → реестр GHCR → сигнал Coolify. |
| `deploy/cdn/nginx.conf`        | Раздача видео и картинок.                                                      |
| `scripts/upload-assets.sh`     | Заливка папки `assets-out/` на сервер.                                         |

Сборки `next build` на сервере быть не должно: она съедает память и тормозит latingame.

## 1. Открыть панель Coolify

Панель с интернета не видна. На своём компьютере, в отдельном окне терминала, оставьте висеть эту команду (её не закрывать, пока работаете в панели):

```bash
ssh -N -L 8000:127.0.0.1:8000 -L 6001:127.0.0.1:6001 -L 6002:127.0.0.1:6002 root@216.238.102.161
```

Пароль не спрашивается: вход по ключу. Если ключ не подошёл — остановитесь, не подбирайте другие ключи.

Откройте в браузере http://127.0.0.1:8000 и войдите в Coolify.

Проверка: панель открылась. `https://bichoaovivo.com` по-прежнему открывается.

## 2. Проект

В Coolify: **Projects → + Add**. Имя: `oracul`. Окружение оставьте `production`.

Дальше в этом проекте два ресурса. Оба — готовый Docker-образ, не репозиторий Git и не Dockerfile. Иначе Coolify начнёт собирать проект на сервере.

## 3. Ресурс `oracul-web`

Сначала образ должен появиться в GitHub. Если пуша в `main` с этим workflow ещё не было, на GitHub откройте **Actions → Deploy → Run workflow**. Дождитесь зелёной сборки. Пока секреты Coolify пустые, шаг webhook сам пропускается — это нормально. Образ будет здесь: `https://github.com/MaximShvec/oracul/pkgs/container/oracul-web`.

Пакет приватный. Coolify должен уметь его скачать.

1. GitHub → **Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token**. Отметьте только `read:packages`. Скопируйте токен сразу: второй раз его не покажут.
2. В проекте `oracul`: **+ New → Application**.
3. Источник: **Docker Image**. Образ: `ghcr.io/maximshvec/oracul-web:latest`.
4. Реестр приватный: адрес `ghcr.io`, логин `MaximShvec`, пароль — токен из шага 1 (не пароль от GitHub).
5. Порт контейнера: `3000`.
6. Домен: `https://app.216-238-102-161.sslip.io`.
7. Health check: включён, путь `/api/health`, порт `3000`. Успех — ответ 200.
8. **Advanced → Resource limits**: память **768 МБ**, процессор **1**. Так oracul не заберёт всю память у latingame.
9. Имя ресурса: `oracul-web`. Сохраните и нажмите Deploy.

Проверка: через минуту-две (сертификат выпускается сам) `https://app.216-238-102-161.sslip.io/api/health` показывает `{"ok":true,...}`. Если сертификат ещё не готов, подождите и обновите страницу. Порты и `coolify-proxy` не трогайте. `https://bichoaovivo.com` всё ещё открывается.

Публичные переменные `NEXT_PUBLIC_*` в этот экран не кладите: они вшиваются при сборке образа на GitHub. Смена их в Coolify ничего не меняет в браузере, пока не пересоберётся образ. Серверные секреты (ключи, база) — наоборот, только сюда и в локальный `.env.local`, в Git их не коммитить.

Когда дойдёте до базы (шаг 2.3 плана), в Environment Variables ресурса `oracul-web` добавьте:

```
DEEPSEEK_API_KEY
OPENROUTER_API_KEY
DATABASE_URL
SUPABASE_SERVICE_ROLE_KEY
CRON_SECRET
GEONAMES_USERNAME
LIMITS_ENABLED=false
LLM_DAILY_BUDGET_USD=5
```

`NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_ANON_KEY` сюда можно продублировать для порядка, но рабочие значения для браузера задаются секретами GitHub из раздела 5.

## 4. Ресурс `oracul-cdn`

Контейнер только раздаёт файлы. Картинки лежат на диске сервера, не внутри образа.

На своём компьютере, из корня репозитория:

```bash
ssh -o BatchMode=yes root@216.238.102.161 "mkdir -p /data/oracul/assets /data/oracul/cdn"
scp deploy/cdn/nginx.conf root@216.238.102.161:/data/oracul/cdn/nginx.conf
```

В том же проекте `oracul`: **+ New → Application → Docker Image**.

- Имя: `oracul-cdn`
- Образ: `nginx:alpine` (публичный, логин не нужен)
- Порт: `80`
- Домен: `https://cdn.216-238-102-161.sslip.io`
- **Persistent Storage**, два монтирования:
  - каталог хоста `/data/oracul/assets` → в контейнере `/usr/share/nginx/html`
  - файл хоста `/data/oracul/cdn/nginx.conf` → в контейнере `/etc/nginx/nginx.conf`
- **Resource limits**: память **64 МБ**, процессор можно не ограничивать отдельно или поставить `0.25`, если поле обязательное
- Deploy

Проверка: `https://cdn.216-238-102-161.sslip.io/` отвечает (404 без файла — нормально, главное не ошибка сертификата и не 502). `https://bichoaovivo.com` открывается.

Позже, когда появится `assets-out/`:

```bash
bash scripts/upload-assets.sh
```

Флаг `--delete` стирает на сервере файлы, которых уже нет локально. Без флага он только добавляет и обновляет. Нужен `rsync` (в Git Bash на Windows его часто нет — тогда WSL или MSYS2).

Проверка ассетов: `https://cdn.216-238-102-161.sslip.io/characters/manifest.json` открывается и сертификат валидный.

## 5. Секреты GitHub

Репозиторий → **Settings → Secrets and variables → Actions → New repository secret**.

Обязательно для автодеплоя:

| Секрет           | Откуда взять                                                                                                                                                                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEPLOY_SSH_KEY` | Приватный ключ (файл целиком, с BEGIN/END). Он работает только для пользователя `oracul-deploy` на сервере: `authorized_keys` содержит `restrict,command="/usr/local/bin/oracul-deploy"`, поэтому ключ умеет запускать один скрипт и не даёт shell. Токен Coolify в GitHub не хранится. |

Серверная часть (один раз, под root): пользователь `oracul-deploy`, скрипт `/usr/local/bin/oracul-deploy` (POST на `http://127.0.0.1:8000/api/v1/deploy?uuid=<uuid oracul-web>&force=false` с токеном из `/etc/oracul-deploy.token`, права `0640 root:oracul-deploy`) и публичный ключ в `/home/oracul-deploy/.ssh/authorized_keys`. Токен Coolify — с правом deploy, создаётся в **Keys & Tokens → API tokens**.

Проверка с машины разработчика: `ssh -i <приватный ключ> oracul-deploy@216.238.102.161` — ответ `deployment queued`.

Публичные значения, они попадают в браузерный бандл при сборке:

| Секрет                          | Значение сейчас                                                                                                                  |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`           | `https://app.216-238-102-161.sslip.io`                                                                                           |
| `NEXT_PUBLIC_ASSETS_URL`        | `https://cdn.216-238-102-161.sslip.io`                                                                                           |
| `NEXT_PUBLIC_SUPABASE_URL`      | URL проекта Supabase (шаг 2.3 плана). Пока базы нет, секрет можно не создавать: текущая сборка `/api/health` от него не зависит. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key того же проекта. Тоже можно отложить до шага 2.3.                                                                       |

После сохранения секретов ещё раз **Actions → Deploy → Run workflow** (или любой push в `main`). В логе шаг Trigger Coolify должен вызвать webhook, а в Coolify у `oracul-web` появиться новый деплой.

Деплой стартует только после зелёных lint, typecheck и test (job `check` в `deploy.yml`).

## Гороскопы дня (Scheduled Task)

Роут `POST /api/v1/cron/daily` раз в сутки заполняет таблицу `daily_messages`: 12 знаков на pt-BR по реальным транзитам. Без него гороскоп всё равно появится, но его придётся генерировать при первом открытии карточки у первого пользователя. Повторный запуск ничего не дублирует: готовые знаки пропускаются, а второй одновременный запуск получает `409 busy` (advisory lock Postgres).

`CRON_SECRET` уже в Environment Variables `oracul-web`. Если ещё нет: `openssl rand -hex 32`, значение вписать в Coolify и перезапустить ресурс.

В `oracul-web`: **Scheduled Tasks → Add**.

- Имя: `daily-horoscope`
- Frequency: `0 3 * * *` (03:00 UTC = 00:00 в Сан-Паулу, стартует новый день)
- Container: `oracul-web`
- Command:

```bash
node -e "fetch('http://127.0.0.1:3000/api/v1/cron/daily',{method:'POST',headers:{authorization:'Bearer '+process.env.CRON_SECRET}}).then(async r=>{console.log(r.status,await r.text());process.exit(r.ok?0:1)}).catch(e=>{console.error(e.message);process.exit(1)})"
```

В образе на Alpine нет `curl`, поэтому используется `node`. Секрет читается из окружения контейнера и в команде не хранится.

Проверка вручную, с машины разработчика (секрет подставьте сами, в историю оболочки его лучше не класть):

```bash
curl -sS -X POST -H "Authorization: Bearer $CRON_SECRET" https://app.216-238-102-161.sslip.io/api/v1/cron/daily
```

Ответ `{"ok":true,"status":"done","date":"…","created":12,"skipped":0,"failed":0}`. Второй вызов: `created: 0, skipped: 12`. Для дозаполнения конкретной даты добавьте `?date=YYYY-MM-DD`. Ответ `207` значит, что часть знаков не сгенерировалась (смотрите логи): повторите вызов, готовые знаки он пропустит. Без заголовка или с чужим секретом — `401`.

## 6. Как понять, что всё живое

1. GitHub Actions: workflow **Deploy** зелёный, в пакетах есть `oracul-web`.
2. `https://app.216-238-102-161.sslip.io/api/health` → JSON с `"ok": true`.
3. `https://cdn.216-238-102-161.sslip.io/` открывается по HTTPS (файл не обязателен).
4. `https://bichoaovivo.com` открывается.
5. В Coolify у обоих ресурсов лимиты на месте: web 768 МБ / 1 CPU, cdn 64 МБ.

Дальше по плану — проект Supabase (шаг 2.3) и переменные из раздела 3. Пока их нет, приложение отвечает на health, но база и вход не работают. Это ожидаемо.
