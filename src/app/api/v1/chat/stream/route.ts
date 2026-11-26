import { after } from "next/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { createSseResponse } from "@/lib/api/sse";
import { withAuth } from "@/lib/api/with-auth";
import { billing } from "@/lib/billing";
import { afterAssistantMessage } from "@/lib/chat/after";
import { chatStreamSchema } from "@/lib/chat/schema";
import { contextFor, ensureConversation, insertMessage } from "@/lib/chat/store";
import { streamCompletion } from "@/lib/llm";
import { logger } from "@/lib/log";
import { createTagStream, type ChatMode } from "@/lib/prompts";
import { assessCrisis, recordSafety, sexualLimitNotice } from "@/lib/safety";
import { leakedPrompt, promptLeakFallback } from "@/lib/safety/filter";
import { loadNatalChart } from "@/lib/natal/load";
import { formatNatalData } from "@/lib/natal/text";
import { loadProfile } from "@/lib/api/profile";
import { localDate } from "@/lib/shared/daily";
import { formatNumerology, numerologyProfile } from "@/lib/shared/numerology";
import { readingIdSchema } from "@/lib/shared/tarot";
import { attachReadingMessage, readingPrompt } from "@/lib/tarot/readings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withAuth(async ({ request, user }) => {
  const parsed = await parseBody(request, chatStreamSchema);
  if (!parsed.ok) return parsed.response;

  const { characterId, mode, message, payload } = parsed.data;

  let readingId: string | null = null;
  let modeData: string | null = null;
  let vars: Record<string, string | undefined> | undefined;
  if (mode === "tarot") {
    const parsedId = readingIdSchema.safeParse(payload?.readingId);
    if (!parsedId.success) {
      return errorJson("invalid_body", "A tarot reading needs a readingId.", 400);
    }
    const prompt = await readingPrompt(user.id, parsedId.data);
    if (!prompt) return errorJson("not_found", "Reading not found.", 404);
    readingId = parsedId.data;
    modeData = prompt.modeData;
    vars = { spread_name: prompt.spreadName, question: prompt.question };
  }

  if (mode === "natal") {
    const natal = await loadNatalChart(user.id);
    vars = { section: "summary" };
    if (natal.status !== "ready") {
      modeData = `BIRTH DATA missing: ${natal.missing.join(", ")}. Ask gently for the missing birth date or city and point to the chart page. Do not invent positions. Max 70 words.`;
    } else {
      modeData = `${formatNatalData(natal.chart, "summary")}\n\nCHAT SHAPE: 40–80 words. Name only the Sun, the Moon and the Ascendant. If the birth time is unknown, skip the Ascendant and say the hour would reveal it. Invite the user to open the full chart. Do not write the long section reading.`;
    }
  }

  if (mode === "numerology") {
    const profile = await loadProfile(user.id);
    const year = Number(
      localDate(new Date(), profile?.timezone ?? profile?.birthTz).slice(0, 4),
    );
    modeData = formatNumerology(
      numerologyProfile({
        birthDate: profile?.birthDate,
        name: profile?.displayName,
        year,
      }),
    );
  }

  if (mode === "compatibility") {
    vars = { partner_name: "the other person", score: "not computed" };
    modeData =
      "No synastry was computed in this chat. Do not invent a percentage or aspects. Invite the user to open the compatibility screen. Max 40 words.";
  }

  const decision = await billing.canSpend(user.id, "message");
  if (!decision.ok) return errorJson(decision.code, decision.message, 429);

  const conversation = await ensureConversation(user.id, characterId);
  await insertMessage({
    conversationId: conversation.id,
    userId: user.id,
    role: "user",
    content: message,
    mode,
    payload: payload ?? null,
  });

  const context = await contextFor({
    userId: user.id,
    characterId,
    mode: mode as ChatMode,
    conversationId: conversation.id,
    summary: conversation.summary,
    modeData,
    vars,
  });

  return createSseResponse(request, {
    run: async (send, signal) => {
      const crisis = await assessCrisis({
        message,
        characterName: characterId === "dante" ? "Dante" : "Luna",
        locale: context.locale,
        context: context.recent,
      });
      if (crisis) {
        const saved = await insertMessage({
          conversationId: conversation.id,
          userId: user.id,
          role: "assistant",
          content: crisis.reply,
          mode,
          emotion: "concern",
          payload: { safety: crisis.category },
        });
        await recordSafety({
          userId: user.id,
          messageId: saved.id,
          category: crisis.category,
          severity: crisis.severity,
        });
        send("token", { text: crisis.reply });
        send("emotion", { emotion: "concern" });
        send("done", { messageId: saved.id, emotion: "concern" });
        return;
      }

      const tags = createTagStream();
      let visible = "";
      let emotion: string | null = null;
      const flags: string[] = [];
      let model: string | null = null;
      let tokensIn: number | null = null;
      let tokensOut: number | null = null;
      let costUsd = 0;
      let finished = false;

      const save = async (interrupted: boolean) => {
        if (!visible.trim()) return null;
        return insertMessage({
          conversationId: conversation.id,
          userId: user.id,
          role: "assistant",
          content: visible.trim(),
          mode,
          emotion,
          model,
          tokensIn,
          tokensOut,
          costUsd: costUsd.toFixed(6),
          payload: interrupted ? { interrupted: true } : (payload ?? null),
        });
      };

      try {
        for await (const event of streamCompletion({
          profile: mode === "general" || mode === "welcome" ? "chat" : "interpret",
          messages: context.messages,
          signal,
        })) {
          if (event.type === "token") {
            const parsed = tags.push(event.text);
            if (parsed.emotion) emotion = parsed.emotion;
            flags.push(...parsed.flags);
            if (parsed.text) {
              visible += parsed.text;
              send("token", { text: parsed.text });
            }
            if (parsed.emotion) send("emotion", { emotion: parsed.emotion });
            continue;
          }
          const tail = tags.flush();
          if (tail.emotion) emotion = tail.emotion;
          flags.push(...tail.flags);
          if (tail.text) {
            visible += tail.text;
            send("token", { text: tail.text });
          }
          if (tail.emotion) send("emotion", { emotion: tail.emotion });
          model = event.model;
          tokensIn = event.usage.tokensIn;
          tokensOut = event.usage.tokensOut;
          costUsd = event.costUsd;
        }

        // Токены уже ушли клиенту, поэтому просим его заменить реплику целиком.
        if (leakedPrompt(visible)) {
          visible = promptLeakFallback;
          send("replace", { text: visible });
        }
        const saved = await save(false);
        finished = true;
        if (flags.includes("sexual")) {
          const today = await recordSafety({
            userId: user.id,
            messageId: saved?.id ?? null,
            category: "sexual",
            severity: "low",
          });
          if (today >= 3) send("notice", { text: sexualLimitNotice });
        }
        await billing.spend(user.id, "message", costUsd);
        if (saved && readingId) {
          await attachReadingMessage(user.id, readingId, saved.id);
        }
        send("meta", { costUsd });
        send("done", { messageId: saved?.id ?? null, emotion });
        if (saved) {
          after(() => {
            void afterAssistantMessage({
              userId: user.id,
              conversationId: conversation.id,
              characterId,
              mode,
              userMessage: message,
              assistantMessage: visible.trim(),
            });
          });
        }
      } catch (error) {
        if (visible.trim()) {
          const partial = await save(!finished);
          if (partial && readingId) {
            await attachReadingMessage(user.id, readingId, partial.id);
          }
        }
        if (signal.aborted) return;
        logger.error(
          { err: error instanceof Error ? error.name : "error" },
          "chat stream failed",
        );
        send("error", { code: "stream_error", message: "The reply was interrupted." });
      }
    },
  });
});
