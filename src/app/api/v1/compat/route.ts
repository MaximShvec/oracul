import { createHash } from "node:crypto";
import { errorJson, parseBody } from "@/lib/api/http";
import { createSseResponse } from "@/lib/api/sse";
import { loadProfile } from "@/lib/api/profile";
import { withAuth } from "@/lib/api/with-auth";
import { billing, chargeableLength, type Charge } from "@/lib/billing";
import { recordLlmCost } from "@/lib/billing/llm-usage";
import { chartForBirth } from "@/lib/compat/birth";
import { getPartner } from "@/lib/compat/partners";
import { readCompat, saveCompat } from "@/lib/compat/store";
import { formatSynastry } from "@/lib/compat/text";
import { streamCompletion } from "@/lib/llm";
import { logger } from "@/lib/log";
import { loadNatalChart } from "@/lib/natal/load";
import { buildChatContext, createTagStream } from "@/lib/prompts";
import { leakedPrompt, promptLeakFallback } from "@/lib/safety/filter";
import { COMPAT_COST, compatRequestSchema } from "@/lib/shared/compat";
import { characterIdSchema } from "@/lib/shared/profile";
import type { Locale } from "@/i18n";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const locales = new Set<Locale>(["pt-BR", "es", "en"]);

export const POST = withAuth(async ({ request, user }) => {
  const parsed = await parseBody(request, compatRequestSchema);
  if (!parsed.ok) return parsed.response;

  const [profile, natal, partner] = await Promise.all([
    loadProfile(user.id),
    loadNatalChart(user.id),
    getPartner(user.id, parsed.data.partnerId),
  ]);
  if (natal.status !== "ready") {
    return errorJson("incomplete", "Birth date and place are required.", 422);
  }
  if (!partner) return errorJson("not_found", "Unknown partner.", 404);

  const fromProfile = characterIdSchema.safeParse(profile?.defaultCharacter);
  const characterId = parsed.data.characterId ?? (fromProfile.success ? fromProfile.data : "luna");
  const locale = locales.has(profile?.locale as Locale)
    ? (profile?.locale as Locale)
    : "pt-BR";
  const built = chartForBirth({
    date: partner.birthDate,
    time: partner.birthTime,
    lat: partner.birthLat,
    lon: partner.birthLon,
    tz: partner.birthTz,
    fallbackTz: profile?.timezone || profile?.birthTz || "America/Sao_Paulo",
  });
  const userName = profile?.displayName?.trim() || "você";
  const formatted = formatSynastry({
    userName,
    partnerName: partner.name,
    user: natal.chart,
    partner: built.chart,
    partnerTimeWithoutPlace: built.timeIgnored,
  });
  // Имена есть только в первой строке: переименование не делает толкование новым.
  const pairData = formatted.text.slice(formatted.text.indexOf("\n"));
  const reading = {
    userId: user.id,
    partnerId: partner.id,
    dataHash: createHash("sha256").update(pairData).digest("hex").slice(0, 16),
    locale,
    characterId,
  };
  const charge: Charge = {
    cost: COMPAT_COST,
    ref: `compat:${user.id}:${partner.id}:${locale}:${characterId}:${reading.dataHash}`,
  };
  const cached = await readCompat(reading);
  const gender =
    profile?.gender === "female" || profile?.gender === "male"
      ? profile.gender
      : "unspecified";
  const contextMessages = buildChatContext({
    characterId,
    mode: "compatibility",
    locale,
    user: {
      name: userName,
      gender,
      sign: formatted.view.userSign,
    },
    memory: [],
    history: [],
    modeData: formatted.text,
    vars: {
      partner_name: partner.name,
      score: String(formatted.view.score),
    },
    now: new Date(),
  }).messages;

  return createSseResponse(request, {
    run: async (send, signal) => {
      send("result", formatted.view);
      if (cached) {
        send("token", { text: cached });
        send("done", { cached: true });
        return;
      }
      const decision = await billing.canSpend(user.id, "compat", charge);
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
            {
              role: "user",
              content: "Interpret this synastry. Mention the score and the key aspects.",
            },
          ],
          signal,
        })) {
          if (event.type === "token") {
            const piece = tags.push(event.text);
            if (piece.text) {
              visible += piece.text;
              send("token", { text: piece.text });
            }
            if (piece.emotion) send("emotion", { emotion: piece.emotion });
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
          await saveCompat({ ...reading, content: text });
          await billing.spend(user.id, "compat", costUsd, charge);
          await recordLlmCost("compat", user.id, { costUsd, model });
        }
        send("done", { cached: false });
      } catch (streamError) {
        if (signal.aborted) {
          if (chargeableLength(visible)) {
            await billing.spend(user.id, "compat", costUsd, charge);
          }
          return;
        }
        logger.error(
          { err: streamError instanceof Error ? streamError.name : "error" },
          "compatibility reading failed",
        );
        send("error", { code: "stream_error", message: "The reading was interrupted." });
      }
    },
  });
});
