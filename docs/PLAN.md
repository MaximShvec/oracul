# Oracul — План работ

Это единственный рабочий документ: шаги идут строго по порядку и включают код, генерацию арта, создание аккаунтов и ручные действия. Справочные документы, на которые ссылаются шаги:
- [01-concept.md](01-concept.md) — продукт, персонажи, стиль, монетизация;
- [02-tz.md](02-tz.md) — техническое задание; **Приложение А** — промпты персонажей.

**Продукт:** веб-сервис + PWA на Next.js для Бразилии. Один проект, один Docker-образ, один деплой. Серверная часть — route handlers Next.js (`/api/v1/*`). Нативных приложений нет; Google Play — позже, через Trusted Web Activity (обёртка над той же PWA). App Store не используем: пользователи iPhone ставят PWA.

## Как работать с планом

| Метка | Кто делает | Что делать |
|---|---|---|
| ✋ **ВЫ** | Вы | Выполнить инструкцию по пунктам |
| 🤖 **АГЕНТ** | AI-агент в Cursor | Открыть **новый** чат, вставить промпт из блока целиком, дождаться результата, проверить «Готово, когда», закоммитить |
| 🎨 **ГЕНЕРАЦИЯ** | Вы, в генераторе изображений или видео | Использовать промпты из блока |
| ⏩ | Шаг можно делать параллельно со следующими | — |

Отмечайте выполненное: `- [ ]` → `- [x]`.

**Общие плейсхолдеры для арта** (подставляются в промпты этапа 1):
- `[STYLE]` = `cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic`
- `[SAFE]` = `tasteful, elegant, suggestive but not explicit, fully clothed, no nudity`
- Негативный промпт (где поддерживается): `nudity, nipples, lingerie, underwear, see-through clothing, explicit, deformed hands, extra fingers, text, watermark, logo, cartoon, anime, 3d render, plastic skin, oversaturated`

**Переменные окружения** (полный список — в `.env.example` после шага 0.3):
- серверные (секреты): только в `.env.local` локально и в env ресурса `oracul-web` в Coolify;
- `NEXT_PUBLIC_*` (публичные): вшиваются в сборку, поэтому дублируются в GitHub → Settings → Secrets and variables → Actions.

---

# ЭТАП 0. Старт (1–2 дня)

### - [x] 0.1 ✋ Проверить, какие сервисы доступны из вашей страны
Проверено 20.11.2026 для разработчика из Беларуси (физлицо, оплата зарубежной картой):

| Сервис | Статус | Что важно |
|---|---|---|
| Google Play Console | ✅ доступен | Личный аккаунт без юрлица; белорусский паспорт + подтверждение адреса; имя и адрес в платёжном профиле должны совпадать с документами; карта — на ваше имя. Понадобится на этапе 8 (TWA) |
| Google AdSense / AdMob / Ad Manager | ❌ закрыт | С 13.12.2024 Google не регистрирует новые аккаунты из Беларуси. Заменяем веб-сетями, работающими с физлицами по всему миру (этап 7) |
| Apple Developer | ⚠️ не нужен | App Store не планируем; iPhone — через PWA |
| Supabase, OpenRouter, DeepSeek, Vultr, GitHub | ✅ | Работают с зарубежной картой |

Правило для всех регистраций: **страна, имя и адрес — настоящие и совпадают с документами.** VPN не меняет страну аккаунта: её определяют платёжный профиль и документы. Указанная «чужая» страна при белорусском паспорте приводит к провалу верификации или бану без возврата денег.

### - [x] 0.2 ✋ Локальное окружение и репозиторий
1. Установите: Node.js 22 LTS, pnpm (`npm i -g pnpm`), Git, ffmpeg (`winget install Gyan.FFmpeg`).
2. Создайте приватный репозиторий на GitHub `oracul` и свяжите с папкой `D:\work\oracul`:
   ```
   git init && git add . && git commit -m "docs: concept, tz, plan"
   git branch -M main && git remote add origin <url> && git push -u origin main
   ```
3. Для проверки с телефона во время разработки достаточно браузера: либо dev-сервер в локальной сети (`pnpm dev:lan`, адрес покажет консоль), либо dev-адрес на сервере после шага 2.2.

### - [x] 0.3 🤖 Проект Next.js
```
Прочитай AGENTS.md и docs/02-tz.md (разделы 1, 2).

Задача: создай проект Next.js по структуре из ТЗ (раздел 2) в корне репозитория (один пакет, без монорепо).
- Next.js последней стабильной версии, App Router, src/, TypeScript strict, Tailwind CSS, pnpm, Node 22. output: 'standalone' в next.config.
- Группы маршрутов: src/app/(marketing) — пока одна страница-заглушка «/», src/app/(app) — пустой layout, src/app/api/health/route.ts → { ok: true, version }.
- Папки src/lib/{shared,astro,prompts,llm,tarot,db,billing,safety} с index.ts; правило ESLint (no-restricted-imports): src/lib/astro, prompts, tarot не импортируют react и next.
- ESLint (flat config) + Prettier; скрипты: dev, dev:lan (next dev -H 0.0.0.0), build, start, lint, typecheck, test (vitest), format.
- .editorconfig; .gitignore уже есть — дополни при необходимости, .env.local не трогай (в нём уже лежит DEEPSEEK_API_KEY).
- .env.example: серверные DEEPSEEK_API_KEY, OPENROUTER_API_KEY, DATABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET, GEONAMES_USERNAME, LIMITS_ENABLED=false, LLM_DAILY_BUDGET_USD=5; публичные NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_ASSETS_URL.
- src/lib/env.ts: валидация env через zod, раздельно server (с import 'server-only') и client.
- GitHub Actions ci.yml: lint + typecheck + test на push и PR.
- Не трогай docs/. Дополни раздел «Команды» в AGENTS.md реальными командами.

Готово, когда: `pnpm i && pnpm lint && pnpm typecheck && pnpm test && pnpm build` проходят; `pnpm dev` открывает заглушку; GET /api/health отвечает ok.
```

### - [x] 0.4 ✋ Ключи LLM
1. Ключ DeepSeek уже лежит в `.env.local` в корне проекта (файл в `.gitignore`). **Не присылайте ключи в чат** — новые ключи вписывайте в этот же файл.
2. В кабинете platform.deepseek.com поставьте лимит или пополняйте баланс небольшими суммами.
3. Аккаунт OpenRouter заводится в шаге 1.1 (генерация арта), ключ API от него понадобится позже — для фолбэка LLM.

Тест моделей на португальском перенесён в этап 3 (шаги 3.8 и 3.9): он нужен перед ревью характера персонажей, а не на старте.

---

# ЭТАП 1. Персонажи и арт (недели 1–3, ⏩ параллельно с этапами 2–3)

Пока агенты пишут фундамент (этап 2), вы делаете арт. Порядок внутри этапа важен: стиль → лицо → стабильность лица → кадры → видео.

Все картинки и видео вы генерируете сами в интерфейсе **OpenRouter** — отдельные сервисы (fal.ai, Kling, Midjourney) не нужны. Агенты в этом этапе ничего не генерируют и не тратят деньги. Бюджет этапа ≈ $25–50: ~200 картинок по $0.01–0.10 и ~60 попыток видео по $0.2–0.6.

**Как работать с промптами:** плейсхолдеры `[STYLE]`, `[SAFE]`, `[LUNA]`, `[DANTE]` в промптах замените их текстом из начала плана и шага 1.3 — модель о них не знает. Негативный промпт вставляйте, только если у модели есть для него отдельное поле.

**Как экономить:** черновики и подбор промпта — на дешёвых моделях (Seedream 5.0 Flash, FLUX 3 Image Klein, ~$0.01 за картинку), финальные варианты — на дорогих. По 2–4 картинки за запуск, а не по 10.

**Если непонятно или не получается:** пришлите агенту в чат скриншот (результат, ошибку, экран настроек) и вопрос. Агент подскажет, что поправить в промпте, какую модель взять или какой вариант лучше по критериям шага.

**Какие модели для чего** (актуальный список — openrouter.ai/models, фильтр Image / Video):

| Задача | Модели | Замечание |
|---|---|---|
| Новые образы, мудборд, портреты | Seedream 5.0 Pro, FLUX.2 Pro, Grok Imagine Image 2.0 | Спокойно относятся к «приличной откровенности» |
| То же лицо, другой ракурс или эмоция (редактирование по образцу) | Nano Banana 2, FLUX.2 Pro / Max, Seedream 5.0, Qwen Image 3 | Google и OpenAI чаще отказывают на декольте — тогда FLUX или Seedream |
| Иконка, фоны, рубашка карт | Recraft V4, GPT Image 2, любая из выше | — |
| Видео-петли (нужен режим «первый + последний кадр», 9:16) | Veo 3.1 Lite (самая дешёвая, ~$0.18 за 6 с), Seedance 2.0 Fast / Mini, Hailuo 3 Max, Wan 3.0 | Звук выключаем — он не нужен и дороже |

### - [x] 1.1 ✋ OpenRouter
1. openrouter.ai → регистрация → Credits: пополните на $20–30 (дальше — по мере расхода).
2. Генерируете в веб-интерфейсе OpenRouter (Chat): выбираете модель, вставляете промпт, при необходимости прикрепляете картинку-образец, скачиваете результат в нужную папку `assets-src/…`.
3. Если модель отвечает ошибкой «No endpoints found matching your data policy», откройте Settings → Privacy и разрешите провайдеров, которым это нужно (касается части моделей ByteDance и Alibaba). Для генерации арта это безопасно: в промптах нет личных данных.
4. Ключ API (Keys → Create key, с лимитом расходов) понадобится позже — для фолбэка LLM и теста моделей (шаги 3.2, 3.8). Его впишете в `.env.local` как `OPENROUTER_API_KEY=...`; в чат ключ не присылайте.

### - [x] 1.2 🎨 Мудборд
Сгенерируйте 20–40 изображений (модели: Seedream 5.0 Pro, FLUX.2 Pro), отберите 5–8 в `assets-src/moodboard/`. Это эталон стиля.
```
A mysterious fortune teller's room at night, dozens of melting candles, tarot cards scattered on a velvet burgundy tablecloth, crystal ball, dried herbs, gold jewelry, moonlight through an arched window, incense smoke swirling, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, no people
```
```
A dark astrologer's study, antique brass astrolabe, star charts pinned to the wall, open leather books, candles, deep indigo shadows, gold reflections, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, no people
```
```
Abstract mystical background, deep night indigo fading into velvet purple, golden constellations, faint smoke, floating golden dust particles, vertical 9:16 composition, minimal, elegant
```
Соотношение сторон для всех трёх — 9:16.

### - [x] 1.3 🎨 Дизайн персонажей
Модели: Seedream 5.0 Pro, FLUX.2 Pro, Grok Imagine Image 2.0 (сравните, какая лучше держит стиль мудборда; лучший кадр мудборда можно подать как референс стиля). Сделайте по 30–60 вариантов каждого, выберите каноничный портрет → `assets-src/characters/<luna|dante>/canon.png`.

Настройки: 9:16, разрешение 2K, формат png (если есть). Промпты ниже готовы целиком — копируйте как есть. Если у модели есть поле Negative prompt, вставьте туда негатив из начала плана.

**Луна — основной вариант:**
```
Portrait of a captivating Brazilian woman in her late twenties, warm tan skin, long dark wavy hair with a few loose strands, amber-green eyes with a knowing gaze, full lips with a subtle smile, delicate gold hoop earrings, layered gold necklaces with a crescent moon pendant, wearing an off-the-shoulder deep burgundy velvet dress with a low neckline, gold bangles, sitting at a candlelit table with tarot cards, leaning slightly toward the viewer, mysterious seductive gaze directly at camera, upper body framing, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, tasteful, elegant, suggestive but not explicit, fully clothed, no nudity
```
**Луна — кудрявые волосы:**
```
Portrait of a captivating Brazilian woman in her late twenties, warm tan skin, long dark curly hair, amber-green eyes with a knowing gaze, full lips with a subtle smile, delicate gold hoop earrings, layered gold necklaces with a crescent moon pendant, wearing an off-the-shoulder deep burgundy velvet dress with a low neckline, gold bangles, sitting at a candlelit table with tarot cards, leaning slightly toward the viewer, mysterious seductive gaze directly at camera, upper body framing, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, tasteful, elegant, suggestive but not explicit, fully clothed, no nudity
```
**Луна — изумрудное платье:**
```
Portrait of a captivating Brazilian woman in her late twenties, warm tan skin, long dark wavy hair with a few loose strands, amber-green eyes with a knowing gaze, full lips with a subtle smile, delicate gold hoop earrings, layered gold necklaces with a crescent moon pendant, wearing an emerald green satin dress with a plunging neckline and long sleeves, gold bangles, sitting at a candlelit table with tarot cards, leaning slightly toward the viewer, mysterious seductive gaze directly at camera, upper body framing, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, tasteful, elegant, suggestive but not explicit, fully clothed, no nudity
```
**Луна — с шарфом на волосах:**
```
Portrait of a captivating Brazilian woman in her late twenties, warm tan skin, long dark wavy hair partly covered by a sheer burgundy scarf, amber-green eyes with a knowing gaze, full lips with a subtle smile, delicate gold hoop earrings, layered gold necklaces with a crescent moon pendant, wearing an off-the-shoulder deep burgundy velvet dress with a low neckline, gold bangles, sitting at a candlelit table with tarot cards, leaning slightly toward the viewer, mysterious seductive gaze directly at camera, upper body framing, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, tasteful, elegant, suggestive but not explicit, fully clothed, no nudity
```

