"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { AvatarStage, useAvatar } from "@/components/avatar";
import { BirthFields, type BirthFieldValues } from "@/components/onboarding/birth-fields";
import { apiFetch, readSse } from "@/lib/api/browser";
import type { PlaceHit } from "@/lib/geo/geonames";
import type { PartnerView, SynastryView } from "@/lib/shared/compat";
import type { NatalPayload } from "@/lib/shared/natal";
import { sunSign } from "@/lib/shared/sun-sign";

const glyphs: Record<string, string> = {
  aries: "♈",
  taurus: "♉",
  gemini: "♊",
  cancer: "♋",
  leo: "♌",
  virgo: "♍",
  libra: "♎",
  scorpio: "♏",
  sagittarius: "♐",
  capricorn: "♑",
  aquarius: "♒",
  pisces: "♓",
};

const emptyDraft: BirthFieldValues = {
  birthDate: "",
  birthTime: "",
  birthTimeKnown: false,
  placeLabel: "",
};

export function CompatScreen() {
  const t = useTranslations("compat");
  const birth = useTranslations("onboarding");
  const signs = useTranslations("natal.signs");
  const bodies = useTranslations("natal.bodies");
  const aspectNames = useTranslations("natal.aspects");
  const setAvatarState = useAvatar((state) => state.setState);
  const characterId = useAvatar((state) => state.characterId);
  const queryClient = useQueryClient();
  const partnersQuery = useQuery({
    queryKey: ["partners"],
    queryFn: async (): Promise<PartnerView[]> => {
      const response = await apiFetch("/api/v1/partners");
      if (!response.ok) throw new Error("partners");
      const body = (await response.json()) as { partners: PartnerView[] };
      return body.partners;
    },
  });
  const natalQuery = useQuery({
    queryKey: ["natal"],
    queryFn: async (): Promise<NatalPayload> => {
      const response = await apiFetch("/api/v1/natal");
      if (!response.ok) throw new Error("natal");
      return (await response.json()) as NatalPayload;
    },
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [draft, setDraft] = useState<BirthFieldValues>(emptyDraft);
  const [place, setPlace] = useState<PlaceHit | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [view, setView] = useState<SynastryView | null>(null);
  const [reading, setReading] = useState("");
  const [readingBusy, setReadingBusy] = useState(false);
  const [shareNote, setShareNote] = useState(false);
  const generation = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: ["partners"] });
  };

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDraft(emptyDraft);
    setPlace(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (partner: PartnerView) => {
    setEditing(partner.id);
    setName(partner.name);
    setDraft({
      birthDate: partner.birthDate,
      birthTime: partner.birthTime ?? "",
      birthTimeKnown: Boolean(partner.birthTime),
      placeLabel: "",
    });
    setPlace(null);
    setFormError(null);
    setFormOpen(true);
  };

  const savePartner = () => {
    if (!name.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(draft.birthDate)) return;
    setSaving(true);
    setFormError(null);
    const body: Record<string, unknown> = {
      name: name.trim(),
      birthDate: draft.birthDate,
      birthTime: draft.birthTimeKnown && draft.birthTime ? draft.birthTime : null,
    };
    if (place) {
      body.birthLat = place.lat;
      body.birthLon = place.lon;
      body.birthTz = place.tz;
    }
    const path = editing ? `/api/v1/partners/${editing}` : "/api/v1/partners";
    void apiFetch(path, {
      method: editing ? "PATCH" : "POST",
      body: JSON.stringify(body),
    })
      .then(async (response) => {
        setSaving(false);
        if (response.status === 409) {
          setFormError(t("limit"));
          return;
        }
        if (!response.ok) {
          setFormError(t("readingError"));
          return;
        }
        setFormOpen(false);
        reload();
      })
      .catch(() => {
        setSaving(false);
        setFormError(t("readingError"));
      });
  };

  const removePartner = (id: string) => {
    void apiFetch(`/api/v1/partners/${id}`, { method: "DELETE" }).then((response) => {
      if (!response.ok) return;
      if (activeId === id) {
        setActiveId(null);
        setView(null);
        setReading("");
      }
      reload();
    });
  };

  const readPartner = (partnerId: string) => {
    if (natalQuery.data?.status === "incomplete") return;
    const next = generation.current + 1;
    generation.current = next;
    setActiveId(partnerId);
    setView(null);
    setReading("");
    setReadingBusy(true);
    setShareNote(false);
    setAvatarState("thinking");
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    void (async () => {
      try {
        const response = await apiFetch("/api/v1/compat", {
          method: "POST",
          body: JSON.stringify({ partnerId, characterId }),
          signal: controller.signal,
        });
        if (generation.current !== next) return;
        if (!response.ok) {
          setReading(response.status === 422 ? t("incomplete") : t("readingError"));
          return;
        }
        await readSse(
          response,
          (event) => {
            if (generation.current !== next) return;
            if (event.event === "result") {
              const data = event.data as SynastryView;
              if (typeof data.score === "number" && Array.isArray(data.aspects)) setView(data);
            }
            if (event.event === "token") {
              setAvatarState("speaking");
              setReading((current) => current + ((event.data as { text?: string }).text ?? ""));
            }
            if (event.event === "replace") {
              setReading((event.data as { text?: string }).text ?? "");
            }
            if (event.event === "error") setReading(t("readingError"));
          },
          controller.signal,
        );
      } catch {
        if (generation.current !== next || controller.signal.aborted) return;
        setReading(t("readingError"));
      } finally {
        if (generation.current === next) {
          setReadingBusy(false);
          setAvatarState("idle");
        }
      }
    })();
  };

  if (partnersQuery.isError || natalQuery.isError) {
    return (
      <button
        type="button"
        className="mt-6 min-h-11 text-gold"
        onClick={() => {
          void partnersQuery.refetch();
          void natalQuery.refetch();
        }}
      >
        {t("retry")}
      </button>
    );
  }
  if (!partnersQuery.data || !natalQuery.data) {
    return <p className="mt-6 text-candle">{t("loading")}</p>;
  }

  const partners = partnersQuery.data;
  const natalReady = natalQuery.data.status === "ready";
  const dateReady = /^\d{4}-\d{2}-\d{2}$/.test(draft.birthDate) && name.trim().length > 0;

  return (
    <div className="mt-6">
      {natalReady ? null : (
        <div className="rounded-control border border-gold/30 px-4 py-3">
          <p className="font-serif text-lg leading-snug text-candle">{t("incomplete")}</p>
          <Link href="/mapa" className="mt-3 inline-flex min-h-11 items-center text-gold">
            {t("openChart")}
          </Link>
        </div>
      )}

      {partners.length === 0 ? (
        <p className="mt-4 font-serif text-lg text-candle">{t("empty")}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {partners.map((partner) => (
            <li
              key={partner.id}
              className={`rounded-control border px-3 py-2 ${
                activeId === partner.id ? "border-gold bg-velvet/50" : "border-gold/30"
              }`}
            >
              <button
                type="button"
                className="min-h-11 w-full text-left"
                disabled={!natalReady}
                onClick={() => readPartner(partner.id)}
              >
                <span className="block text-candle">{partner.name}</span>
                <span className="text-sm text-candle/70">
                  {signs((sunSign(partner.birthDate) ?? "aries") as "aries")} · {partner.birthDate}
                </span>
              </button>
              <div className="flex gap-4">
                <button
                  type="button"
                  className="min-h-11 text-sm text-gold"
                  onClick={() => openEdit(partner)}
                >
                  {t("edit")}
                </button>
                <button
                  type="button"
                  className="min-h-11 text-sm text-candle/70"
                  onClick={() => removePartner(partner.id)}
                >
                  {t("delete")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {partners.length >= 5 && !formOpen ? (
        <p className="mt-4 text-sm text-candle/80">{t("limit")}</p>
      ) : null}

      {formOpen ? (
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            savePartner();
          }}
        >
          <label className="block text-sm text-gold/80">
            {t("name")}
            <input
              value={name}
              required
              maxLength={80}
              placeholder={t("namePlaceholder")}
              onChange={(event) => setName(event.target.value)}
              className="mt-2 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle"
            />
          </label>
          <BirthFields
            key={editing ?? "new"}
            dateLabel={birth("birthDate")}
            timeLabel={birth("birthTime")}
            unknownLabel={birth("birthUnknown")}
            placeLabel={birth("birthPlace")}
            placePlaceholder={birth("birthPlacePlaceholder")}
            draft={draft}
            onDraft={setDraft}
            onPlace={(next) => {
              setPlace(next);
              if (next) {
                setDraft((current) => ({
                  ...current,
                  placeLabel: `${next.name}, ${next.country}`,
                }));
              }
            }}
          />
          <p className="mt-3 text-sm text-candle/70">{t("placeNote")}</p>
          {formError ? <p className="mt-3 text-candle">{formError}</p> : null}
          <div className="mt-4 flex gap-4">
            <button type="submit" disabled={!dateReady || saving} className="min-h-11 text-gold">
              {t("save")}
            </button>
            <button
              type="button"
              className="min-h-11 text-candle/70"
              onClick={() => setFormOpen(false)}
            >
              {t("cancel")}
            </button>
          </div>
        </form>
      ) : partners.length < 5 ? (
        <button type="button" className="mt-4 min-h-11 text-gold" onClick={openCreate}>
          {t("add")}
        </button>
      ) : null}

      {reading && !view ? <p className="mt-4 font-serif text-lg text-candle">{reading}</p> : null}

      {activeId ? (
        <div
          key={view ? `${activeId}-${view.score}` : activeId}
          className="mt-8 flex items-end justify-center gap-6"
        >
          <SignMark
            motion="sign-from-left"
            glyph={view ? glyphs[view.userSign] : "☉"}
            caption={view ? `${t("you")} · ${signs(view.userSign as "aries")}` : t("you")}
          />
          <span className="pb-8 text-gold/70" aria-hidden="true">
            ✦
          </span>
          <SignMark
            motion="sign-from-right"
            glyph={view ? glyphs[view.partnerSign] : "☉"}
            caption={
              view
                ? `${view.partnerName} · ${signs(view.partnerSign as "aries")}`
                : ""
            }
          />
        </div>
      ) : null}

      {view ? (
        <div className="mt-4 text-center">
          <p className="font-display text-6xl text-gold">{view.score}</p>
          {view.aspects.length > 0 ? (
            <div className="mt-4 text-left">
              <h2 className="font-display text-lg text-gold">{t("aspectsTitle")}</h2>
              <ul className="mt-2 space-y-1 text-sm text-candle/90">
                {view.aspects.map((aspect) => (
                  <li key={`${aspect.userBody}-${aspect.type}-${aspect.partnerBody}`}>
                    {t("you")} {bodies(aspect.userBody as "sun")} {aspectNames(aspect.type)}{" "}
                    {view.partnerName} {bodies(aspect.partnerBody as "sun")} · {aspect.orb}°
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <article className="mt-4 flex gap-3 text-left">
            <AvatarStage className="h-20 w-20 shrink-0" />
            <p className="font-serif text-lg leading-relaxed text-candle">
              {reading || (readingBusy ? t("reading") : "")}
            </p>
          </article>
          <button
            type="button"
            className="mt-4 min-h-11 text-gold"
            onClick={() => setShareNote(true)}
          >
            {t("share")}
          </button>
          {shareNote ? <p className="mt-2 text-sm text-candle/70">{t("shareSoon")}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function SignMark({
  glyph,
  caption,
  motion,
}: {
  glyph: string;
  caption: string;
  motion: string;
}) {
  return (
    <div className={`${motion} w-28 text-center`}>
      <p className="font-display text-5xl text-gold" aria-hidden="true">
        {glyph}
      </p>
      <p className="mt-2 text-sm text-candle">{caption}</p>
    </div>
  );
}
