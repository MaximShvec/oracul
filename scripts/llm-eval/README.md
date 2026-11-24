# Сравнение моделей на португальском

Скрипт гоняет 12 диалогов (Луна и Данте) через те же промпты, что чат (`buildChatContext`), и пишет CSV для оценки носителем.

Ключи берутся из `.env.local`: `DEEPSEEK_API_KEY` и, для моделей OpenRouter, `OPENROUTER_API_KEY`. В лог ключи не попадают. Модель без ключа остаётся в CSV со статусом `SKIPPED`.

```bash
pnpm llm:eval
```

Файл появляется в `scripts/llm-eval/out/results-<время>.csv` (UTF-8 с BOM). Колонки `naturalidade`, `personagem`, `atmosfera` и `observações` пустые: их заполняет носитель оценками 1–5 и замечанием, как сказал бы живой человек.

Модели — в `models.json`, сценарии — в `scenarios.json`. Одновременно идёт не больше 3 запросов. Ответ 429 или 5xx повторяется до 3 раз.