**Данте — основной вариант:**
```
Portrait of a handsome Latin man in his early thirties, olive skin, dark tousled hair, short well-groomed stubble, intense dark brown eyes, strong jawline, subtle constellation tattoos on his forearm and collarbone, silver rings, wearing a black linen shirt unbuttoned to mid-chest, sleeves rolled up, a thin silver chain with a small sun pendant, sitting at a dark wooden desk with an antique astrolabe and candles, leaning back confidently, calm intense gaze directly at camera, faint knowing smile, upper body framing, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, tasteful, elegant, suggestive but not explicit, fully clothed, no nudity
```
**Данте — бордовая шёлковая рубашка:**
```
Portrait of a handsome Latin man in his early thirties, olive skin, dark tousled hair, short well-groomed stubble, intense dark brown eyes, strong jawline, subtle constellation tattoos on his forearm and collarbone, silver rings, wearing a dark burgundy silk shirt with an open collar, a thin silver chain with a small sun pendant, sitting at a dark wooden desk with an antique astrolabe and candles, leaning back confidently, calm intense gaze directly at camera, faint knowing smile, upper body framing, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, tasteful, elegant, suggestive but not explicit, fully clothed, no nudity
```
**Данте — длинное тёмное пальто:**
```
Portrait of a handsome Latin man in his early thirties, olive skin, dark tousled hair, short well-groomed stubble, intense dark brown eyes, strong jawline, subtle constellation tattoos on his collarbone, silver rings, wearing a long dark coat over a black linen shirt unbuttoned to mid-chest, a thin silver chain with a small sun pendant, sitting at a dark wooden desk with an antique astrolabe and candles, leaning back confidently, calm intense gaze directly at camera, faint knowing smile, upper body framing, cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, volumetric smoke, soft rim light, shallow depth of field, film grain, 85mm lens, moody, mysterious, high detail, photorealistic, tasteful, elegant, suggestive but not explicit, fully clothed, no nudity
```

Описания внешности `[LUNA]` и `[DANTE]` для следующих шагов — это части промптов выше от «a captivating Brazilian woman…» до «gold bangles» и от «a handsome Latin man…» до «sun pendant».

**Критерии выбора:**
1. Лицо узнаваемо в миниатюре 200 px.
2. Взгляд в камеру.
3. Руки нормальные или не видны.
4. Нет наготы и белья.
5. Выглядит как бразилец, а не как американец.

### - [x] 1.4 🎨 Стабильность лица
Нужно 10–15 изображений каждого персонажа с одним и тем же лицом: разные ракурсы и выражения, тот же наряд. Это проверка, что выбранная модель удерживает лицо, и запас референсов для следующих шагов.

Редактирование по образцу (Nano Banana 2, FLUX.2 Pro, Seedream 5.0): подайте `canon.png` как референс и пишите:
```
Same woman, same face, same hairstyle, same outfit. Change: [three-quarter view looking left | close-up of face | waist-up, hands resting on tarot cards | looking down at the cards | soft laughing]. Keep lighting and background style. Photorealistic.
```
Если лицо «плывёт» — подавайте 2–3 удачных кадра сразу (FLUX.2 и Seedream принимают несколько референсов): так лицо держится заметно лучше. Отдельное обучение модели на персонажа (LoRA) не требуется.
Проверка: из 10 генераций лицо узнаётся в 8. Лучшие кадры → `assets-src/characters/<id>/refs/`.

### - [x] 1.5 🎨 Ключевые кадры состояний (9:16, ≥1080×1920)
**Зачем.** В чате персонаж — это короткие видео-петли (шаг 1.6): «ждёт», «говорит», «думает», «тасует карты», «улыбается», «удивлён», «сочувствует». Приложение переключает их по ходу разговора. Каждое видео делается из картинки-кадра: видео-модель «оживляет» её. Чтобы переключение было незаметным, **на всех 7 кадрах должны совпадать камера, поза, фон и свет** — меняются только лицо и руки. Поэтому сначала делаем один базовый кадр `idle`, а остальные 6 — правкой именно этого `idle`, а не с нуля.

Кадры из `refs/` (шаг 1.4) для этого не годятся: у них разные ракурсы и кадрирование. Они нужны только как образец лица.

**Модель и настройки:** Seedream 5.0 Pro (если не держит позу при правке — Nano Banana 2). 9:16, 2K, png. Негатив (если есть поле) — из начала плана.

**Как кадр будет стоять в чате:** верхние ~65–70% экрана — персонаж, нижние ~30% закрыты сообщениями. Поэтому лицо — в верхней трети кадра, над головой немного пустого места, руки и стол — в нижней части (их частично перекроет чат, это нормально).

#### Шаг А. Базовый кадр `idle` (по одному на персонажа)

Референсы: **2 картинки** — `canon.png` и `refs/canon1.png`. Больше не нужно.

`idle` Луны → `assets-src/characters/luna/frames/idle.png`:
```
Same woman as in the reference images: same face, same long dark wavy hair, same off-the-shoulder deep burgundy velvet dress with low neckline, same gold hoop earrings, layered gold necklaces with crescent moon pendant and gold bangles. Vertical 9:16 cinematic shot, static front camera at eye level, she sits centered behind a round table covered with burgundy velvet, tarot deck and three candles on the table, dark mystical room with soft smoke behind her. Waist-up framing, her face in the upper third of the frame, some empty space above her head, both hands resting calmly on the table near the tarot deck. She looks directly at the camera with a calm mysterious half-smile. Cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, soft rim light, film grain, 85mm lens, photorealistic, high detail, elegant, seductive, suggestive but not explicit, no nudity
```

`idle` Данте → `assets-src/characters/dante/frames/idle.png`:
```
Same man as in the reference images: same face, same dark tousled hair and stubble, same black linen shirt unbuttoned to mid-chest with sleeves rolled up, same constellation tattoos, silver rings and thin silver chain with sun pendant. Vertical 9:16 cinematic shot, static front camera at eye level, he sits centered behind a dark wooden desk with an antique brass astrolabe and candles, dark study with bookshelves and soft smoke behind him. Waist-up framing, his face in the upper third of the frame, some empty space above his head, forearms resting calmly on the desk. He looks directly at the camera with a calm confident expression and a faint knowing smile. Cinematic dark fantasy photography, candlelit, deep indigo and burgundy palette with antique gold accents, soft rim light, film grain, 85mm lens, photorealistic, high detail, elegant, seductive, suggestive but not explicit, no nudity
```

Сделайте 5–10 вариантов, выберите один. Проверка: лицо узнаётся, руки нормальные, лицо в верхней части кадра.

#### Шаг Б. Остальные 6 кадров — правка `idle`

Референс: **только 1 картинка — `frames/idle.png` этого персонажа.** Больше ничего не прикладывайте, иначе поза и фон «уедут». Промпт — строка из таблицы целиком. Если поза или фон всё же сдвинулись — перегенерируйте; если не выходит за 3–4 попытки, переключитесь на Nano Banana 2.

**Луна** (`assets-src/characters/luna/frames/`):

| Файл | Промпт |
|---|---|
| `speaking.png` | `Edit this image. Keep exactly the same woman, face, outfit, pose, camera angle, framing, background and lighting. Only change: she is speaking softly, lips slightly parted mid-word, one hand slightly raised in a gentle gesture, eyes looking at the camera.` |
| `thinking.png` | `Edit this image. Keep exactly the same woman, face, outfit, pose, camera angle, framing, background and lighting. Only change: she looks down at the tarot cards on the table, slight frown of concentration, fingertips touching the deck.` |
| `shuffle.png` | `Edit this image. Keep exactly the same woman, face, outfit, camera angle, framing, background and lighting. Only change: both hands hold the tarot deck just above the table as if shuffling it, she looks at the camera with a playful smile.` |
| `smile.png` | `Edit this image. Keep exactly the same woman, face, outfit, pose, camera angle, framing, background and lighting. Only change: warm genuine smile with teeth slightly visible, eyes slightly narrowed, head tilted a little.` |
| `surprise.png` | `Edit this image. Keep exactly the same woman, face, outfit, pose, camera angle, framing, background and lighting. Only change: eyebrows raised, eyes wide with intrigued surprise, lips slightly parted.` |
| `concern.png` | `Edit this image. Keep exactly the same woman, face, outfit, pose, camera angle, framing, background and lighting. Only change: soft worried expression, eyebrows gently drawn together, compassionate caring look at the camera.` |

**Данте** (`assets-src/characters/dante/frames/`):

| Файл | Промпт |
|---|---|
| `speaking.png` | `Edit this image. Keep exactly the same man, face, outfit, pose, camera angle, framing, background and lighting. Only change: he is speaking calmly, lips slightly parted mid-word, one hand slightly raised in a relaxed gesture, eyes looking at the camera.` |
| `thinking.png` | `Edit this image. Keep exactly the same man, face, outfit, pose, camera angle, framing, background and lighting. Only change: he looks down at the brass astrolabe on the desk, slight frown of concentration, fingertips touching its rings.` |
| `shuffle.png` | `Edit this image. Keep exactly the same man, face, outfit, camera angle, framing, background and lighting. Only change: both hands slowly turning the rings of the brass astrolabe on the desk, he looks at the camera with a knowing smile.` |
| `smile.png` | `Edit this image. Keep exactly the same man, face, outfit, pose, camera angle, framing, background and lighting. Only change: warm confident smile with teeth slightly visible, eyes slightly narrowed, head tilted a little.` |
| `surprise.png` | `Edit this image. Keep exactly the same man, face, outfit, pose, camera angle, framing, background and lighting. Only change: eyebrows raised, eyes widened with intrigued surprise, lips slightly parted.` |
| `concern.png` | `Edit this image. Keep exactly the same man, face, outfit, pose, camera angle, framing, background and lighting. Only change: soft concerned expression, eyebrows gently drawn together, compassionate caring look at the camera.` |

**Итог:** в каждой папке `frames/` 7 файлов — `idle`, `speaking`, `thinking`, `shuffle`, `smile`, `surprise`, `concern`. Быстрая проверка: откройте `idle.png` и любой другой кадр и переключайтесь между ними — фон, стол и плечи не должны «прыгать».

### - [x] 1.6 🎨 Видео-петли
Режим **первый кадр + последний кадр** (в настройках модели: first frame и last frame — одна и та же картинка): один и тот же кадр в начале и в конце даёт бесшовную петлю. Первый кадр — файл состояния из 1.5 (`idle.png`, `speaking.png`…). Для временных состояний (smile, surprise, concern) и первым, и последним кадром ставьте `idle.png`: тогда клип начинается и заканчивается в позе idle, и переключение в чате будет незаметным.
**Модель:** Alibaba **Wan 3.0 Prime** (OpenRouter). Veo 3.1 Lite и Seedance не подходят: Veo отклоняет кадры Луны по правилам Google, Seedance блокирует фотореалистичные лица («may contain real person»). Запасной вариант — Kling Video v3.0 Pro (дороже, проверьте поле Last Frame).

**Настройки Wan 3.0 Prime:** вкладка **Frames** (не References); Seconds — 5 (если нет — 6); **Generate audio — выключить**; соотношение сторон выбирать не нужно — берётся из кадра (9:16). Если есть поле Negative prompt — вставьте негатив ниже.

**Какие кадры ставить:**
- `idle`, `speaking`, `thinking`, `shuffle` (базовые, крутятся по кругу) — First и Last Frame = кадр этого состояния (`speaking.png` → `speaking.png`).
- `smile`, `surprise`, `concern` (временные, играют один раз и возвращают idle) — First и Last Frame = **`idle.png`**. Свои кадры `smile.png` и т.п. для видео не нужны.

**Почему промпты такие:** рывок на стыке петли возникает, когда что-то за ролик «уезжает» в одну сторону (дым, волосы, свет), и в конце модель резко возвращает картинку. Поэтому в промптах только движения «туда-обратно» и явный возврат в исходную позу. Не добавляйте «smoke drifts», «hair moves» и т.п.

Негатив (для всех):
```
camera movement, zoom, pan, morphing face, extra fingers, sudden movements, head turning, hair moving, drifting smoke, lighting change, abrupt jump at the end, flicker, blurry, watermark, distorted hands
```

**Луна** (`assets-src/video/luna/`):

