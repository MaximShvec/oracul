"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { AccountScene } from "@/components/account/account-scene";
import { useAccountOffer } from "@/components/account/use-account";
import { useAvatar } from "@/components/avatar";
import { ChartWheel } from "@/components/natal/chart-wheel";
import { ShareButton } from "@/components/share/share-button";
import { Loader } from "@/components/ui/loader";
import { Portrait } from "@/components/ui/portrait";
import { SectionTitle } from "@/components/ui/section-title";
import { useRefreshWallet } from "@/components/velas/use-wallet";
import { VelaCost } from "@/components/velas/vela-cost";
import { VelasNotice } from "@/components/velas/velas-notice";
import { track } from "@/lib/analytics/client";
import { apiFetch, readSse } from "@/lib/api/browser";
import { plainReply } from "@/lib/shared/text";
import {
  natalSectionCost,
  natalSections,
  type NatalChartView,
  type NatalPayload,
  type NatalSection,
} from "@/lib/shared/natal";
import { INSUFFICIENT_FUNDS, readingKey } from "@/lib/shared/velas";

const sectionGlyph: Record<NatalSection, string> = {
  sun: "☉",
  moon: "☽",
  ascendant: "AC",
  mercury: "☿",
  venus: "♀",
  mars: "♂",
  jupiter_saturn: "♃♄",
  outer_planets: "♅♆♇",
  houses: "⌂",
  aspects: "△",
  summary: "✦",
};

type PlaceHit = {
  name: string;
  admin: string;
  country: string;
  lat: number;
  lon: number;
  tz: string;
};

