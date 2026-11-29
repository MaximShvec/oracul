import "server-only";
import type { ProfileDto } from "@/lib/api/profile";
import { billing } from "@/lib/billing";
import { loadNatalChart } from "@/lib/natal/load";
import { logger } from "@/lib/log";
import { characterIdSchema } from "@/lib/shared/profile";
import { localDate, type DailyView } from "@/lib/shared/daily";
import type { Locale } from "@/i18n";
import { generatePersonalMessage, generateSignText } from "./generate";
import { readPersonal, readSignText, savePersonal, saveSignText } from "./store";

const locales = new Set<Locale>(["pt-BR", "es", "en"]);

// Один запрос на ключ: два одновременных открытия чата не оплачивают генерацию дважды.
const inFlight = new Map<string, Promise<string | null>>();

function once(key: string, work: () => Promise<string | null>): Promise<string | null> {
  const running = inFlight.get(key);
  if (running) return running;
  const started = work().finally(() => inFlight.delete(key));
  inFlight.set(key, started);
  return started;
}

async function signText(
  date: string,
  sign: string,
  locale: Locale,
  userId: string,
): Promise<string | null> {
  const cached = await readSignText(date, sign, locale);
  if (cached) return cached;
  return once(`sign:${date}:${sign}:${locale}`, async () => {
    // Cron не успел или язык не pt-BR: делаем один раз и кладём в общий кэш.
    const decision = await billing.canSpend(userId, "message");
    if (!decision.ok) return null;
    try {
      const content = await generateSignText({
        date,
        sign: sign as Parameters<typeof generateSignText>[0]["sign"],
        locale,
        userId,
      });
      await saveSignText({ date, sign, locale, content });
      return (await readSignText(date, sign, locale)) ?? content;
    } catch (error) {
      logger.error(
        { err: error instanceof Error ? error.name : "error" },
        "daily sign text failed",
      );
      return null;
    }
  });
}

export async function buildDailyView(input: {
  userId: string;
  profile: ProfileDto | null;
  now?: Date;
}): Promise<DailyView> {
  const { userId, profile } = input;
  const date = localDate(input.now ?? new Date(), profile?.timezone ?? profile?.birthTz);
  const locale = locales.has(profile?.locale as Locale)
    ? (profile?.locale as Locale)
    : "pt-BR";
  const sign = profile?.sunSign ?? null;
  if (!profile || !sign) {
    return {
      date,
      sign: null,
      signText: null,
      personal: null,
      personalStatus: "needs_birth",
    };
  }

  const fromProfile = characterIdSchema.safeParse(profile.defaultCharacter);
  const characterId = fromProfile.success ? fromProfile.data : "luna";

  const text = await signText(date, sign, locale, userId);
  const natal = await loadNatalChart(userId);
  if (natal.status !== "ready") {
    return { date, sign, signText: text, personal: null, personalStatus: "needs_birth" };
  }

  const cacheInput = { userId, date, locale, characterId };
  const cached = await readPersonal(cacheInput);
  if (cached) {
    return { date, sign, signText: text, personal: cached, personalStatus: "ready" };
  }

  const personal = await once(
    `personal:${userId}:${date}:${locale}:${characterId}`,
    async () => {
      const decision = await billing.canSpend(userId, "message");
      if (!decision.ok) return null;
      try {
        const content = await generatePersonalMessage({
          date,
          chart: natal.chart,
          userId,
          characterId,
          locale,
          user: {
            name: profile.displayName?.trim() || "você",
            gender:
              profile.gender === "female" || profile.gender === "male"
                ? profile.gender
                : "unspecified",
            sign,
          },
        });
        await savePersonal({ ...cacheInput, content });
        return (await readPersonal(cacheInput)) ?? content;
      } catch (error) {
        logger.error(
          { err: error instanceof Error ? error.name : "error" },
          "daily personal message failed",
        );
        return null;
      }
    },
  );
  return {
    date,
    sign,
    signText: text,
    personal,
    personalStatus: personal ? "ready" : "unavailable",
  };
}