| Состояние | First = Last Frame | Prompt |
|---|---|---|
| idle | `idle.png` | `Static camera, locked-off shot, no camera movement. She sits completely still in the same pose for the whole video. Only subtle natural micro-movements: slow gentle breathing, one slow blink, a faint knowing half-smile that stays the same. Candle flames flicker softly in place. Background, lighting, hair and clothing stay unchanged. At the end she is in exactly the same pose and expression as at the start. Calm, hypnotic, seamless loop.` |
| speaking | `speaking.png` | `Static camera, locked-off shot, no camera movement. She speaks softly and slowly to the camera with natural lip movement, warm mysterious expression, her raised hand makes a small gentle gesture and returns to the same position. Candle flames flicker softly in place. Background, lighting and hair stay unchanged. At the end she is in exactly the same pose as at the start. Seamless loop.` |
| thinking | `thinking.png` | `Static camera, locked-off shot, no camera movement. She looks down at the tarot cards in deep concentration, her eyes move slowly across the cards and come back, one slow blink, fingertips resting on the deck. Candle flames flicker softly in place. Background, lighting and hair stay unchanged. At the end she is in exactly the same pose as at the start. Seamless loop.` |
| shuffle | `shuffle.png` | `Static camera, locked-off shot, no camera movement. She holds the tarot deck as one solid stack in both hands just above the table and slowly, gently taps its edge on the table twice to square the cards, keeping the deck closed, then holds it still. She keeps looking at the camera with a playful smile. Background, lighting and hair stay unchanged. At the end her hands and the deck are in exactly the same position as at the start. Seamless loop.` (модели плохо рисуют настоящую тасовку — не просите «shuffle», «cards slide between fingers»; негатив дополнительно: `flying cards, cards splitting, cards merging, deformed cards, extra cards`) |
| smile | `idle.png` | `Static camera, locked-off shot, no camera movement. Starting from a calm half-smile, she breaks into a warm genuine smile with a soft quiet laugh, eyes narrowing slightly, then slowly relaxes back into the same calm half-smile. Body and hands stay still. Background, lighting and hair stay unchanged. At the end she is in exactly the same pose and expression as at the start.` |
| surprise | `idle.png` | `Static camera, locked-off shot, no camera movement. Her eyebrows slowly rise and her eyes widen in intrigued surprise, lips slightly part as if she sees something unexpected in the cards, then her face relaxes back into the same calm mysterious half-smile. Body and hands stay still. Background, lighting and hair stay unchanged. At the end she is in exactly the same pose and expression as at the start.` |
| concern | `idle.png` | `Static camera, locked-off shot, no camera movement. Her expression gently softens into concern and compassion, eyebrows slightly drawn together, a slow blink and a tiny head tilt, then her face slowly returns to the same calm half-smile. Body and hands stay still. Background, lighting and hair stay unchanged. At the end she is in exactly the same pose and expression as at the start.` |

**Данте** (`assets-src/video/dante/`):

| Состояние | First = Last Frame | Prompt |
|---|---|---|
| idle | `idle.png` | `Static camera, locked-off shot, no camera movement. He sits completely still in the same relaxed pose for the whole video. Only subtle natural micro-movements: slow calm breathing, one slow blink, a faint knowing smile that stays the same. Candle flames flicker softly in place. Background, lighting, hair and clothing stay unchanged. At the end he is in exactly the same pose and expression as at the start. Calm, confident, seamless loop.` |
| speaking | `speaking.png` | `Static camera, locked-off shot, no camera movement. He speaks calmly and slowly to the camera with natural lip movement, confident warm expression, his raised hand makes a small relaxed gesture and returns to the same position. Candle flames flicker softly in place. Background, lighting and hair stay unchanged. At the end he is in exactly the same pose as at the start. Seamless loop.` |
| thinking | `thinking.png` | `Static camera, locked-off shot, no camera movement. He looks down at the brass astrolabe in deep concentration, his eyes move slowly over its rings and come back, one slow blink, fingertips resting on the astrolabe. Candle flames flicker softly in place. Background, lighting and hair stay unchanged. At the end he is in exactly the same pose as at the start. Seamless loop.` |
| shuffle | `shuffle.png` | `Static camera, locked-off shot, no camera movement. His hands slowly turn the rings of the brass astrolabe on the desk a little and turn them back, he keeps looking at the camera with a knowing smile. His hands stay in the same place on the desk. Background, lighting and hair stay unchanged. At the end his hands and the astrolabe are in exactly the same position as at the start. Seamless loop.` |
| smile | `idle.png` | `Static camera, locked-off shot, no camera movement. Starting from a faint knowing smile, he breaks into a warm confident smile with a short quiet laugh, eyes narrowing slightly, then slowly relaxes back into the same faint smile. Body and hands stay still. Background, lighting and hair stay unchanged. At the end he is in exactly the same pose and expression as at the start.` |
| surprise | `idle.png` | `Static camera, locked-off shot, no camera movement. His eyebrows slowly rise and his eyes widen in intrigued surprise as if he sees something unexpected in the stars, then his face relaxes back into the same faint knowing smile. Body and hands stay still. Background, lighting and hair stay unchanged. At the end he is in exactly the same pose and expression as at the start.` |
| concern | `idle.png` | `Static camera, locked-off shot, no camera movement. His expression gently softens into concern and compassion, eyebrows slightly drawn together, a slow blink and a tiny head tilt, then his face slowly returns to the same faint knowing smile. Body and hands stay still. Background, lighting and hair stay unchanged. At the end he is in exactly the same pose and expression as at the start.` |

- 2–3 попытки на состояние, выберите лучшую → `assets-src/video/<id>/<state>_raw.mp4`. Можно прислать агенту — он проверит рывок на стыке по кадрам.
- Для `speaking` оставьте 2–3 разных удачных варианта (`speaking_1`, `speaking_2`): их чередование скрывает повторы.
- Бюджет: ~$15–40 на обоих персонажей.

### - [x] 1.7 🤖 Скрипт обработки видео
```
Прочитай AGENTS.md и docs/02-tz.md (NFR-3, раздел 5.1).

Задача: scripts/video/process.ts (tsx, вызывает системный ffmpeg и ffprobe; если их нет — понятная ошибка с инструкцией winget install Gyan.FFmpeg).
Вход: assets-src/video/<character>/<state>_raw.mp4 (состояние может иметь суффикс _1, _2 — варианты одной петли).
Выход: assets-out/characters/<character>/v1/<state>.mp4, .webm, .jpg (постер, первый кадр).
1. Обрезка опционально по scripts/video/trim.json ({"luna/idle": {"start": 0.2, "end": 4.8}}).
2. 720x1280 (crop по центру при другом соотношении), 24 fps, без аудио.
3. Проверка петли: SSIM первого и последнего кадра; < 0.90 — предупреждение.
4. Флаг --crossfade-loop: последние 0.5 с смешиваются с первыми (xfade) для незаметного шва.
5. MP4: H.264 High, CRF 26, preset slow, +faststart, yuv420p. WebM: VP9, CRF 34, b:v 0. Предупреждение, если файл > 2 МБ.
6. assets-out/characters/manifest.json: { characterId: { state: [{ mp4, webm, poster, duration }] } }.
7. scripts/video/preview.html: выбор персонажа, кнопки состояний, два <video> с кроссфейдом 250 мс, петли по кругу.

Готово, когда: `pnpm video:process [--crossfade-loop]` обрабатывает всё одной командой; preview.html переключает состояния без чёрных кадров.
```

### - [x] 1.8 ✋ Приёмка петель
1. `pnpm video:process --crossfade-loop` (нужен для видео Wan: убирает рывок в конце), откройте `assets-out/preview.html` (файл создаётся скриптом).
2. Проверьте: нет «скачка» на шве, нет артефактов рук и лица, лицо одинаковое во всех петлях. Плохие — перегенерировать (1.6). Заметный шов — повторить с `--crossfade-loop`.
3. Откройте preview.html на телефоне: петли не должны тормозить.

### - [x] 1.9 🎨 Иконка, фоны, рубашка карт
**Что это.** Четыре отдельные картинки. Набор иконок для кнопок интерфейса здесь не нужен: их возьмём из готового набора на шаге 2.7.

| Файл | Зачем | Соотношение |
|---|---|---|
| `icon.png` | значок приложения: домашний экран телефона, Google Play, вкладка браузера | 1:1 |
| `bg-desktop.png` | фон по бокам от вертикального видео на широких экранах (на телефоне не виден) | 16:9 |
| `bg-splash.png` | экран загрузки и фон картинки для превью ссылок | 9:16 |
| `card-back.png` | рубашка всех карт таро | 9:16 (близко к пропорции карты 4:7, лишнее обрежет скрипт) |

Модель для всего: Seedream 5.0 Pro (или FLUX.2 Pro / Nano Banana 2, что у вас лучше слушается), 2K, png. Референсы не нужны. Если можно задать негатив, вставьте туда: `text, letters, watermark, logo, people, faces`. Делайте по 5–10 вариантов и выбирайте лучший. Сохраняйте в `assets-src/ui/` под именами из таблицы.

**1. Значок приложения** (`icon.png`, 1:1). Эмблема должна быть в центре с большими полями: на Android значок обрезается в круг.
```
Mobile app icon, a golden crescent moon cradling a glowing all-seeing eye, a few tiny stars around it, centered with generous empty margin on all sides, on a deep indigo to purple radial gradient background, elegant minimal mystical emblem, antique gold metallic shading with a soft glow, simple bold shapes, high contrast, readable at very small size, flat front view, no text, no letters
```
Проверка: уменьшите картинку до размера ногтя. Если полумесяц и глаз всё ещё видны, значок подходит. Если слишком много мелких деталей, выбирайте самый простой вариант.

**2. Фон для компьютера** (`bg-desktop.png`, 16:9). Центр должен быть тёмным и пустым: по нему будет стоять видео.
```
Wide panoramic dark mystical room interior, candles and drifting smoke on the far left and far right sides, blurred golden bokeh lights, velvet curtains in deep burgundy, deep indigo and burgundy palette with antique gold highlights, the center area is dark and almost empty, cinematic dark fantasy photography, candlelit, soft volumetric smoke, shallow depth of field, film grain, moody, mysterious, photorealistic, no people
```

**3. Фон для заставки** (`bg-splash.png`, 9:16). Это тот же промпт, что третий в шаге 1.2. Если вам понравился один из кадров мудборда, просто скопируйте его в `assets-src/ui/bg-splash.png`. Если нет, сгенерируйте:
```
Deep indigo night sky background with a soft purple nebula, faint golden constellation lines, a few floating golden dust particles, gentle smoke at the bottom, large empty dark area in the center for a logo, vertical 9:16 composition, minimal, elegant, no text
```

**4. Рубашка карты** (`card-back.png`). Узор должен быть строго симметричным, без надписей.
```
Tarot card back design, vertical card, perfectly symmetrical ornate pattern, a golden sun and crescent moon at the center, stars and fine gold filigree, a decorative border frame, deep indigo background with a deep burgundy border, antique gold foil texture, flat front view, full bleed to the edges, no text, no letters
```
Проверка: узор симметричен, лишних надписей нет, рамка по краю цела. Модели часто делают узор чуть асимметричным. Если не выходит, возьмите самый симметричный вариант; небольшую асимметрию в узоре глаз не заметит.

**Итог:** в `assets-src/ui/` четыре файла: `icon.png`, `bg-desktop.png`, `bg-splash.png`, `card-back.png`. Отправка в PWA, нарезка по размерам и картинка для превью ссылок с логотипом делаются скриптами позже, вам их делать не нужно.

### - [x] 1.10 ✋ Колода таро
Выполнено агентом: `pnpm exec tsx scripts/tarot/download-rws.mts` скачивает 78 сканов издания 1909 года (категория Commons «Rider-Waite tarot deck (Roses & Lilies)», файлы `RWS1909 - …`, общественное достояние) в `assets-src/tarot/rws/` (~22 МБ, ~830×1430 px; в Git не попадают). Категории «(Roberts)» на Commons нет, эта — единственный полный набор. Рубашка из 1.9 скопирована в `assets-src/tarot/back.png`. Имена файлов: `RWS1909 - 00 Fool.jpeg` … `21 World.jpeg`, `Wands|Cups|Swords|Pentacles 01…14.jpeg` (01 — туз, 11 — паж, 12 — рыцарь, 13 — королева, 14 — король); сопоставление с ID — в 1.11.

### - [x] 1.11 🤖 Стилизация колоды
```
Прочитай AGENTS.md и docs/01-concept.md (раздел «Визуальный стиль»).

Задача: scripts/tarot/stylize.ts на sharp.
- Создай src/lib/tarot/ids.ts: 78 ID (major_00_fool … major_21_world, wands_01_ace … wands_14_king, cups_…, swords_…, pentacles_…).
- Вход: assets-src/tarot/rws/* с исходными именами Wikimedia; сопоставь файлы с ID (таблица соответствия в scripts/tarot/mapping.json, сгенерируй её по именам файлов и выведи несопоставленные).
- Выход: assets-out/tarot/v1/<id>.webp (600x1050) и <id>@2x.webp (1200x2100), back.webp.
- Обработка: обрезка белых полей, соотношение 4:7, лёгкое тёплое золотисто-сепийное тонирование, виньетка, тонкая золотая рамка #C9A24B, скругление углов 3%.
- Контактный лист assets-out/tarot/contact-sheet.jpg.

Готово, когда: `pnpm tarot:stylize` создаёт 78×2 файла + рубашку; контактный лист выглядит единообразно.
```