export function NatalScreen() {
  const t = useTranslations("natal");
  const sections = useTranslations("natal.sections");
  const setAvatarState = useAvatar((state) => state.setState);
  const characterId = useAvatar((state) => state.characterId);
  const queryClient = useQueryClient();
  const chartQuery = useQuery({
    queryKey: ["natal"],
    queryFn: async (): Promise<NatalPayload> => {
      const response = await apiFetch("/api/v1/natal");
      if (!response.ok) throw new Error("natal");
      return (await response.json()) as NatalPayload;
    },
  });
  const chartStatus = chartQuery.data?.status;
  useEffect(() => {
    if (chartStatus === "ready") track("natal_viewed");
  }, [chartStatus]);
  const [open, setOpen] = useState<NatalSection | null>(null);
  const [reading, setReading] = useState("");
  const [readingBusy, setReadingBusy] = useState(false);
  const [outOfVelas, setOutOfVelas] = useState(false);
  const refreshWallet = useRefreshWallet();
  const offerAccount = useAccountOffer();
  const [addingTime, setAddingTime] = useState(false);
  const readingGeneration = useRef(0);
  const readingRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open) readingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);
  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: ["natal"] });
  };

  const openSection = (section: NatalSection) => {
    const payload = chartQuery.data;
    if (!payload || payload.status !== "ready") return;
    const generation = readingGeneration.current + 1;
    readingGeneration.current = generation;
    setOpen(section);
    setReading("");
    setReadingBusy(true);
    setOutOfVelas(false);
    setAvatarState("thinking");
    const controller = new AbortController();
    void apiFetch(`/api/v1/natal/interpret/${section}`, {
      method: "POST",
      body: JSON.stringify({ characterId }),
      signal: controller.signal,
    }).then(async (response) => {
      if (readingGeneration.current !== generation) return;
      if (!response.ok) {
        setReadingBusy(false);
        setAvatarState("idle");
        setReading(t("readingError"));
        return;
      }
      await readSse(
        response,
        (event) => {
          if (readingGeneration.current !== generation) return;
          if (event.event === "token") {
            setAvatarState("speaking");
            setReading(
              (current) => current + ((event.data as { text?: string }).text ?? ""),
            );
          }
          if (event.event === "replace") {
            setReading((event.data as { text?: string }).text ?? "");
          }
          if (event.event === "emotion") {
            const emotion = (event.data as { emotion?: string }).emotion;
            if (emotion === "smile" || emotion === "surprise" || emotion === "concern") {
              setAvatarState(emotion);
            }
          }
          if (event.event === "error") {
            setReadingBusy(false);
            setAvatarState("idle");
            const code = (event.data as { code?: string }).code;
            if (code === INSUFFICIENT_FUNDS) setOutOfVelas(true);
            else setReading(t("readingError"));
          }
          if (event.event === "done") {
            setReadingBusy(false);
            setAvatarState("idle");
          }
        },
        controller.signal,
      );
      refreshWallet();
    });
  };

  if (chartQuery.isError) {
    return (
      <button type="button" className="btn btn-ghost mt-8" onClick={reload}>
        {t("retry")}
      </button>
    );
  }
  const payload = chartQuery.data;
  if (!payload) return <Loader text={t("loading")} className="mt-16" />;
  if (payload.status === "incomplete") {
    return <BirthFix missing={payload.missing} onSaved={reload} />;
  }

  const chart = payload.chart;
  return (
    <div className="mt-6">
      <div className="step-in relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(74,36,110,0.55),transparent_70%)] blur-2xl"
        />
        <div className="relative">
          <ChartWheel chart={chart} label={t("wheelLabel")} />
        </div>
      </div>
      <p className="mt-3 text-center font-display text-[0.65rem] tracking-[0.3em] text-gold/75 uppercase">
        {t("dominant", {
          element: t(`elements.${chart.dominantElement}` as "elements.fire"),
        })}
      </p>
      <ShareButton className="mt-2 flex justify-center" type="natal" id="chart" />
      {!chart.timeKnown ? (
        <div className="surface mt-5 rounded-3xl px-5 py-4">
          <p className="font-serif text-lg leading-snug text-parchment/80 italic">
            {t("timeUnknown")}
          </p>
          {addingTime ? (
            <TimeField
              onSaved={() => {
                setAddingTime(false);
                reload();
              }}
            />
          ) : (
            <button
              type="button"
              className="btn btn-ghost mt-3 min-h-11 text-[0.68rem]"
              onClick={() => setAddingTime(true)}
            >
              {t("addTime")}
            </button>
          )}
        </div>
      ) : null}

      <div className="mt-8 grid grid-cols-2 gap-2">
        {natalSections.map((section, index) => (
          <button
            key={section}
            type="button"
            aria-pressed={open === section}
            className={`option rise-in min-h-12 gap-2 py-2 text-[0.95rem] ${
              index === natalSections.length - 1 && natalSections.length % 2 === 1
                ? "col-span-2 justify-center"
                : ""
            }`}
            style={{ "--i": Math.min(index, 8) } as CSSProperties}
            onClick={() => openSection(section)}
          >
            <span
              aria-hidden
              className="min-w-6 font-[Noto_Sans_Symbols_2,Noto_Sans_Symbols,Segoe_UI_Symbol,serif] text-[0.95rem] text-[#f1d99a]"
            >
              {sectionGlyph[section] + "︎"}
            </span>
            {sections(section)}
            <VelaCost
              cost={natalSectionCost(section)}
              reading={readingKey(section, characterId)}
              className="ml-auto"
            />
          </button>
        ))}
      </div>
      {open ? (
        <article
          key={open}
          ref={readingRef}
          className="step-in surface mt-4 scroll-mt-6 rounded-3xl px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <Portrait
              characterId={characterId}
              className={`h-11 w-11 ${readingBusy && !reading ? "shimmer" : ""}`}
            />
            <h2 className="text-gilded font-display text-lg">{sections(open)}</h2>
          </div>
          {outOfVelas ? (
            <div className="mt-3">
              <VelasNotice characterId={characterId} refused />
            </div>
          ) : null}
          <p className="mt-3 font-serif text-[1.2rem] leading-snug whitespace-pre-line text-parchment empty:hidden">
            {plainReply(reading) ||
              (readingBusy ? (
                <span className="text-parchment/60 italic">{t("reading")}</span>
              ) : (
                ""
              ))}
          </p>
        </article>
      ) : null}
      {offerAccount ? (
        <AccountScene
          characterId={characterId}
          reason="chart"
          next="/mapa"
          className="surface mt-6 rounded-3xl px-5 pt-5 pb-2"
        />
      ) : null}
      <PositionTable chart={chart} />
      <AspectList chart={chart} />
    </div>
  );
}

