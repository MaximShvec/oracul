"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { AvatarStage, useAvatar } from "@/components/avatar";
import { ShareButton } from "@/components/share/share-button";
import { ChartWheel } from "@/components/natal/chart-wheel";
import { track } from "@/lib/analytics/client";
import { apiFetch, readSse } from "@/lib/api/browser";
import {
  natalSections,
  type NatalChartView,
  type NatalPayload,
  type NatalSection,
} from "@/lib/shared/natal";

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
  const [addingTime, setAddingTime] = useState(false);
  const readingGeneration = useRef(0);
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
          if (event.event === "error") setReading(t("readingError"));
          if (event.event === "done") {
            setReadingBusy(false);
            setAvatarState("idle");
          }
        },
        controller.signal,
      );
    });
  };

  if (chartQuery.isError) {
    return (
      <button type="button" className="mt-6 min-h-11 text-gold" onClick={reload}>
        {t("retry")}
      </button>
    );
  }
  const payload = chartQuery.data;
  if (!payload) return <p className="mt-6 text-candle">{t("loading")}</p>;
  if (payload.status === "incomplete") {
    return <BirthFix missing={payload.missing} onSaved={reload} />;
  }

  const chart = payload.chart;
  return (
    <div className="mt-6">
      <ChartWheel chart={chart} label={t("wheelLabel")} />
      <p className="mt-3 text-center text-sm text-candle/80">
        {t("dominant", {
          element: t(`elements.${chart.dominantElement}` as "elements.fire"),
        })}
      </p>
      {!chart.timeKnown ? (
        <div className="mt-4 rounded-control border border-gold/30 px-4 py-3">
          <p className="font-serif text-lg leading-snug text-candle">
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
              className="mt-3 min-h-11 text-gold"
              onClick={() => setAddingTime(true)}
            >
              {t("addTime")}
            </button>
          )}
        </div>
      ) : null}
      <ShareButton className="mt-4 text-center" type="natal" id="chart" />
      <PositionTable chart={chart} />
      <div className="mt-6 flex flex-col gap-2">
        {natalSections.map((section) => (
          <button
            key={section}
            type="button"
            className="min-h-12 rounded-control border border-gold/30 px-4 text-left text-candle"
            onClick={() => openSection(section)}
          >
            {sections(section)}
          </button>
        ))}
      </div>
      {open ? (
        <article className="mt-4 flex gap-3">
          <AvatarStage className="h-20 w-20 shrink-0" />
          <div>
            <h2 className="font-display text-lg text-gold">{sections(open)}</h2>
            <p className="mt-2 font-serif text-lg leading-relaxed text-candle">
              {reading || (readingBusy ? t("reading") : "")}
            </p>
          </div>
        </article>
      ) : null}
      <AspectList chart={chart} />
    </div>
  );
}

function PositionTable({ chart }: { chart: NatalChartView }) {
  const t = useTranslations("natal");
  const signs = useTranslations("natal.signs");
  const bodies = useTranslations("natal.bodies");
  return (
    <table className="mt-6 w-full text-left text-sm text-candle">
      <thead className="text-gold/70">
        <tr>
          <th className="py-2 font-normal">{t("columns.body")}</th>
          <th className="py-2 font-normal">{t("columns.sign")}</th>
          <th className="py-2 font-normal">{t("columns.degree")}</th>
          <th className="py-2 font-normal">{t("columns.house")}</th>
        </tr>
      </thead>
      <tbody>
        {chart.bodies.map((body) => (
          <tr key={body.id} className="border-t border-gold/15">
            <td className="py-2">
              {bodies(body.id as "sun")}
              {body.retrograde ? " ʳ" : ""}
            </td>
            <td className="py-2">{signs(body.sign as "aries")}</td>
            <td className="py-2">{body.degree.toFixed(1)}°</td>
            <td className="py-2">{body.house ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AspectList({ chart }: { chart: NatalChartView }) {
  const bodies = useTranslations("natal.bodies");
  const aspectNames = useTranslations("natal.aspects");
  const tight = [...chart.aspects]
    .sort((left, right) => left.orb - right.orb)
    .slice(0, 6);
  if (tight.length === 0) return null;
  return (
    <ul className="mt-4 space-y-1 text-sm text-candle/80">
      {tight.map((aspect) => (
        <li key={`${aspect.a}-${aspect.type}-${aspect.b}`}>
          {bodies(aspect.a as "sun")} {aspectNames(aspect.type)}{" "}
          {bodies(aspect.b as "sun")} · {aspect.orb}°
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
        className="min-h-11 flex-1 rounded-control border border-gold/30 bg-transparent px-3 text-candle"
      />
      <button type="submit" disabled={saving} className="min-h-11 px-3 text-gold">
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
      className="mt-6"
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
      <p className="font-serif text-lg leading-snug text-candle">{t("incomplete")}</p>
      {needsDate ? (
        <input
          type="date"
          required
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="mt-4 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle"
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
            className="mt-3 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle"
          />
          <ul className="mt-2">
            {hits.map((hit) => (
              <li key={`${hit.lat},${hit.lon}`}>
                <button
                  type="button"
                  className="min-h-11 w-full text-left text-candle"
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
        className="mt-4 min-h-11 text-gold"
      >
        {t("save")}
      </button>
    </form>
  );
}