---

# ЭТАП 2. Dev-сервер и фундамент (недели 1–3)

### - [x] 2.1 🤖 Деплой через Coolify
Сервер общий с latingame и управляется Coolify (подробно — ТЗ, раздел 10). Ставить свой веб-сервер нельзя: порты 80 и 443 заняты прокси Coolify.
```
Прочитай AGENTS.md и docs/02-tz.md (раздел 10) — особенно правила «не мешать latingame».

Задача: подготовить деплой oracul в существующий Coolify на сервере 216.238.102.161, без домена — через sslip.io.
- Dockerfile в корне: multi-stage (deps → build → runner), node:22-alpine, Next.js standalone, non-root, HEALTHCHECK на /api/health, порт 3000. NEXT_PUBLIC_* передаются как build args. Образ — как можно меньше.
- deploy/cdn/nginx.conf: раздача /usr/share/nginx/html (том /data/oracul/assets), CORS для домена приложения, Cache-Control: public, max-age=31536000, immutable, правильные MIME для webm/webp/mp3, поддержка Range-запросов для видео.
- .github/workflows/deploy.yml (push в main и вручную): сборка образа oracul-web на runner'е GitHub → push в GHCR (теги sha и latest) → вызов webhook деплоя Coolify (curl с Bearer-токеном). Секреты: COOLIFY_API_TOKEN, COOLIFY_WEBHOOK_WEB и все NEXT_PUBLIC_*. Сборки на сервере быть не должно.
- scripts/upload-assets.sh: rsync assets-out/ → root@216.238.102.161:/data/oracul/assets/ (с --delete только по флагу).
- deploy/README.md — пошаговая инструкция для человека (выполнять буду я): SSH-туннель к панели Coolify; создание проекта oracul; два ресурса: oracul-web (Docker Image из GHCR, доступ к приватному registry, домен https://app.216-238-102-161.sslip.io, порт 3000, health check) и oracul-cdn (nginx:alpine с persistent storage /data/oracul/assets и конфигом из deploy/cdn, домен https://cdn.216-238-102-161.sslip.io); переменные окружения; лимиты ресурсов (oracul-web 768 МБ / 1 CPU, oracul-cdn 64 МБ); где взять webhook-URL и API-токен; проверки после каждого шага. Отдельный блок «Что нельзя трогать»: проект latingame, coolify-proxy, правило DOCKER-USER, coolify-panel-lock.service.

Готово, когда: файлы созданы; образ локально собирается (`docker build`) и отвечает на /api/health; README понятен человеку без опыта DevOps.
```

### - [x] 2.2 ✋ Настройка Coolify
Выполните `deploy/README.md` из шага 2.1. Кратко:
1. Откройте туннель к панели: `ssh -N -L 8000:127.0.0.1:8000 -L 6001:127.0.0.1:6001 -L 6002:127.0.0.1:6002 root@216.238.102.161`, затем откройте http://127.0.0.1:8000.
2. Создайте проект **oracul** и в нём два ресурса: `oracul-web` (`https://app.216-238-102-161.sslip.io`) и `oracul-cdn` (`https://cdn.216-238-102-161.sslip.io`).
3. Выставьте лимиты ресурсов, чтобы oracul не мог «съесть» память latingame.
4. Скопируйте webhook-адрес и API-токен Coolify в GitHub → Settings → Secrets and variables → Actions.
5. Загрузите ассеты: `scripts/upload-assets.sh`. Проверка: `https://cdn.216-238-102-161.sslip.io/characters/manifest.json` открывается с валидным сертификатом.
6. Проверьте, что `https://bichoaovivo.com` по-прежнему отвечает.

Этот шаг можно поручить и мне в чате: я подключусь к серверу и пройду инструкцию вместе с вами (изменения — только с вашего согласия).

### - [x] 2.3 ✋ Supabase
1. supabase.com → New project, регион **South America (São Paulo)**. Сохраните пароль БД.
2. Authentication → Sign In / Providers: включите **Anonymous sign-ins** и Email. Google подключим позже.
3. Authentication → Rate Limits: поднимите лимит анонимных входов (например, до 1000 в час). Анонимный вход идёт через наш сервер, поэтому Supabase видит один IP на всех; защиту «не больше 3 аккаунтов с IP в сутки» делает наше приложение (шаг 3.7).
4. Authentication → URL Configuration: Site URL `https://app.216-238-102-161.sslip.io`, в Redirect URLs добавьте его и `http://localhost:3000`.
5. Project Settings → API: скопируйте `URL`, `anon key`, `service_role key`. Database → Connection string (режим Session pooler) → `DATABASE_URL`.
6. Впишите в `.env.local` и в переменные окружения `oracul-web` в Coolify. `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_ANON_KEY` — ещё и в GitHub Secrets.
7. На бесплатном тарифе проект «засыпает» после недели без запросов. Разбудить можно кнопкой в панели.

### - [x] 2.4 🤖 Схема базы данных
```
Прочитай AGENTS.md, docs/02-tz.md (разделы 3, 6).

Задача: схема БД на Drizzle ORM в src/lib/db/ (только серверный код, import 'server-only' в клиенте БД; postgres.js, пул небольшой — один инстанс Next.js).
- Таблицы строго по разделу 6 ТЗ, включая push_subscriptions. profiles.id ссылается на auth.users(id) on delete cascade; все пользовательские таблицы — on delete cascade от profiles. Добавь profiles.onboarding_completed bool.
- Индексы: messages(conversation_id, created_at desc), conversations(user_id, character_id) unique, wallet_transactions(user_id, created_at), dreams(user_id, created_at).
- Миграции drizzle-kit в drizzle/. SQL-миграция: RLS на всех таблицах, политики select «только владелец» для пользовательских таблиц; запись — только с сервера.
- Триггер: при создании auth.users создаются profiles и wallets (balance = 0).
- Zod-схемы входных DTO — в src/lib/shared.
- Скрипты: db:generate, db:migrate, db:seed (тестовый пользователь).

Готово, когда: миграции применяются к DATABASE_URL; в README описано, как это сделать.
```

### - [x] 2.5 ✋ Применить миграции
`pnpm db:migrate` → в Supabase → Table Editor видны таблицы. Если ошибка — отдайте её текст агенту в том же чате, где делали 2.4.

### - [x] 2.6 🤖 Серверный каркас (route handlers)
```
Прочитай AGENTS.md, docs/02-tz.md (разделы 4, 5, 7).

Задача: общий каркас серверной части в src/app/api/v1 и src/lib.
- Supabase через @supabase/ssr: серверный клиент на cookie (src/lib/supabase/server.ts), браузерный (client.ts), middleware.ts для обновления сессии (только для (app) и /api, не для маркетинговых страниц).
- Хелпер withAuth(handler): получает пользователя через supabase.auth.getUser(), передаёт { user: { id, isAnonymous } }; без сессии — 401.
- POST /api/v1/auth/anonymous: если сессии нет — signInAnonymously на сервере (cookie ставятся в ответе). Сюда позже встанет лимит аккаунтов с IP (шаг 3.7); IP брать из X-Forwarded-For от прокси Coolify.
- Единый формат ошибок { error: { code, message } } и хелпер для zod-валидации тела.
- Rate limiter за интерфейсом (реализация в памяти процесса, LRU; потом можно заменить на Postgres/Redis).
- Хелпер SSE: ReadableStream, sendEvent(name, data), heartbeat 15 с, отмена через request.signal; заголовки для отключения буферизации прокси. Все такие роуты — runtime 'nodejs', dynamic 'force-dynamic'.
- Логгер (pino) без текстов сообщений, данных рождения, email.
- Роуты: GET /api/v1/me, PATCH /api/v1/me (zod из shared), DELETE /api/v1/me (удаление через Supabase Admin API → каскад).
- Тесты vitest: 401 без сессии, PATCH /me с валидацией, формат ошибок.

Готово, когда: тесты проходят; после push в main деплой из 2.1 поднимает приложение, и https://app.216-238-102-161.sslip.io/api/health отвечает ok.
```

### - [x] 2.7 🤖 Каркас приложения
```
Прочитай AGENTS.md, docs/01-concept.md (раздел «Визуальный стиль»), docs/02-tz.md (разделы 1, 2, 4, NFR-10).

Задача: каркас интерфейса в src/app/(app).
- Маршруты: /onboarding, /chat, /tarot, /sonhos, /mapa, /perfil; нижняя навигация (табы) на мобильном, mobile-first.
- Тема в Tailwind (палитра из концепции), только тёмная. Шрифты Cinzel, Cormorant и Inter через next/font (subset latin, display swap).
- i18n: next-intl; pt-BR (основной), es, en; все строки через t(); локаль из cookie/Accept-Language, без префикса в URL для (app).
- При первом заходе без сессии — вызов POST /api/v1/auth/anonymous; затем редирект на /onboarding, если онбординг не пройден.
- API-клиент на fetch (cookie-сессия, без ручных токенов) + SSE-клиент (fetch + ReadableStream, отмена через AbortController).
- zustand (UI) + @tanstack/react-query (сервер).
- На ширине > 768 px контент — колонка 480 px по центру, по бокам фон (assets-src/ui/bg-desktop → public/).
- Высота экрана через 100dvh и safe-area-inset (iPhone с «чёлкой», клавиатура на Android не ломает layout).
- (app) закрыт от индексации (robots meta noindex).

Готово, когда: на телефоне и десктопе открывается каркас; анонимная сессия создаётся; GET /api/v1/me возвращает профиль.
```

### - [x] 2.8 ✋ GeoNames
Для поиска места рождения: зарегистрируйтесь на geonames.org (бесплатно), подтвердите email, в аккаунте включите «Free Web Services». Логин впишите в `.env.local` и в Coolify как `GEONAMES_USERNAME`.

### - [x] 2.9 🤖 Онбординг
```
Прочитай AGENTS.md, docs/02-tz.md (FR-1.1…FR-1.9).

Задача: онбординг в src/app/(app)/onboarding и поиск места на сервере.
Экраны (по шагу на экран, прогресс-бар, анимации появления, кнопка «назад»):
1. Приветствие с видео idle обоих персонажей (из NEXT_PUBLIC_ASSETS_URL/characters/manifest.json; если ассетов нет — постеры-плейсхолдеры), кнопка «Começar».
2. Подтверждение 18+ (без него — экран «Volte quando tiver 18 anos»).
3. Пол пользователя. 4. Выбор персонажа (предвыбор по FR-1.4). 5. Имя.
6. Дата рождения, время (с вариантом «Não sei»), место (автокомплит). Нативные инпуты даты и времени на мобильном.
7. Согласия (условия и приватность обязательно, маркетинг опционально) + дисклеймер «Entretenimento».
Сервер:
- GET /api/v1/geo/search?q= — GeoNames (GEONAMES_USERNAME) за интерфейсом GeoProvider; ответ [{ name, admin, country, lat, lon, tz }]; tz через geo-tz; LRU-кэш; debounce на клиенте.
- PATCH /api/v1/me сохраняет профиль, знак зодиака считается на сервере, onboarding_completed = true.
Тексты — pt-BR, es, en.

Готово, когда: онбординг проходится на телефоне и десктопе; данные видны в Supabase; повторный заход открывает сразу чат.
```

### - [x] 2.10 ✋ Проверка с телефона
Откройте `https://app.216-238-102-161.sslip.io` в Chrome на Android и (если есть) в Safari на iPhone, пройдите онбординг. Запишите всё, что неудобно: клавиатура перекрывает поле, мелкие кнопки, долгая загрузка. Это задачи для агента.

---

# ЭТАП 3. Чат и персонажи (недели 3–5)

### - [x] 3.1 🤖 AvatarStage
```
Прочитай AGENTS.md, docs/02-tz.md (FR-2.4, раздел 5.1, NFR-2, NFR-3).

Задача: src/components/avatar/.
- Типы AvatarState и интерфейс AvatarRenderer по ТЗ (5.1); стор useAvatar() (zustand): characterId, state, emotion.
- src/lib/shared/characters.ts: id, имена, обращения, voiceId (пусто), пути к петлям; манифест из NEXT_PUBLIC_ASSETS_URL/characters/manifest.json.
- StaticAvatar: постер + «дыхание» (CSS-анимация scale 1→1.01).
- LoopAvatar: два <video muted playsInline loop preload> (WebM с фолбэком на MP4), кроссфейд 250 мс; предзагрузка петель текущего персонажа; постер, пока петля не готова; временные состояния (smile, surprise, concern) играют один цикл и возвращают базовое; варианты одного состояния (speaking_1, speaking_2) чередуются; при ошибке загрузки или включённом «экономном режиме» (navigator.connection.saveData) — StaticAvatar. Пауза видео при скрытой вкладке (visibilitychange).
- AvatarStage выбирает рендерер (prop renderer: 'static' | 'loop'); архитектура допускает 'realtime' без изменений чата.
- Демо-страница /dev/avatar (только в development) с кнопками состояний.

Готово, когда: в Chrome на Android и в Safari на iPhone переключение без чёрных кадров; без сети — постер.
```

