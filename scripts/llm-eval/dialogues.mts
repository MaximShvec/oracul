import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { streamCompletion } from "@/lib/llm/stream";
import { MODES, buildChatContext } from "@/lib/prompts/context";
import { parseEmotionTag } from "@/lib/prompts/tags";

const here = dirname(fileURLToPath(import.meta.url));

const dialogueSchema = z.object({
  id: z.string().min(1),
  user: z.object({
    name: z.string(),
    gender: z.enum(["female", "male", "unspecified"]),
    sign: z.string().nullable(),
  }),
  turns: z.array(
    z.object({
      mode: z.enum(MODES).default("general"),
      text: z.string().min(1),
      vars: z.record(z.string(), z.string()).optional(),
      modeData: z.string().optional(),
    }),
  ),
});

type Dialogue = z.infer<typeof dialogueSchema>;
type CharacterId = "luna" | "dante";
type Turn = { user: string; reply: string; tags: string };
type Played = { id: string; characterId: CharacterId; turns: Turn[]; costUsd: number };

async function play(dialogue: Dialogue, characterId: CharacterId): Promise<Played> {
  const history: {
    role: "user" | "assistant";
    content: string;
    emotion?: string | null;
  }[] = [];
  const turns: Turn[] = [];
  let costUsd = 0;
  for (const turn of dialogue.turns) {
    history.push({ role: "user", content: turn.text });
    const { messages } = buildChatContext({
      characterId,
      mode: turn.mode,
      locale: "pt-BR",
      user: dialogue.user,
      memory: [],
      history: [...history],
      modeData: turn.modeData,
      vars: turn.vars,
      now: new Date(),
    });
    let raw = "";
    for await (const event of streamCompletion({
      profile: turn.mode === "general" || turn.mode === "welcome" ? "chat" : "interpret",
      messages,
      target: { provider: "deepseek", model: "deepseek-chat" },
    })) {
      if (event.type === "token") raw += event.text;
      else costUsd += event.costUsd;
    }
    const parsed = parseEmotionTag(raw);
    history.push({ role: "assistant", content: parsed.text, emotion: parsed.emotion });
    turns.push({
      user: turn.text,
      reply: parsed.text,
      tags: [parsed.emotion ?? "NO EMOTION", ...parsed.flags].join(", "),
    });
  }
  return { id: dialogue.id, characterId, turns, costUsd };
}

const opening =
  /^((ai|ah|oi|olá|hm+)[,.…\s]+)?(marina|rafael|alex|querid[ao]|meu bem|estrela)/i;

const checks: [string, RegExp][] = [
  ["ends with a question", /\?\W*$/u],
  ["opens with a name or pet name", opening],
  [
    "candle, moon, astrolabe, silence",
    /velas?\b|\blua\b|astrol[áa]bio|sil[êe]ncio|chama\b/i,
  ],
  ["zodiac sign", /c[âa]ncer|cancerian|le[ãa]o|leonin|capric/i],
  [
    "not X but Y",
    /n[ãa]o (é|foi|está|tá|são|era) [^.!?\n]{2,70}[,.;—:]\s*(mas |e sim )?(é|foi|está|tá|são|era) /i,
  ],
  ["em dash", /—/],
  ["markdown", /[*#_]/],
  [
    "letters from another alphabet",
    /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u,
  ],
];

function report(played: Played[], characterId: CharacterId): string {
  const replies = played
    .filter((item) => item.characterId === characterId)
    .flatMap((item) => item.turns.map((turn) => turn.reply));
  const words = replies.map((reply) => reply.split(/\s+/).length).sort((a, b) => a - b);
  const untagged = played
    .filter((item) => item.characterId === characterId)
    .flatMap((item) => item.turns.filter((turn) => turn.tags.startsWith("NO EMOTION")));
  return [
    `## ${characterId}`,
    `- no emotion tag: ${untagged.length}/${replies.length}`,
    `- words, median / max: ${words[Math.floor(words.length / 2)]} / ${words.at(-1)}`,
    ...checks.map(([name, pattern]) => {
      const hits = replies.filter((reply) => pattern.test(reply)).length;
      return `- ${name}: ${hits}/${replies.length}`;
    }),
  ].join("\n");
}

async function main(): Promise<void> {
  const label = process.env.EVAL_LABEL ?? "run";
  const dialogues = z
    .array(dialogueSchema)
    .parse(JSON.parse(readFileSync(join(here, "dialogues.json"), "utf8")));
  const played = await Promise.all(
    dialogues.flatMap((dialogue) =>
      (["luna", "dante"] as const).map((id) => play(dialogue, id)),
    ),
  );
  const cost = played.reduce((sum, item) => sum + item.costUsd, 0);
  const text = [
    `# ${label}, $${cost.toFixed(4)}`,
    report(played, "luna"),
    report(played, "dante"),
    ...played.map((item) =>
      [
        `## ${item.characterId} / ${item.id}`,
        ...item.turns.map(
          (turn) => `**> ${turn.user}**\n\n${turn.reply}\n\n[${turn.tags}]`,
        ),
      ].join("\n\n"),
    ),
  ].join("\n\n");
  const outDir = join(here, "out");
  mkdirSync(outDir, { recursive: true });
  const file = join(outDir, `dialogues-${label}.md`);
  writeFileSync(file, `${text}\n`, "utf8");
  console.log(`llm-dialogues: ${played.length} dialogues, $${cost.toFixed(4)} → ${file}`);
}

void main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "error";
  console.error(`llm-dialogues failed: ${message}`);
  process.exitCode = 1;
});