function PositionTable({ chart }: { chart: NatalChartView }) {
  const format = useFormatter();
  const t = useTranslations("natal");
  const signs = useTranslations("natal.signs");
  const bodies = useTranslations("natal.bodies");
  return (
    <section className="mt-10">
      <SectionTitle>{t("wheelLabel")}</SectionTitle>
      <table className="mt-3 w-full text-left text-[0.92rem] text-parchment/90">
        <thead className="font-display text-[0.6rem] tracking-[0.25em] text-gold/65 uppercase">
          <tr>
            <th className="py-2 font-normal">{t("columns.body")}</th>
            <th className="py-2 font-normal">{t("columns.sign")}</th>
            <th className="py-2 text-right font-normal">{t("columns.degree")}</th>
            <th className="py-2 text-right font-normal">{t("columns.house")}</th>
          </tr>
        </thead>
        <tbody>
          {chart.bodies.map((body) => (
            <tr key={body.id} className="border-t border-gold/10">
              <td className="py-2.5 text-parchment">
                {bodies(body.id as "sun")}
                {body.retrograde ? <span className="text-candle"> ʳ</span> : null}
              </td>
              <td className="py-2.5 font-serif text-[1.05rem] italic">
                {signs(body.sign as "aries")}
              </td>
              <td className="py-2.5 text-right text-mist tabular-nums">
                {format.number(body.degree, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
                °
              </td>
              <td className="py-2.5 text-right text-mist tabular-nums">
                {body.house ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function AspectList({ chart }: { chart: NatalChartView }) {
  const format = useFormatter();
  const bodies = useTranslations("natal.bodies");
  const aspectNames = useTranslations("natal.aspects");
  const tight = [...chart.aspects]
    .sort((left, right) => left.orb - right.orb)
    .slice(0, 6);
  if (tight.length === 0) return null;
  return (
    <ul className="mt-5 flex flex-wrap gap-2">
      {tight.map((aspect) => (
        <li
          key={`${aspect.a}-${aspect.type}-${aspect.b}`}
          className="rounded-full border border-gold/15 bg-velvet/25 px-3 py-1.5 text-[0.82rem] text-parchment/80"
        >
          {bodies(aspect.a as "sun")}{" "}
          <span className="font-serif text-[0.95rem] text-[#f1d99a] italic">
            {aspectNames(aspect.type)}
          </span>{" "}
          {bodies(aspect.b as "sun")}{" "}
          <span className="text-mist">
            · {format.number(aspect.orb, { maximumFractionDigits: 1 })}°
          </span>
        </li>
      ))}
    </ul>
  );
}

function TimeField({ onSaved }: { onSaved: () => void }) {
  const t = useTranslations("natal");
  const [time, setTime] = useState("");
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!time) return;
        setSaving(true);
        void apiFetch("/api/v1/me", {
          method: "PATCH",
          body: JSON.stringify({ birthTime: time, birthTimeKnown: true }),
        }).then((response) => {
          setSaving(false);
          if (response.ok) onSaved();
        });
      }}
    >
      <input
        type="time"
        required
        value={time}
        onChange={(event) => setTime(event.target.value)}
        className="field min-h-11 flex-1"
      />
      <button type="submit" disabled={saving} className="btn btn-primary min-h-11 px-5">
        {t("save")}
      </button>
    </form>
  );
}

function BirthFix({
  missing,
  onSaved,
}: {
  missing: ("date" | "place")[];
  onSaved: () => void;
}) {
  const t = useTranslations("natal");
  const [date, setDate] = useState("");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [place, setPlace] = useState<PlaceHit | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2 || place) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void apiFetch(`/api/v1/geo/search?q=${encodeURIComponent(text)}`, {
        signal: controller.signal,
      })
        .then(async (response) =>
          response.ok ? ((await response.json()) as PlaceHit[]) : [],
        )
        .then((next) => setHits(next))
        .catch(() => undefined);
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, place]);

  const needsDate = missing.includes("date");
  const needsPlace = missing.includes("place");
  const ready =
    (!needsDate || /^\d{4}-\d{2}-\d{2}$/.test(date)) && (!needsPlace || place !== null);

  return (
    <form
      className="step-in mt-8"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        setSaving(true);
        const body: Record<string, unknown> = {};
        if (needsDate) body.birthDate = date;
        if (place) {
          body.birthPlace = `${place.name}, ${place.country}`;
          body.birthLat = place.lat;
          body.birthLon = place.lon;
          body.birthTz = place.tz;
        }
        void apiFetch("/api/v1/me", { method: "PATCH", body: JSON.stringify(body) }).then(
          (response) => {
            setSaving(false);
            if (response.ok) onSaved();
          },
        );
      }}
    >
      <p className="font-serif text-xl leading-snug text-parchment/85 italic">
        {t("incomplete")}
      </p>
      {needsDate ? (
        <input
          type="date"
          required
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="field mt-5 text-lg"
        />
      ) : null}
      {needsPlace ? (
        <>
          <input
            value={query}
            placeholder={t("placePlaceholder")}
            onChange={(event) => {
              setQuery(event.target.value);
              setPlace(null);
            }}
            className="field mt-3 text-lg"
          />
          <ul
            className={hits.length > 0 ? "surface mt-2 overflow-hidden rounded-2xl" : ""}
          >
            {hits.map((hit) => (
              <li
                key={`${hit.lat},${hit.lon}`}
                className="border-b border-gold/10 last:border-0"
              >
                <button
                  type="button"
                  className="min-h-12 w-full px-4 text-left text-parchment"
                  onClick={() => {
                    setPlace(hit);
                    setQuery(`${hit.name}, ${hit.country}`);
                    setHits([]);
                  }}
                >
                  {hit.name}
                  {hit.admin ? `, ${hit.admin}` : ""} · {hit.country}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <button
        type="submit"
        disabled={!ready || saving}
        className="btn btn-primary mt-5 w-full"
      >
        {t("save")}
      </button>
    </form>
  );
}