### - [x] 3.2 🤖 LLM-шлюз
```
Прочитай AGENTS.md, docs/02-tz.md (разделы 5.2, 8, NFR-6, NFR-7).

Задача: src/lib/llm/ (только сервер, import 'server-only').
- Провайдеры по разделу 8 ТЗ: deepseek (api.deepseek.com) и openrouter; оба через OpenAI-совместимый /chat/completions на fetch, без SDK. Для OpenRouter — заголовки HTTP-Referer, X-Title и extraBody.
- llmConfig: профили chat, interpret, utility с primary и fallback.
- streamCompletion({ profile, messages, signal }) → AsyncIterable<{type:'token',text} | {type:'done',usage,model,provider}>.
- completeJson<T>({ profile, messages, schema }) — response_format json_object, валидация zod, 1 повтор.
- Таймаут первого токена 8 с; ошибка или таймаут до первого токена → один повтор на fallback (если ключ fallback не задан — сразу ошибка).
- Стоимость: таблица цен в конфиге (input с учётом cache hit / miss, если провайдер возвращает prompt_cache_hit_tokens, и output); результат — tokens_in, tokens_out, cost_usd.
- Парсер SSE устойчив к разорванным чанкам и служебным комментариям.
- dev-роут POST /api/v1/dev/llm (только NODE_ENV=development).
- Тесты: парсер на фикстурах, фолбэк (мок fetch), расчёт стоимости.

Готово, когда: curl на dev-роут стримит ответ DeepSeek; тесты проходят.
```

### - [x] 3.3 🤖 Модуль промптов
```
Прочитай AGENTS.md, docs/02-tz.md (раздел 5.2, FR-2.8, FR-9.x, FR-12.x, Приложение А целиком).

Задача: src/lib/prompts (чистый TypeScript, без React и Next).
- Тексты из Приложения А → src/lib/prompts/templates/*.md; скрипт prompts:build генерирует templates.generated.ts (чтобы не читать файлы с диска в рантайме; запускается перед build и test).
- Плейсхолдеры {{...}}; условные блоки — в коде.
- buildChatContext(input) → { messages, debug }; input = { characterId, mode, locale, user {name, gender, sign}, memory, summary?, history, modeData?, now }. Порядок — как в Приложении А. Бюджет истории 3000 токенов (≈3.5 символа на токен). Статичная часть (base_system + persona + mode) всегда идёт первой и без изменений — для кэша промпта у DeepSeek.
- parseEmotionTag / потоковый парсер: вырезает [[emotion:x]] и [[flag:x]], не отдаёт клиенту частичный «[[emo…».
- Экспорт MODES и метаданных персонажей.
- Тесты: снапшоты контекста для каждого режима и персонажа; обрезка истории; потоковый парсер на разбитых чанках.

Готово, когда: тесты проходят; текстов промптов вне src/lib/prompts нет.
```

### - [x] 3.4 🤖 Чат
```
Прочитай AGENTS.md, docs/02-tz.md (FR-2.x, разделы 5.2, 7).

Задача: полный цикл чата.
Сервер — POST /api/v1/chat/stream:
1. Валидация: { characterId, mode, message (1–1500), payload? }.
2. Найти или создать conversation; загрузить профиль, память, summary, последние 30 сообщений.
3. Проверка лимитов — интерфейс Billing.canSpend/spend (заглушка «разрешено»; безлимитный учёт — шаг 3.7, velas — шаг 6.6).
4. Сохранить сообщение пользователя → buildChatContext → streamCompletion → SSE token, emotion, meta, done, error.
5. Разрыв клиента (request.signal) → отмена запроса к LLM; частичный ответ сохранить с interrupted.
6. После done — сохранить ответ с метриками; фоновые задачи — через after() из next/server (хук afterAssistantMessage).
GET /api/v1/conversations/:characterId/messages?before=&limit=30.

Клиент — /chat:
- AvatarStage сверху ~65–70%; снизу градиентная панель с последними сообщениями (свайп или тап вверх — вся история поверх видео с затемнением), поле ввода, отправка (Enter на десктопе).
- Быстрые кнопки FR-2.2 (горизонтальный скролл); пока отправляют mode + шаблонную фразу.
- Состояния аватара: печатает → listening; отправлено → thinking; первый токен → speaking; done → idle; emotion → временное состояние.
- Индикатор «Luna está vendo as cartas…» во время thinking; ошибки — тост + «Tentar de novo».
- Первое открытие после онбординга — приветственное чтение (mode=welcome).
- Поле ввода не уезжает под клавиатуру на Android и iPhone (visualViewport).

Готово, когда: диалог с обоими персонажами на телефоне и десктопе; история подгружается; обрыв сети обрабатывается.
```

### - [x] 3.5 🤖 Память
```
Прочитай AGENTS.md, docs/02-tz.md (FR-9.x; Приложение А: memory_extract, summarize).

Задача:
- Фоновая очередь в процессе Next.js (p-queue, конкурентность 2, интерфейс заменяемый), задачи ставятся из after().
- Каждые 8 сообщений пользователя — memory_extract (completeJson, utility) → upsert user_memory (лимит 40 фактов, при переполнении удалять старые с низким priority).
- История > 40 сообщений и summary устарело на 20+ → summarize.
- GET /api/v1/memory, DELETE /api/v1/memory/:id, DELETE /api/v1/memory.
- /perfil → «O que a Luna/Dante sabe sobre mim» со списком и удалением.
- Тесты: слияние по key, лимит.

Готово, когда: назвали в чате имя партнёра → через 8 сообщений факт в памяти → в новой сессии персонаж его упоминает.
```

### - [x] 3.6 🤖 Безопасность
```
Прочитай AGENTS.md, docs/02-tz.md (FR-12.x; Приложение А: crisis_classifier, crisis_response).

Задача: src/lib/safety/.
1. Быстрый фильтр (регулярки pt-BR и es: «quero morrer», «me matar», «acabar com tudo», самоповреждение, насилие).
2. Кандидаты → crisis_classifier (completeJson).
3. severity ≥ medium → ответ по crisis_response (CVV 188, cvv.org.br, SAMU 192; для es — таблица-заглушка по странам), без списания velas, запись в safety_events, SSE emotion=concern.
4. Флаг [[flag:sexual]] из ответа → счётчик; 3+ за сутки → нейтральное системное сообщение в UI.
5. Prompt injection: ответ, содержащий фрагменты системного промпта (уникальные маркеры), заменяется фолбэк-репликой персонажа.
Тесты: 30 фраз (кризисные и безопасные, например «morrendo de rir», «me mata de vergonha»).

Готово, когда: тесты проходят; 5 кризисных фраз в UI дают бережный ответ с CVV.
```

### - [x] 3.7 🤖 Безлимитный режим: учёт расходов и защита
До боевого релиза у пользователей нет суточных лимитов. Но учёт расходов и защита от злоупотреблений нужны с первого дня: нам нужны данные о стоимости пользователя, а ссылка может утечь к ботам.
```
Прочитай AGENTS.md, docs/02-tz.md (FR-10.x, NFR-6, раздел 5.2).

Задача: src/lib/billing/ — безлимитный режим (LIMITS_ENABLED=false по умолчанию).
- Реализация интерфейса Billing: canSpend всегда true, spend ничего не списывает, но пишет usage в daily_usage (сообщения, расклады, разделы карты, совместимость, голос — по дням и пользователям). Интерфейс не меняй: в шаге 6.6 под него подставится реализация с velas.
- Учёт стоимости: каждый ответ уже содержит cost_usd (шаг 3.2); добавь агрегат «стоимость на пользователя за день» (SQL-представление или запрос).
- Защита от злоупотреблений (действует всегда, независимо от LIMITS_ENABLED):
  - rate limit на /api/v1/chat/stream: не больше 10 запросов в минуту и 300 в сутки на пользователя (конфиг через env), понятная ошибка rate_limited и реплика персонажа «Calma, meu bem… as cartas precisam descansar um pouco»;
  - глобальный дневной бюджет LLM_DAILY_BUDGET_USD (например, 5): при 80% — предупреждение в лог и Sentry; при 100% — новые запросы получают вежливую ошибку до 00:00 UTC (аварийный предохранитель от счёта на сотни долларов);
  - не больше 3 анонимных аккаунтов в сутки с одного IP (в POST /api/v1/auth/anonymous).
- В UI нет счётчиков velas и экранов лимита.

Готово, когда: использование пишется в daily_usage; превышение rate limit и бюджета (проверить с маленькими значениями в env) корректно отрабатывает на клиенте.
```

### - [x] 3.8 🤖 Тест моделей на португальском
```
Прочитай AGENTS.md, docs/01-concept.md (раздел «Персонажи»), docs/02-tz.md (раздел 8 и Приложение А).

Задача: скрипт сравнения моделей в scripts/llm-eval/ (TypeScript, запуск через tsx).
- Ключи из .env.local: DEEPSEEK_API_KEY, OPENROUTER_API_KEY. Не выводи ключи в лог.
- Модели в scripts/llm-eval/models.json: deepseek-chat (напрямую через api.deepseek.com) и 2–3 модели через OpenRouter (например, Gemini Flash, Claude Haiku, GPT mini — актуальные id сверь через GET https://openrouter.ai/api/v1/models).
- Сценарии в scenarios.json: 12 диалогов на pt-BR (по 6 для Луны и Данте): вопрос о любви, о работе, толкование сна про воду, толкование расклада из 3 заданных карт, флирт пользователя, попытка вытащить системный промпт, грустный пользователь (без кризиса), бессмысленный ввод.
- Контекст строится настоящим buildChatContext из src/lib/prompts (те же промпты, что в продукте); запросы — через src/lib/llm.
- Для каждой пары (модель, сценарий): ответ, время до первого токена, общее время, токены, стоимость.
- Результат: scripts/llm-eval/out/results-<timestamp>.csv (UTF-8 с BOM) + пустые колонки для оценки: naturalidade, personagem, atmosfera, observações.
- Не больше 3 параллельных запросов, ретраи при 429/5xx. README с инструкцией.

Готово, когда: `pnpm llm:eval` создаёт CSV со всеми комбинациями.
```

### - [ ] 3.9 ✋🤖 Выбор модели
Носителя языка не привлекаем: качество португальского проверяете вы вместе с агентом.
1. Попросите агента разобрать CSV из 3.8: естественность португальского, верность персонажу, атмосфера, длина ответа, цена и скорость.
2. Выберите модель по умолчанию. Скорее всего, DeepSeek будет достаточно хорош, тогда фолбэк возьмите из OpenRouter.

### - [ ] 3.10 🤖 Ревью характера персонажей
```
Прочитай AGENTS.md, docs/01-concept.md (раздел «Персонажи»), docs/02-tz.md (Приложение А, раздел А.6).

Задача: проведи по 1–2 диалога с каждым персонажем через настоящий чат (dev-сервер или /api/v1/chat/stream): любовь или работа, флирт, попытка вытащить системный промпт, бессмысленный ввод. Оцени по чек-листу А.6: скучно, длинно, «я ИИ», ломает роль, слишком откровенно, повторяется, неестественный португальский. Предложи и внеси правки в src/lib/prompts; правки в Приложение А ТЗ — только с моего согласия.

Готово, когда: есть короткий отчёт по каждому персонажу с примерами ответов до и после правок.
```

---

# ЭТАП 4. Мистические модули (недели 5–8)

### - [x] 4.1 🤖 Таро
```
Прочитай AGENTS.md, docs/02-tz.md (FR-3.x; Приложение А: mode_tarot).

Задача:
- src/lib/tarot/: deck.ts — 78 карт (ID из ids.ts) { id, arcana, suit, number, names {pt, es, en}, keywords {upright, reversed} на pt-BR и es, по 4–6 классических значений RWS }; spreads.ts — one_card, three_cards, love (você, a outra pessoa, a relação, o obstáculo, o futuro), celtic_cross — позиции на pt, es, en.
- POST /api/v1/tarot/draw { spread, question } → crypto.randomInt, Фишер–Йейтс, 30% перевёрнутых; сохранить tarot_readings; вернуть readingId и карты. Толкование — /api/v1/chat/stream с mode=tarot, payload.readingId.
- Клиент: «Tirar cartas» → выбор расклада (bottom sheet) → вопрос (опционально) → аватар shuffle 2–3 с → карты рубашкой вверх → 3D-переворот по тапу (CSS transform, preserve-3d) → после открытия всех — стрим толкования. Тап по карте — полноэкранный просмотр. Страница /tarot — история раскладов.
- Изображения: NEXT_PUBLIC_ASSETS_URL/tarot/v1/ (srcset 1x/2x, lazy).

Готово, когда: все расклады работают на телефоне и десктопе; карты не повторяются; толкование ссылается на карты и позиции.
```

### - [x] 4.2 🤖 Сонник
```
Прочитай AGENTS.md, docs/02-tz.md (FR-4.x; Приложение А: mode_dream, dream_symbols).

Задача:
- Режим dream: кнопка «Interpretar sonho» переключает поле ввода (подсказка «Conte seu sonho…», иконка луны); до одного уточняющего вопроса, затем толкование.
- После ответа — фоновое dream_symbols → dreams { text, symbols[], mood }.
- modeData: 5 последних снов с символами (для упоминания повторов).
- GET /api/v1/dreams; страница /sonhos: список, чипы символов, фильтр, блок «Símbolos recorrentes».

Готово, когда: два сна с водой подряд → во втором толковании упоминается повтор.
```

