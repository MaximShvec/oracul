import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { providers, type ProviderId } from "@/lib/llm/config";
import { LlmFirstTokenTimeoutError, LlmHttpError } from "@/lib/llm/errors";
import { streamCompletion } from "@/lib/llm/stream";
import { buildChatContext, type ChatMode } from "@/lib/prompts/context";

const here = dirname(fileURLToPath(import.meta.url));
const PARALLEL = 3;

const modelSchema = z.object({
  provider: z.enum(["deepseek", "openrouter"]),
  model: z.string().min(1),
});

const scenarioSchema = z.object({
  id: z.string().min(1),
  characterId: z.enum(["luna", "dante"]),
  mode: z.enum(["general", "dream", "tarot"]),
  user: z.string().min(1),
  modeData: z.string().optional(),
  vars: z.record(z.string(), z.string()).optional(),
});

type ModelRow = z.infer<typeof modelSchema>;
type Scenario = z.infer<typeof scenarioSchema>;

type Result = {
  model: string;
  character: string;
  scenario: string;
  reply: string;
  firstTokenMs: string;
  totalMs: string;
  tokensIn: string;
  tokensOut: string;
  costUsd: string;
};

const columns = [
  "model",
  "character",
  "scenario",
  "reply",
  "first_token_ms",
  "total_ms",
  "tokens_in",
  "tokens_out",
  "cost_usd",
  "naturalidade",
  "personagem",
  "atmosfera",
  "observações",
] as const;

function cell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function hasKey(provider: ProviderId): boolean {
  const value = process.env[providers[provider].apiKeyEnv];
  return Boolean(value && value.length > 0);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryable(error: unknown): boolean {
  if (error instanceof LlmFirstTokenTimeoutError) return true;
  return error instanceof LlmHttpError && (error.status === 429 || error.status >= 500);
}

async function ask(model: ModelRow, scenario: Scenario): Promise<Result> {
  const base = {
    model: model.model,
    character: scenario.characterId,
    scenario: scenario.id,
  };
  if (!hasKey(model.provider)) {
    return {
      ...base,
      reply: "SKIPPED: missing API key",
      firstTokenMs: "",
      totalMs: "",
      tokensIn: "",
      tokensOut: "",
      costUsd: "",
    };
  }

  const context = buildChatContext({
    characterId: scenario.characterId,
    mode: scenario.mode as ChatMode,
    locale: "pt-BR",
    user: { name: "Marina", gender: "female", sign: "câncer" },
    memory: [],
    history: [{ role: "user", content: scenario.user }],
    modeData: scenario.modeData,
    vars: scenario.vars,
    now: new Date(),
  });
  const profile = scenario.mode === "general" ? "chat" : "interpret";

  let lastError: unknown;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const started = Date.now();
    let firstTokenMs = "";
    let reply = "";
    try {
      for await (const event of streamCompletion({
        profile,
        messages: context.messages,
        target: model,
      })) {
        if (event.type === "token") {
          if (!firstTokenMs) firstTokenMs = String(Date.now() - started);
          reply += event.text;
          continue;
        }
        return {
          ...base,
          reply,
          firstTokenMs,
          totalMs: String(Date.now() - started),
          tokensIn: String(event.usage.tokensIn),
          tokensOut: String(event.usage.tokensOut),
          costUsd: String(event.costUsd),
        };
      }
      throw new Error("stream ended without usage");
    } catch (error) {
      lastError = error;
      if (!retryable(error) || attempt === 3) break;
      await sleep(1000 * 2 ** attempt);
    }
  }

  const status = lastError instanceof LlmHttpError ? String(lastError.status) : "error";
  console.log(`${model.model} ${scenario.id} failed ${status}`);
  return {
    ...base,
    reply: `ERROR: ${status}`,
    firstTokenMs: "",
    totalMs: "",
    tokensIn: "",
    tokensOut: "",
    costUsd: "",
  };
}

async function mapPool<T, R>(items: T[], worker: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function run(): Promise<void> {
    while (next < items.length) {
      const index = next;
      next += 1;
      const item = items[index];
      if (!item) continue;
      results[index] = await worker(item);
    }
  }
  const workers = Math.min(PARALLEL, items.length);
  await Promise.all(Array.from({ length: workers }, () => run()));
  return results;
}

async function main(): Promise<void> {
  const models = z
    .array(modelSchema)
    .parse(JSON.parse(readFileSync(join(here, "models.json"), "utf8")));
  const scenarios = z
    .array(scenarioSchema)
    .parse(JSON.parse(readFileSync(join(here, "scenarios.json"), "utf8")));

  const jobs = models.flatMap((model) =>
    scenarios.map((scenario) => ({ model, scenario })),
  );
  const rows = await mapPool(jobs, ({ model, scenario }) => ask(model, scenario));

  const stamp = new Date().toISOString().replaceAll(":", "-");
  const outDir = join(here, "out");
  mkdirSync(outDir, { recursive: true });
  const file = join(outDir, `results-${stamp}.csv`);
  const body = [
    columns.join(","),
    ...rows.map((row) =>
      [
        row.model,
        row.character,
        row.scenario,
        row.reply,
        row.firstTokenMs,
        row.totalMs,
        row.tokensIn,
        row.tokensOut,
        row.costUsd,
        "",
        "",
        "",
        "",
      ]
        .map(cell)
        .join(","),
    ),
  ].join("\n");
  writeFileSync(file, `\uFEFF${body}\n`, "utf8");
  console.log(`llm-eval: ${rows.length} rows → ${file}`);
}

void main().catch((error: unknown) => {
  const name = error instanceof Error ? error.name : "Error";
  console.error(`llm-eval failed: ${name}`);
  process.exitCode = 1;
});
