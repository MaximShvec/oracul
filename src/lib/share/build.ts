import "server-only";
import type { ProfileDto } from "@/lib/api/profile";
import { chartForBirth } from "@/lib/compat/birth";
import { getPartner } from "@/lib/compat/partners";
import { formatSynastry } from "@/lib/compat/text";
import { readPersonal, readSignText } from "@/lib/daily/store";
import type { Locale } from "@/i18n";
import { loadNatalChart, readInterpretation } from "@/lib/natal/load";
import { characterIdSchema, type CharacterId } from "@/lib/shared/profile";
import { localDate } from "@/lib/shared/daily";
import { readingForShare } from "@/lib/tarot/readings";
import { backgroundFor, cardFace } from "./assets";
import { messageText } from "./messages";
import { shareQuote } from "./quote";
import type { ShareCardProps, ShareType } from "./types";

const locales = new Set<Locale>(["pt-BR", "es", "en"]);

export function localeOfProfile(profile: ProfileDto | null): Locale {
  return locales.has(profile?.locale as Locale) ? (profile?.locale as Locale) : "pt-BR";
}

export function characterOfProfile(profile: ProfileDto | null): CharacterId {
  const parsed = characterIdSchema.safeParse(profile?.defaultCharacter);
  return parsed.success ? parsed.data : "luna";
}

function footerUrl(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function signName(locale: Locale, sign: string): string {
  return messageText(locale, `natal.signs.${sign}`);
}

export type BuildInput = {
  type: ShareType;
  id: string;
  userId: string;
  profile: ProfileDto | null;
  /** Цитата, которую клиент уже показал пользователю (совместимость не хранится). */
  quote: string | null;
};

/** `null` — такой записи у пользователя нет. */
export async function buildShareCard(input: BuildInput): Promise<ShareCardProps | null> {
  const { profile } = input;
  const locale = localeOfProfile(profile);
  const characterId = characterOfProfile(profile);
  const background = await backgroundFor(characterId);
  const footer = footerUrl();
  const t = (path: string) => messageText(locale, path);

  if (input.type === "tarot") {
    const reading = await readingForShare(input.userId, input.id);
    if (!reading) return null;
    const faces = await Promise.all(
      reading.cards.map((card) => cardFace(card.cardId, card.reversed)),
    );
    return {
      background,
      footer,
      title: t(`tarot.spreads.${reading.spreadId}`),
      subtitle: null,
      quote: shareQuote(reading.text),
      body: {
        kind: "cards",
        cards: reading.cards.map((card, index) => ({
          src: faces[index] ?? null,
          label: card.reversed ? `${card.name} · ${t("tarot.reversed")}` : card.name,
        })),
      },
    };
  }

  if (input.type === "natal") {
    const natal = await loadNatalChart(input.userId);
    if (natal.status !== "ready") return null;
    const find = (id: string) => natal.chart.bodies.find((body) => body.id === id);
    const rows: { label: string; value: string }[] = [];
    const sun = find("sun");
    const moon = find("moon");
    const asc = natal.chart.timeKnown ? find("ascendant") : undefined;
    if (sun)
      rows.push({ label: t("natal.bodies.sun"), value: signName(locale, sun.sign) });
    if (moon)
      rows.push({ label: t("natal.bodies.moon"), value: signName(locale, moon.sign) });
    if (asc)
      rows.push({
        label: t("natal.bodies.ascendant"),
        value: signName(locale, asc.sign),
      });
    const text =
      (await readInterpretation({
        userId: input.userId,
        section: "summary",
        locale,
        characterId,
      })) ??
      (await readInterpretation({
        userId: input.userId,
        section: "sun",
        locale,
        characterId,
      }));
    return {
      background,
      footer,
      title: t("share.natalTitle"),
      subtitle: t("natal.dominant").replace(
        "{element}",
        t(`natal.elements.${natal.chart.dominantElement}`),
      ),
      quote: shareQuote(text),
      body: { kind: "rows", rows },
    };
  }

  if (input.type === "compat") {
    const [natal, partner] = await Promise.all([
      loadNatalChart(input.userId),
      getPartner(input.userId, input.id),
    ]);
    if (natal.status !== "ready" || !partner) return null;
    const built = chartForBirth({
      date: partner.birthDate,
      time: partner.birthTime,
      lat: partner.birthLat,
      lon: partner.birthLon,
      tz: partner.birthTz,
      fallbackTz: profile?.timezone || profile?.birthTz || "America/Sao_Paulo",
    });
    const userName = profile?.displayName?.trim() || t("compat.you");
    const { view } = formatSynastry({
      userName,
      partnerName: partner.name,
      user: natal.chart,
      partner: built.chart,
      partnerTimeWithoutPlace: built.timeIgnored,
    });
    return {
      background,
      footer,
      title: t("share.compatTitle"),
      subtitle: null,
      quote: shareQuote(input.quote),
      body: {
        kind: "score",
        score: view.score,
        names: `${userName} & ${partner.name}`,
        detail: `${signName(locale, view.userSign)} · ${signName(locale, view.partnerSign)}`,
      },
    };
  }

  const sign = profile?.sunSign ?? null;
  if (!sign) return null;
  const date = localDate(new Date(), profile?.timezone ?? profile?.birthTz);
  const personal = await readPersonal({
    userId: input.userId,
    date,
    locale,
    characterId,
  });
  const general = personal ? null : await readSignText(date, sign, locale);
  const quote = shareQuote(personal ?? general);
  if (!quote) return null;
  return {
    background,
    footer,
    title: t("share.dailyTitle"),
    subtitle: null,
    quote,
    body: { kind: "sign", sign: signName(locale, sign) },
  };
}