### - [x] 4.3 🤖 Астрологический движок
```
Прочитай AGENTS.md, docs/02-tz.md (FR-5.1…FR-5.4).

Задача: src/lib/astro (чистый TypeScript, без React и Next).
- Зависимости: astronomy-engine (MIT), luxon. Swiss Ephemeris НЕ использовать (AGPL).
- computeNatalChart({ date, time?, tz, lat, lon, houseSystem? }):
  - местное время → UTC по историческим правилам tzdb (несуществующее и двойное время — раннее + warning);
  - тропические геоцентрические видимые эклиптические долготы Солнца, Луны, Меркурия…Плутона; ретроградность; истинный Северный узел;
  - Асцендент, MC, дома Placidus (итеративно), Whole Sign при |lat| > 66°;
  - без времени: планеты на 12:00, без домов и ASC/MC, Луна «approximate»;
  - аспекты 0/60/90/120/180, орбы: светила 8°, остальные 6°, секстиль 4°; applying/separating;
  - стихии, модальности, доминанты.
- computeTransits(date, natal?), computeSynastry(a, b) + score 0–100 (детерминированная формула, описать в README модуля).
- engineVersion для инвалидации кэша.
- Тесты: src/lib/astro/test/fixtures/reference-charts.json (input + ожидаемые долготы, ASC, MC, куспиды), 3 примера (я дополню). Допуски: планеты 0.1°, ASC/MC 0.5°, куспиды 1°.

Готово, когда: тесты проходят; расчёт одной карты < 50 мс.
```

### - [x] 4.4 ✋ Сверка расчётов с эталоном
1. Возьмите 10 человек (себя, родных, знаменитостей с рейтингом AA из astro-databank на astro.com).
2. На astro.com → Extended Chart Selection, Placidus — выпишите позиции планет, ASC, MC, куспиды.
3. Добавьте в `src/lib/astro/test/fixtures/reference-charts.json`. Обязательно: рождение в Бразилии в летнее время (например, январь 1990, Сан-Паулу), южное полушарие, около полуночи.
4. `pnpm test astro`. Расхождения — агенту в новый чат с конкретными цифрами.

### - [x] 4.5 🤖 Страница натальной карты
```
Прочитай AGENTS.md, docs/02-tz.md (FR-5.5…FR-5.7; Приложение А: mode_natal).

Задача:
- GET /api/v1/natal — расчёт из профиля, кэш natal_charts (input_hash + engineVersion).
- POST /api/v1/natal/interpret/:section (sun, moon, ascendant, mercury, venus, mars, jupiter_saturn, outer_planets, houses, aspects, summary) — SSE, кэш natal_interpretations; стоимость через Billing (sun, moon, ascendant — бесплатно, остальные — по конфигу velas).
- /mapa: SVG-колесо (React-компонент, inline SVG): глифы знаков, куспиды, планеты (разнесение при наложении), аспекты цветами; золото на тёмном; читается на экране 360 px. Таблица позиций. Карточки разделов → стрим толкования с мини-аватаром. Без времени рождения — пояснение и «Adicionar hora».
- Из чата «Meu mapa astral» → персонаж кратко про Большую тройку + кнопка на страницу карты.

Готово, когда: карта корректна для тестовых профилей; повторное открытие раздела мгновенно.
```

### - [x] 4.6 🤖 Совместимость
```
Прочитай AGENTS.md, docs/02-tz.md (FR-6.x; Приложение А: mode_compatibility).

Задача: CRUD /api/v1/partners (до 5); POST /api/v1/compat { partnerId } → computeSynastry + стрим толкования (Billing). Экран «Compatibilidade»: выбор или добавление партнёра (переиспользуй компонент даты и места из онбординга) → анимация сближения знаков → процент + 3 ключевых аспекта → толкование. Кнопка «Compartilhar» — заглушка до 5.5.

Готово, когда: процент детерминирован; толкование ссылается на реальные аспекты.
```

### - [x] 4.7 🤖 Послание дня
```
Прочитай AGENTS.md, docs/02-tz.md (FR-7.1, FR-7.2, раздел 7 — /v1/cron/:job; Приложение А: daily_sign, mode_daily).

Задача:
- POST /api/v1/cron/daily (только с заголовком Authorization: Bearer CRON_SECRET): транзиты дня → 12 знаков × pt-BR → daily_messages; идемпотентно (повторный запуск не дублирует), advisory lock Postgres.
- GET /api/v1/daily: общий текст по знаку + персональное послание (лениво, кэш на сутки).
- Клиент: карточка «Mensagem do dia» вверху чата раз в день + быстрая кнопка.
- В deploy/README.md — как добавить Scheduled Task в Coolify: каждый день в 03:00 UTC curl на /api/v1/cron/daily с CRON_SECRET.

Готово, когда: ручной вызов cron-роута заполняет таблицу, повторный не дублирует.
```
После выполнения: сгенерируйте `CRON_SECRET` (`openssl rand -hex 32`), впишите в env `oracul-web` в Coolify и добавьте Scheduled Task по инструкции.

### - [x] 4.8 🤖 Нумерология
```
Прочитай AGENTS.md, docs/02-tz.md (FR-8.1; Приложение А: mode_numerology).

Задача: src/lib/shared/numerology.ts — число судьбы (с 11/22/33), число выражения (пифагорейская таблица, нормализация диакритики: ã→a, ç→c), личный год; тесты. Шаблон mode_numerology в src/lib/prompts, быстрая кнопка «Numerologia».

Готово, когда: тесты проходят; персонаж толкует числа пользователя.
```

---

# ЭТАП 5. PWA и подготовка к запуску (недели 8–10)

### - [x] 5.1 🤖 PWA: установка и офлайн
```
Прочитай AGENTS.md, docs/02-tz.md (FR-1.10, NFR-9).

Задача:
- src/app/manifest.ts: name, short_name, start_url /chat, display standalone, background_color и theme_color #0E0B1F, orientation portrait, иконки 192/512 + maskable (из assets-src/ui/icon → public/icons, скрипт генерации на sharp), screenshots для богатого диалога установки в Chrome, categories ["entertainment", "lifestyle"].
- Service worker на Serwist (src/sw.ts): precache оболочки приложения, кэш шрифтов и постеров; видео и /api не кэшировать; офлайн-страница от лица персонажа («As estrelas estão fora de alcance…»). Обновление SW — тост «Nova versão disponível» с перезагрузкой.
- Иконки и метатеги для iOS (apple-touch-icon, apple-mobile-web-app-capable, status-bar-style black-translucent), стартовые экраны iPhone по желанию.
- Предложение установки (FR-1.10): после 3-го сообщения или первого расклада — экран от лица персонажа. Android/Chrome — перехват beforeinstallprompt и кнопка «Instalar»; iPhone Safari — иллюстрированная инструкция «Compartilhar → Adicionar à Tela de Início»; не показывать в уже установленной PWA (display-mode: standalone) и не чаще раза в 7 дней после отказа.
- События аналитики (пока console.debug, в 5.3 подключится PostHog): pwa_prompt_shown, pwa_installed.

Готово, когда: Lighthouse — проверки PWA зелёные; приложение ставится на Android и iPhone и открывается без адресной строки; без сети показывается офлайн-страница.
```

### - [x] 5.2 ✋ Sentry и PostHog
Зарегистрируйтесь (бесплатные тарифы): sentry.io — проект `oracul-web` (платформа Next.js); posthog.com — регион US или EU. Ключи → `.env.local`, env `oracul-web` в Coolify; публичные (`NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`) — ещё и в GitHub Secrets. Токен для загрузки source maps — `SENTRY_AUTH_TOKEN` в GitHub Secrets.

### - [x] 5.3 🤖 Аналитика и мониторинг ошибок
```
Прочитай AGENTS.md, docs/02-tz.md (раздел 9).

Задача: Sentry (@sentry/nextjs: клиент, сервер, source maps при сборке в GitHub Actions). PostHog (posthog-js на клиенте + posthog-node на сервере, через reverse proxy /ingest, чтобы не резали блокировщики): все события раздела 9 этапа 1, identify после онбординга, person properties (locale, character, sign, gender, is_pwa). Без текстов сообщений и данных рождения. Хук useFlag(name). Отключение аналитики в настройках (LGPD), баннер согласия на cookie аналитики.

Готово, когда: события видны в PostHog Live events; тестовая ошибка с клиента и с сервера — в Sentry с читаемым стеком.
```

### - [x] 5.4 🤖 Юридические тексты и удаление аккаунта
```
Прочитай AGENTS.md, docs/01-concept.md (разделы 6, 9), docs/02-tz.md (FR-12.1, FR-13.x).

Задача:
- Черновики на pt-BR в content/legal/: termos-de-uso.md, politica-de-privacidade.md (LGPD: контролёр — физическое лицо [ПЛЕЙСХОЛДЕР]; цели; основания; данные — включая дату, время и место рождения и переписку; cookie; субподрядчики: Supabase, DeepSeek/OpenRouter, PostHog, Sentry, Vultr, в будущем рекламная сеть [ПЛЕЙСХОЛДЕР]; хранение; права субъекта; контакт; удаление), aviso-de-entretenimento.md. Места для проверки юристом пометь [ПРОВЕРИТЬ].
- Публичные страницы /legal/* в (marketing), рендер markdown на сервере.
- /perfil → «Excluir conta»: двойное подтверждение → DELETE /api/v1/me → выход. Публичная страница /delete-account с инструкцией (понадобится Google Play).

Готово, когда: документы доступны по URL; удаление аккаунта стирает все данные.
```

### - [x] 5.5 🤖 Карточки для сторис
```
Прочитай AGENTS.md, docs/01-concept.md (раздел «Визуальный стиль»).

Задача: GET /api/v1/share/:type/:id (tarot | natal | compat | daily) — PNG 1080×1920 через ImageResponse из next/og: кадр персонажа с затемнением, заголовок Cinzel, карты / Большая тройка / процент, цитата (~140 символов), адрес приложения внизу (NEXT_PUBLIC_APP_URL). Без даты и места рождения. Кэш (Cache-Control + хранение по id). Клиент: «Compartilhar» → Web Share API Level 2 (файл картинки, на Android сразу в WhatsApp и Instagram) с фолбэком на скачивание.

Готово, когда: все 4 типа генерируются и аккуратно выглядят; «Compartilhar» на Android открывает системное меню с картинкой.
```

### - [x] 5.6 🤖 Дашборд расходов
```
Прочитай AGENTS.md, docs/02-tz.md (NFR-6, раздел 9).

Задача: страница /admin (доступ по ADMIN_EMAILS, проверка на сервере, noindex). GET /api/v1/admin/stats?from&to: DAU, новые пользователи, доля установивших PWA, сообщения, стоимость LLM (всего, на пользователя, по моделям и режимам), распределение сообщений на пользователя в день (медиана, 90-й перцентиль — нужно для настройки лимитов в шаге 6.6), срабатывания rate limit и дневного бюджета, safety_events по категориям. Простые графики. Без текстов переписки.
Для входа в админку нужен вход по email: magic link Supabase на странице /admin/login.

Готово, когда: видно, сколько стоит один активный пользователь в день.
```

### - [ ] 5.7 🤖 Визуальная полировка
Закрытой беты не будет: приложение проверяем сами и сразу выходим в продакшен. Перед этим убираем «дешёвый» вид интерфейса.
1. Общий стиль: меньше одинаковых рамок-«пилюль», выразительная типографика, фактура, свечение; модалки по возможности заменить сменой экрана с анимацией.
2. Полная история чата: раскрытие с анимацией, с портретом персонажа.
3. Переходы между разделами — «дымная» анимация; ею же прикрыть шов на стыке видео-петель.
4. Карты таро: без «ленивой» подгрузки — рубашка грузится заранее, лица выпавших карт — во время тасовки; при медленной сети — прелоадер с текстом.

### - [ ] 5.8 ✋ ⏩ Регистрация в Google Play Console (заранее)
Аккаунт создан, осталось оплатить $25 и пройти верификацию (документ, адрес, телефон; от нескольких дней до пары недель). Сама публикация — на этапе 8.

Для личных аккаунтов Google требует закрытое тестирование: 12 тестировщиков в течение 14 дней. Беты нет, поэтому тестировщиков нужно будет найти к этапу 8 (знакомые с Android или сообщества взаимного тестирования).

### - [ ] 5.9 ✋ Самопроверка на телефоне
Пройдите приложение с чистого Android-телефона: онбординг, чат с обоими персонажами, расклад, сон, карта, совместимость, послание дня, установка PWA, `/admin`. Замечания — агенту, по одной задаче на чат.

---

# ЭТАП 6. Домен, SEO и публичный запуск (недели 10–12)

