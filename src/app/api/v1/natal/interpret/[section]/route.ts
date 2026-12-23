import { createHash } from "node:crypto";
import { errorJson } from "@/lib/api/http";
import { createSseResponse } from "@/lib/api/sse";
import { loadProfile } from "@/lib/api/profile";
import { billing, chargeableLength, type Charge } from "@/lib/billing";
import { recordLlmCost } from "@/lib/billing/llm-usage";
import { streamCompletion } from "@/lib/llm";
import { logger } from "@/lib/log";
import { loadNatalChart, readInterpretation, saveInterpretation } from "@/lib/natal/load";
import { formatNatalData } from "@/lib/natal/text";
import { buildChatContext, createTagStream } from "@/lib/prompts";
import { leakedPrompt, promptLeakFallback } from "@/lib/safety/filter";
import { characterIdSchema, type CharacterId } from "@/lib/shared/profile";
import { natalSectionCost, natalSectionSchema } from "@/lib/shared/natal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Locale } from "@/i18n";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const locales = new Set<Locale>(["pt-BR", "es", "en"]);

async function requestedCharacter(
  request: Request,
  fallback: string | null,
): Promise<CharacterId> {
  try {
    const json = (await request.json()) as { characterId?: unknown };
    const parsed = characterIdSchema.safeParse(json.characterId);
    if (parsed.success) return parsed.data;
  } catch {
    // Пустое тело — берём персонажа профиля.
  }
  const fromProfile = characterIdSchema.safeParse(fallback);
  return fromProfile.success ? fromProfile.data : "luna";
}

export async function POST(
  request: Request,
  context: { params: Promise<{ section: string }> },
): Promise<Response> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return errorJson("unauthorized", "Sign in required.", 401);

  const { section: rawSection } = await context.params;
  const section = natalSectionSchema.safeParse(rawSection);
  if (!section.success) return errorJson("invalid_body", "Unknown chart section.", 400);

  const userId = data.user.id;
  const profile = await loadProfile(userId);
  const characterId = await requestedCharacter(
    request,
    profile?.defaultCharacter ?? null,
  );
  const locale = locales.has(profile?.locale as Locale)
    ? (profile?.locale as Locale)
    : "pt-BR";
  const chart = await loadNatalChart(userId);
  if (chart.status !== "ready") {
    return errorJson("incomplete", "Birth date and place are required.", 422);
  }

  const cached = await readInterpretation({
    userId,
    section: section.data,
    locale,
    characterId,
  });
  const gender =
    profile?.gender === "female" || profile?.gender === "male"
      ? profile.gender
      : "unspecified";
  const modeData = formatNatalData(chart.chart, section.data);
  // Платим за раздел конкретной карты: повтор после обрыва бесплатен, новая карта — нет.
  const charge: Charge = {
    cost: natalSectionCost(section.data),
    ref: [
      "chart",
      userId,
      section.data,
      locale,
      characterId,
      createHash("sha256").update(modeData).digest("hex").slice(0, 16),
    ].join(":"),
  };
  const contextMessages = buildChatContext({
    characterId,
    mode: "natal",
    locale,
    user: {
      name: profile?.displayName?.trim() || "você",
      gender,
      sign: chart.chart.bodies.find((body) => body.id === "sun")?.sign ?? null,
    },
    memory: [],
    history: [],
    modeData,
    vars: { section: section.data },
    now: new Date(),
  }).messages;

  return createSseResponse(request, {
    run: async (send, signal) => {
      if (cached) {
        send("token", { text: cached });
        send("done", { cached: true });
        return;
      }
      const decision = await billing.canSpend(userId, "chart", charge);
      if (!decision.ok) {
        send("error", { code: decision.code, message: decision.message });
        return;
      }

      const tags = createTagStream();
      let visible = "";
      let costUsd = 0;
      let model: string | undefined;
      try {
        for await (const event of streamCompletion({
          profile: "interpret",
          messages: [
            ...contextMessages,
            { role: "user", content: "Interpret this section of my chart." },
          ],
          signal,
        })) {
          if (event.type === "token") {
            const parsed = tags.push(event.text);
            if (parsed.text) {
              visible += parsed.text;
              send("token", { text: parsed.text });
            }
            if (parsed.emotion) send("emotion", { emotion: parsed.emotion });
            continue;
          }
          const tail = tags.flush();
          if (tail.text) {
            visible += tail.text;
            send("token", { text: tail.text });
          }
          if (tail.emotion) send("emotion", { emotion: tail.emotion });
          costUsd = event.costUsd;
          model = event.model;
        }
        if (leakedPrompt(visible)) {
          visible = promptLeakFallback;
          send("replace", { text: visible });
        }
        const text = visible.trim();
        if (text) {
          await saveInterpretation({
            userId,
            section: section.data,
            locale,
            characterId,
            content: text,
          });
          await billing.spend(userId, "chart", costUsd, charge);
          await recordLlmCost("natal", userId, { costUsd, model });
        }
        send("done", { cached: false });
      } catch (streamError) {
        if (signal.aborted) {
          if (chargeableLength(visible)) {
            await billing.spend(userId, "chart", costUsd, charge);
          }
          return;
        }
        logger.error(
          { err: streamError instanceof Error ? streamError.name : "error" },
          "natal interpretation failed",
        );
        send("error", { code: "stream_error", message: "The reading was interrupted." });
      }
    },
  });
}