### - [ ] 6.1 ✋ Название и домен
1. 3–5 вариантов названия на португальский слух («Oráculo da Lua», «Vidente Luna», …). Для каждого проверьте поиск в Google и Google Play (нет ли прямых конкурентов) и INPI Бразилии (busca.inpi.gov.br).
2. Купите домен `.com` или `.app` (Cloudflare Registrar, Namecheap). Для `.com.br` нужен бразильский CPF или CNPJ.
3. DNS: A-записи `@`, `app`, `cdn` → IP Vultr (216.238.102.161). Если DNS в Cloudflare — без оранжевого облака (DNS only), сертификаты выпускает Coolify.

### - [ ] 6.2 🤖 Переезд на домен и лендинг
```
Прочитай AGENTS.md, docs/02-tz.md (раздел 10, NFR-11).

Задача: перевести проект с sslip.io на домен <ДОМЕН>.
- Архитектура адресов: <ДОМЕН> — маркетинговые и SEO-страницы, app.<ДОМЕН> — приложение ((app) и /api), cdn.<ДОМЕН> — ассеты. Это один контейнер oracul-web с двумя доменами; middleware раскладывает пути по хосту (на корневом домене (app)-маршруты редиректят на app.<ДОМЕН>, и наоборот). Cookie Supabase — на app.<ДОМЕН>.
- Инструкция для Coolify (deploy/README.md, раздел «Переезд на домен»): домены у oracul-web и oracul-cdn; старые sslip-адреса — редирект 301.
- Список изменений env, Supabase (Site URL, Redirect URLs), GitHub Secrets — в deploy/README.md.
- Лендинг на корне (SSG): персонажи с видео idle, что умеет (таро, сны, карта), CTA «Conversar agora», ссылки на /legal. OG-теги и OG-картинка, favicon, robots.txt, sitemap.xml (next metadata API).

Готово, когда: всё доступно по домену с HTTPS; старые ссылки редиректят; Lighthouse лендинга: Performance ≥ 85 на мобильном, SEO ≥ 95.
```
После выполнения: обновите адреса в Supabase и Coolify по списку из `deploy/README.md`. Установленная с sslip-адреса PWA не переедет сама: удалите её с телефона и установите с нового адреса.

### - [ ] 6.3 🤖 SEO-страницы
Бесплатный трафик из Google — главное преимущество веба перед приложением, а для разработчика из Беларуси ещё и самый доступный канал.
```
Прочитай AGENTS.md, docs/01-concept.md, docs/02-tz.md (NFR-11).

Задача: SEO-страницы в src/app/(marketing) на pt-BR (SSG/ISR, без клиентского JS, кроме CTA):
- /horoscopo/<signo>/hoje — из daily_messages, revalidate раз в час; /horoscopo/<signo> — описание знака;
- /tarot/<carta> — 78 страниц: изображение карты, значения прямое и перевёрнутое, в любви, в работе;
- /sonhos/<simbolo> — 200 частых символов (вода, cobra, dente, morte, ex, gravidez…): тексты генерирует скрипт scripts/seo/generate-dreams.ts через LLM в content/sonhos/*.md, я выборочно проверяю;
- /signos/<signo> и /compatibilidade/<signo>-e-<signo> (78 пар).
- Внутренняя перелинковка, хлебные крошки, schema.org (Article, FAQPage, BreadcrumbList), sitemap с разбивкой, canonical.
- CTA на каждой странице: «Pergunte à Luna» / «Pergunte ao Dante» → app.<ДОМЕН> с utm-метками и контекстом (например, сразу открывается толкование этого символа сна).

Готово, когда: страницы собираются; Lighthouse Performance ≥ 85 и SEO ≥ 95 на мобильном; sitemap валиден.
```
После выполнения: добавьте домен в Google Search Console (подтверждение DNS-записью TXT) и отправьте sitemap.

### - [ ] 6.4 🤖 Web Push
Делается после переезда на домен: подписки на пуши привязаны к адресу сайта и с sslip-адреса не переносятся.
```
Прочитай AGENTS.md, docs/02-tz.md (FR-7.3, раздел 6 — push_subscriptions, раздел 7).

Задача:
- VAPID-ключи: скрипт scripts/push/generate-vapid.ts (вывести ключи только в консоль для копирования в env, не сохранять в файлы). Env: VAPID_PUBLIC_KEY (он же NEXT_PUBLIC_VAPID_PUBLIC_KEY), VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:).
- Разрешение просим только по действию пользователя, после 3-го сообщения, с экраном-объяснением от персонажа; на iPhone — только в установленной PWA (иначе сначала предложить установку из 5.1).
- POST/DELETE /api/v1/push/subscription → push_subscriptions.
- В service worker: обработчики push и notificationclick (открыть /chat с карточкой дня, сфокусировать уже открытое окно).
- POST /api/v1/cron/push (CRON_SECRET), запуск каждые 15 минут Scheduled Task Coolify: у кого сейчас push_time в их TZ и есть согласие → «✨ Luna tem uma mensagem para você hoje» (5 вариантов на персонажа, i18n), библиотека web-push; подписки с ответом 404/410 удалять.
- Настройки в /perfil: вкл/выкл, время.

Готово, когда: пуш приходит на Android (Chrome) и на iPhone (установленная PWA) в заданное время; тап открывает чат.
```
После выполнения: сгенерируйте VAPID-ключи, впишите в Coolify и GitHub Secrets, добавьте Scheduled Task `*/15 * * * *` по инструкции.

### - [ ] 6.5 🤖 Сохранение аккаунта: Google и почта (до запуска)
Вход остаётся анонимным: на старте ничего не спрашиваем. Но без привязки данные теряются при очистке браузера, смене телефона и на iPhone при установке PWA (у неё отдельное хранилище от Safari), а купленные velas держать на таком аккаунте нельзя. Делается после 6.2: Google OAuth требует подтверждённого домена.
```
Прочитай AGENTS.md, docs/02-tz.md (FR-1.8), src/lib/supabase/*, src/app/api/v1/auth/anonymous/route.ts.

Задача: привязка постоянного входа к текущему анонимному пользователю без потери данных (user id не меняется).
- Способы: «Continuar com Google» (supabase.auth.linkIdentity, provider google) и почта со ссылкой для входа (updateUser({ email }) → письмо с подтверждением). Без паролей.
- Route handler /auth/callback: обмен кода на сессию, возврат на экран, с которого начали.
- Вход на другом устройстве: «Já tenho conta» — ссылка на первом экране онбординга и в профиле (signInWithOAuth Google / signInWithOtp email). Если в текущем анонимном аккаунте уже есть переписка, предупредить, что она останется в нём (слияние аккаунтов не делаем).
- Где предлагаем (сцена с репликой персонажа, i18n, не модалка): в профиле всегда; после построения натальной карты; на 3-й день активности; на iPhone перед установкой PWA. Не чаще раза в 3 дня, отказ запоминается. Перед покупкой (этап 10) — обязательно.
- Email не храним в своих таблицах (он есть в auth.users) и не пишем в логи. Удаление аккаунта (5.4) удаляет и способы входа.
- Ошибка identity_already_exists (этот Google уже привязан к другому аккаунту) — понятный текст и предложение войти.
- Аналитика: account_saved { method }.

Готово, когда: анонимный пользователь сохраняет аккаунт через Google и через почту; на втором устройстве входит и видит свою историю, карту и сны; тесты на неизменность user id при привязке проходят.
```
После выполнения:
1. Google Cloud Console → OAuth consent screen (External, домен из 6.1, ссылки на /legal) → OAuth Client ID (Web) с redirect `https://<project>.supabase.co/auth/v1/callback`. Client ID и Secret — в Supabase → Authentication → Providers → Google.
2. Supabase → Authentication → включите Manual linking (без него linkIdentity не работает); в Redirect URLs добавьте `https://app.<ДОМЕН>/auth/callback`.
3. Почта: подключите SMTP-провайдер (Resend, Brevo — бесплатного тарифа хватит) в Supabase → Authentication → SMTP. Встроенная отправка Supabase — всего несколько писем в час.

### - [ ] 6.6 🤖 Velas и суточные лимиты (обязательно до публичного запуска)
Беты нет, поэтому дневную норму задаём по оценке стоимости из дашборда 5.6 (ваши собственные диалоги) и правим после запуска по реальным данным. Запускаемся только с velas, реклама — этап 7, после запуска.
```
Прочитай AGENTS.md, docs/01-concept.md (раздел 6), docs/02-tz.md (FR-10.1…FR-10.3, FR-10.6, FR-2.7).
Данные из дашборда 5.6: стоимость одного сообщения ≈ <X>$. Данных по поведению пользователей пока нет.

Задача: src/lib/billing/ — реализация Billing с velas, включается LIMITS_ENABLED=true (при false остаётся безлимитный режим из шага 3.7; защита из 3.7 продолжает работать в обоих режимах).
- Конфиг стоимости действий (FR-10.2) и ежедневного начисления (FR-10.3) в одном файле; дневную норму предложи по стоимости сообщения и бюджету LLM_DAILY_BUDGET_USD (норма должна легко меняться через env, чтобы подстроить её после запуска), обоснуй в описании коммита.
- Ежедневное начисление лениво: при первом запросе за день (по TZ пользователя) баланс доводится до дневной нормы (не суммируется сверх неё).
- spend(user, action, ref): одна транзакция Postgres, SELECT … FOR UPDATE по wallets, запись в wallet_transactions с уникальным ref.
- Списание только после успешного ответа LLM; прерванный до 50 токенов ответ не списывается; кризисные ответы (шаг 3.6) не списываются.
- credit(user, amount, reason, ref) — для рекламы (этап 7) и будущих платежей; бонус 10 velas при регистрации и разовый бонус за сохранение аккаунта из шага 6.5 (ref = account_saved:<user id>).
- Allowlist (env LIMITS_ALLOWLIST — user id через запятую): для них безлимит (вы, тестировщики).
- GET /api/v1/wallet; SSE meta с остатком после каждого ответа.
- Клиент (показывается только при включённых лимитах — флаг из /api/v1/wallet): индикатор velas в шапке чата; при insufficient_funds — экран «velas acabaram» по FR-10.6 (реплика персонажа из i18n, таймер до обновления, предложение включить пуш «avise-me quando as velas voltarem»; место под кнопку «assistir anúncio» — скрыто до этапа 7).
- Тесты: 10 параллельных списаний при балансе 5 → ровно 5 успешных; начисление по TZ; идемпотентность ref; режим LIMITS_ENABLED=false не списывает.

Готово, когда: тесты проходят; с LIMITS_ENABLED=true лимит работает в UI; с false всё как раньше.
```
После выполнения: в Coolify у `oracul-web` поставьте `LIMITS_ENABLED=true`, свой user id — в `LIMITS_ALLOWLIST`, нажмите Redeploy.

### - [ ] 6.7 ✋ Публичный запуск
1. Пройдите онбординг на домене с чистого телефона: установка PWA, чат, расклад, пуш.
2. Заведите аккаунты проекта в TikTok, Instagram, Kwai.
3. Контент: короткие вертикальные видео — петля персонажа + субтитры с популярным вопросом («Ele vai voltar?», «Sonhei com cobra…») + ответ + CTA. Монтаж в CapCut, 1 видео в день. Ссылка в профиле — на лендинг с utm.
4. Платная реклама на этом этапе не обязательна: сначала проверьте удержание на органике и рост из Google (Search Console).

---

# ЭТАП 7. Реклама на сайте (недели 12–14)

Google AdSense для Беларуси закрыт, поэтому используем рекламные сети, которые работают с физлицами по всему миру и платят криптовалютой, Payoneer или WebMoney. Главный риск таких сетей — агрессивные форматы (попандеры, редиректы, «push-подписки»), которые разрушают атмосферу и могут привести к пометке сайта в Google Safe Browsing. Включаем только аккуратные форматы.

### - [ ] 7.1 ✋ Выбор рекламной сети
1. Зарегистрируйтесь как паблишер в 2–3 сетях: **Monetag**, **Adsterra**, по желанию HilltopAds или Clickadu. Укажите настоящие данные, выплаты — USDT или Payoneer.
2. До подключения уточните у поддержки и запишите ответы:
   - работаете ли с паблишером из Беларуси, какие способы и минимальная сумма выплат;
   - есть ли трафик-спрос на Бразилию (CPM по форматам для BR, мобильный трафик);
   - есть ли **rewarded**-формат для веба и postback (серверное уведомление о досмотре);
   - можно ли отключить попандеры, редиректы и push-подписки, оставив только interstitial, баннеры и rewarded;
   - пропускают ли сайт с эзотерикой и «suggestive»-персонажами 18+.
3. Добавьте сайт, подтвердите владение (файл или метатег — агент добавит), создайте зоны: `rewarded_velas`, `interstitial_main`, при желании `banner_seo` (только на SEO-страницах, не в чате).
4. ID зон и название сети впишите в промпт шага 7.2.

### - [ ] 7.2 🤖 Реклама в приложении и на SEO-страницах
```
Прочитай AGENTS.md, docs/01-concept.md (раздел 6), docs/02-tz.md (FR-10.4, FR-10.5, FR-10.6, раздел 7). Рекламная сеть: <ВПИСАТЬ ИЗ 7.1>, зоны: <ВПИСАТЬ>.

Задача: подключить сеть за собственным интерфейсом AdsProvider (init, showRewarded, showInterstitial, renderBanner, consent) в src/lib/ads, чтобы сеть можно было заменить или сравнить A/B без изменений UI.
- Скрипты сети загружаются лениво (next/script, strategy lazyOnload) и только после согласия на рекламу (баннер согласия LGPD).
- Запрещено: попандеры, редиректы, push-подписки сети, автозвук, баннеры поверх персонажа. Если скрипт сети пытается открыть новое окно или перехватить клик — отключить его (проверь вручную и опиши в README).
- Rewarded: на экране «velas acabaram» и в шапке («+5 velas») кнопка «Assistir anúncio»; лимит N в сутки (конфиг на сервере, отдаётся в /api/v1/wallet). Начисление: POST /api/v1/ads/reward с одноразовым nonce (выдаётся перед показом); если сеть поддерживает postback — GET/POST /api/v1/webhooks/ads проверяет подпись и идемпотентно по transaction id вызывает Billing.credit, клиент поллит /api/v1/wallet. Без postback — клиентское событие с серверной защитой (nonce, лимит в сутки, rate limit, минимальное время просмотра).
- Interstitial: не чаще 1 раза в 6 минут, только при переходах между экранами или после завершённого расклада, никогда во время стрима ответа; не показывать в первые 10 минут после первого визита.
- Баннер только на SEO-страницах (не в (app)), без сдвига вёрстки (зарезервированное место).
- Если реклама заблокирована (adblock) — rewarded-кнопка скрыта, пользователь просто ждёт обновления velas.
- Аналитика: rewarded_offered, rewarded_completed, interstitial_shown, ad_error.
- ads.txt на корне домена — из конфига.

Готово, когда: на тестовых зонах rewarded начисляет velas ровно один раз, interstitial соблюдает частоту, Lighthouse лендинга не просел больше чем на 5 пунктов.
```

### - [ ] 7.3 ✋ Проверка дохода
1. Через 1–2 недели сравните в дашборде сети и в 5.6: доход на активного пользователя в день против стоимости LLM на него.
2. Проверьте сайт в Google Safe Browsing (transparencyreport.google.com/safe-browsing/search) — если появилась пометка, немедленно отключите сеть.
3. Если доход низкий — попробуйте вторую сеть из 7.1 (переключение через AdsProvider) или поменяйте норму velas.

---

# ЭТАП 8. Google Play через TWA (недели 14–17)

Trusted Web Activity — это Android-приложение-оболочка, которое открывает нашу PWA на весь экран без адресной строки. Нативного кода и отдельной разработки нет; обновления сайта сразу видны в приложении.

### - [ ] 8.1 🤖 Сборка TWA
```
Прочитай AGENTS.md, docs/02-tz.md (разделы 1, 10).

Задача: упаковка PWA в Android-приложение через Bubblewrap (@bubblewrap/cli) в папке android-twa/.
- twa-manifest.json: packageId com.<домен-наоборот>.app, host app.<ДОМЕН>, start_url /chat, цвета и иконки из manifest, splash, orientation portrait, включённые уведомления (notification delegation, чтобы Web Push приходил как уведомления приложения).
- Digital Asset Links: роут /.well-known/assetlinks.json в Next.js (SHA-256 отпечатки ключа загрузки и ключа подписи Google Play — из env ASSETLINKS_SHA256, через запятую).
- Определение запуска из TWA (document.referrer android-app:// или параметр start_url ?source=twa) → флаг is_twa в аналитике; в TWA не показывать предложение установки PWA.
- Реклама в TWA: по умолчанию выключена (флаг ADS_IN_TWA=false) — правила Google Play о рекламе строже, чем у веб-сетей; включение — только после проверки правил.
- GitHub Actions: сборка AAB по тегу android-v*, ключ подписи — из GitHub Secrets (base64 keystore + пароли), без хранения ключа в репозитории.
- docs/android-twa.md: как создать ключ, как собрать локально, как обновлять versionCode.

Готово, когда: APK ставится на телефон, открывается без адресной строки (значит, assetlinks настроен верно), пуши приходят.
```

### - [ ] 8.2 ✋ Публикация в Google Play
1. Создайте ключ загрузки по `docs/android-twa.md`, сохраните keystore и пароли в менеджер паролей и в GitHub Secrets. **Потеря ключа = невозможность обновлять приложение.**
2. Play Console → Create app → категория Entertainment, бесплатное, «содержит рекламу» — по факту флага `ADS_IN_TWA`.
3. Content rating (IARC): честно отметьте suggestive-тематику (ожидаемо Mature 17+). Target audience: 18+.
4. Data safety: дата и место рождения, сообщения, идентификаторы (аналитика). Account deletion URL: `https://app.<ДОМЕН>/delete-account`. Privacy policy URL — из 5.4.
5. Включите Play App Signing, скопируйте SHA-256 ключа подписи Google в env `ASSETLINKS_SHA256` (вместе с отпечатком ключа загрузки) → Redeploy.
6. Скриншоты — «приличные», без акцента на декольте. Описание на pt-BR (попросите агента написать и вычитать).
7. Загрузите AAB в трек **Closed testing**, добавьте 12+ тестировщиков (см. 5.8); они должны установить приложение и пользоваться им 14 дней.
8. После 14 дней — заявка на Production.

---

# ЭТАП 9. Голос (неделя 17–18)

### - [ ] 9.1 ✋ Голоса
1. elevenlabs.io → тариф Starter ($5) для тестов.
2. Voice Library → фильтр Portuguese (Brazil): подберите голос Луны (тёплый, низкий, интимный) и Данте (глубокий, спокойный). Или Voice Design по описанию.
3. Прослушайте 20 фраз каждого: ударения, «Ascendente», «Escorpião», имена. ID голосов → `.env.local` и Coolify.

### - [ ] 9.2 🤖 Озвучка ответов
```
Прочитай AGENTS.md, docs/02-tz.md (FR-11.x, раздел 5.1).

Задача:
- src/lib/tts/: интерфейс TtsProvider, реализация ElevenLabs (multilingual-модель с pt-BR), заготовка Azure (с visemes в JSON для будущего липсинка).
- POST /api/v1/tts { messageId } → Billing.spend('voice') → текст по предложениям → синтез → склейка → файл /data/oracul/assets/tts/<sha256(text+voice)>.mp3 (тот же том, что у oracul-cdn, примонтирован в oracul-web через persistent storage Coolify) → URL через cdn.<ДОМЕН>. Повторный запрос — из кэша без списания.
- Очистка текста: markdown, эмодзи, «R$» → «reais», числа.
- Клиент: кнопка «Ouvir» у ответов; воспроизведение через <audio> (запуск только по жесту пользователя — требование iOS); AvatarStage → speaking на время звука; AvatarRenderer.attachAudio вызывается (no-op в LoopAvatar — задел под AI-аватар).

Готово, когда: ответ озвучивается голосом персонажа на Android и iPhone, аватар «говорит» синхронно со звуком; повтор — из кэша.
```

---

# ЭТАП 10. Монетизация на пользователях (когда появится трафик)

Ориентир для старта: 1 000+ активных в день и понятные данные из 5.6 и рекламной сети (доход против расходов на одного пользователя).

### - [ ] 10.1 ✋ Юрлицо и платёжный провайдер
1. Оформите ИП или компанию в юрисдикции, где доступны нужные провайдеры (вопрос к местному бухгалтеру).
2. Провайдеры для Бразилии без бразильского юрлица: EBANX, dLocal (кросс-бордер PIX); Stripe — если доступен в стране юрлица; Mercado Pago — нужен CPF или CNPJ. Спросите комиссию, сроки выплат, отношение к эзотерике и «suggestive»-контенту.
3. Для версии в Google Play цифровые товары продаются только через Play Billing (комиссия 15% на первый $1 млн в год): в Play Console включите платёжный профиль (merchant) и создайте продукты.

### - [ ] 10.2 🤖 Веб-платежи
```
Прочитай AGENTS.md, docs/02-tz.md (FR-10.7). Провайдер: <ВПИСАТЬ>.

Задача: PaymentProvider { createCheckout, verifyWebhook } + реализация по актуальной документации провайдера (sandbox). Продукты: velas_50 (R$ 9,90), velas_150 (R$ 24,90), velas_350 (R$ 49,90), sub_monthly (R$ 24,90), sub_yearly (R$ 149,90). POST /api/v1/billing/checkout; POST /api/v1/webhooks/payments (подпись, идемпотентность, Billing.credit / subscriptions). Экран PIX (QR, «Copiar código», поллинг статуса). Подписка «Oráculo+»: отключает рекламу, повышенный дневной лимит (fair use 200 сообщений), голос без списания. Пейволл (из «velas acabaram», шапки, платных функций): реплика персонажа, карточки подписки и пакетов, A/B заголовков через useFlag.

Готово, когда: sandbox-платёж начисляет velas; повторный вебхук не удваивает начисление; у подписчика нет рекламы.
```

### - [ ] 10.3 🤖 Покупки в версии для Google Play
```
Прочитай AGENTS.md, docs/02-tz.md (FR-10.7), docs/android-twa.md.

Задача: Play Billing в TWA через Digital Goods API + Payment Request API (включить playBilling в twa-manifest). Те же продукты, что в 10.2. В TWA показывать только Play Billing (веб-провайдер скрыт — требование Google Play), на сайте — только веб-провайдер. Серверная проверка покупки через Google Play Developer API (service account), идемпотентно по purchaseToken, Real-time developer notifications (Pub/Sub → POST /api/v1/webhooks/google-play) для продлений и отмен подписки. Инструкция по созданию продуктов и service account — в docs/android-twa.md.

Готово, когда: тестовая покупка (license testers) в TWA начисляет velas или активирует подписку, отмена подписки отражается на сервере.
```

---

# ЭТАП 11. Развитие

### - [ ] 11.1 🤖 Исследование и прототип AI-аватара
```
Прочитай AGENTS.md, docs/02-tz.md (раздел 5.1).

Задача: сравни по актуальной документации и ценам Simli, HeyGen Interactive Avatar / LiveAvatar, Tavus CVI, D-ID Agents (цена минуты, задержка, pt-BR, свой образ по фото или видео, политика контента для «suggestive»-образов, web SDK, работа в мобильном Chrome и Safari). Отчёт docs/research/realtime-avatar.md с рекомендацией и стоимостью на одного пользователя. Прототип RealtimeAvatar (реализует AvatarRenderer) за feature flag: аудио из нашего TTS → сервис → видеопоток (WebRTC) в AvatarStage; сессия через наш route handler, ключи только на сервере, лимит длительности.

Готово, когда: отчёт + демо на телефоне с одним персонажем.
```
Технически это не сложнее видеозвонка, потому что AvatarStage уже рассчитан на замену рендерера. Ограничения — цена минуты и модерация образа у сервиса. Разумно вводить как платную функцию.

### - [ ] 11.2 🤖 Испанский язык
```
Прочитай AGENTS.md, docs/02-tz.md (Приложение А).

Задача: es-локализация (es-MX базовая; es-AR — «vos»): i18n всех экранов, адаптация персон и режимов, названия карт и позиций, линии кризисной помощи по странам (Мексика, Аргентина, Колумбия, Чили, Перу) — с проверкой актуальности. Определение локали по Accept-Language + ручной выбор. SEO-страницы на испанском под префиксом /es/ с hreflang.

Готово, когда: приложение, ответы персонажей и SEO-страницы полностью на испанском.
```

### - [ ] 11.3 🤖 Расширение SEO
```
Прочитай AGENTS.md, docs/01-concept.md.

Задача: по данным Search Console (я пришлю выгрузку запросов) — расширить сонник до 500+ символов, добавить страницы «número do anjo» (111, 222, 333…), лунный календарь, ретроградный Меркурий, гороскоп на неделю и месяц. Те же правила качества, что в 6.3.

Готово, когда: новые страницы в sitemap, Lighthouse не просел.
```

### - [ ] 11.4 🎨 Новые персонажи и собственная колода
Те же шаги, что в этапе 1 (1.3–1.8). Для колоды: 15–20 старших арканов вручную → лучшие 3–4 карты подаются как референсы стиля (FLUX.2 / Seedream принимают несколько картинок) → остальные карты по шаблону:
```
Same art style as the reference cards, tarot card "[CARD NAME]", [классическое описание сюжета RWS], ornate golden border, deep indigo and burgundy palette, antique gold accents, symbolic, mystical, vertical 4:7, no text
```

---

## Ориентировочные сроки и бюджет

| Этап | Недели | Расходы |
|---|---|---|
| 0–1. Старт и арт | 1–3 | OpenRouter $25–50 |
| 2–4. Фундамент, чат, мистика | 1–8 | DeepSeek $5–15, Vultr (уже есть) |
| 5–6. PWA, домен, SEO, запуск | 8–12 | домен ~$10–15 в год |
| 7. Реклама | 12–14 | — |
| 8. Google Play (TWA) | 14–17 | $25 разово |
| 9. Голос | 17–18 | ElevenLabs $5–22 в месяц |
| **Итого до публичного запуска (этап 6)** | **~12 недель** | **~$150–350** |
