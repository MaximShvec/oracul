"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useAvatar } from "@/components/avatar";
import { VeilLink } from "@/components/fx/veil";
import { BirthFields, type BirthFieldValues } from "@/components/onboarding/birth-fields";
import { ShareButton } from "@/components/share/share-button";
import { Icon } from "@/components/ui/icons";
import { Loader } from "@/components/ui/loader";
import { Portrait } from "@/components/ui/portrait";
import { SectionTitle } from "@/components/ui/section-title";
import { useRefreshWallet } from "@/components/velas/use-wallet";
import { VelaCost } from "@/components/velas/vela-cost";
import { VelasNotice } from "@/components/velas/velas-notice";
import { apiFetch, readSse } from "@/lib/api/browser";
import type { PlaceHit } from "@/lib/geo/geonames";
import { COMPAT_COST, type PartnerView, type SynastryView } from "@/lib/shared/compat";
import type { NatalPayload } from "@/lib/shared/natal";
import { isPlausibleBirthDate } from "@/lib/shared/profile";
import { sunSign } from "@/lib/shared/sun-sign";
import { plainReply } from "@/lib/shared/text";
import { INSUFFICIENT_FUNDS, readingKey } from "@/lib/shared/velas";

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

  const format = useFormatter();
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
  const [outOfVelas, setOutOfVelas] = useState(false);
  const refreshWallet = useRefreshWallet();
  const generation = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (activeId)
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeId]);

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
    setOutOfVelas(false);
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
              if (typeof data.score === "number" && Array.isArray(data.aspects))
                setView(data);
            }
            if (event.event === "token") {
              setAvatarState("speaking");
              setReading(
                (current) => current + ((event.data as { text?: string }).text ?? ""),
              );
            }
            if (event.event === "replace") {
              setReading((event.data as { text?: string }).text ?? "");
            }
            if (event.event === "error") {
              const code = (event.data as { code?: string }).code;
              if (code === INSUFFICIENT_FUNDS) setOutOfVelas(true);
              else setReading(t("readingError"));
            }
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
          refreshWallet();
        }
      }
    })();
  };

  if (partnersQuery.isError || natalQuery.isError) {
    return (
      <button
        type="button"
        className="btn btn-ghost mt-8"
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
    return <Loader text={t("loading")} className="mt-16" />;
  }

  const partners = partnersQuery.data;
  const natalReady = natalQuery.data.status === "ready";
  const dateReady = isPlausibleBirthDate(draft.birthDate) && name.trim().length > 0;

  return (
    <div className="mt-7">
      {natalReady ? null : (
        <div className="surface step-in rounded-3xl px-5 py-4">
          <p className="font-serif text-lg leading-snug text-parchment/85 italic">
            {t("incomplete")}
          </p>
          <VeilLink href="/mapa" className="btn btn-ghost mt-3 min-h-11 text-[0.68rem]">
            {t("openChart")}
          </VeilLink>
        </div>
      )}

      {partners.length === 0 && !formOpen ? (
        <div className="step-in mt-10 flex flex-col items-center text-center">
          <span className="text-gold/60">
            <Icon name="rings" className="h-12 w-12" strokeWidth={1} />
          </span>
          <p className="mt-4 max-w-xs font-serif text-xl leading-snug text-parchment/75 italic">
            {t("empty")}
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {partners.map((partner, index) => {
            const sign = sunSign(partner.birthDate) ?? "aries";
            return (
              <li
                key={partner.id}
                className="rise-in flex items-center gap-1"
                style={{ "--i": index } as CSSProperties}
              >
                <button
                  type="button"
                  aria-pressed={activeId === partner.id}
                  className="option flex-1 py-2.5"
                  disabled={!natalReady}
                  onClick={() => readPartner(partner.id)}
                >
                  <Glyph sign={sign} className="h-11 w-11 text-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[1.02rem] text-parchment">
                      {partner.name}
                    </span>
                    <span className="block text-[0.8rem] text-mist">
                      {signs(sign as "aries")} ·{" "}
                      {format.dateTime(new Date(`${partner.birthDate}T12:00:00Z`), {
                        dateStyle: "short",
                        timeZone: "UTC",
                      })}
                    </span>
                  </span>
                  <VelaCost
                    cost={COMPAT_COST}
                    reading={readingKey(`compat:${partner.id}`, characterId)}
                  />
                </button>
                <button
                  type="button"
                  aria-label={t("edit")}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gold/80"
                  onClick={() => openEdit(partner)}
                >
                  <Icon name="feather" className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label={t("delete")}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-mist"
                  onClick={() => removePartner(partner.id)}
                >
                  <Icon name="close" className="h-4.5 w-4.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {partners.length >= 5 && !formOpen ? (
        <p className="mt-4 text-sm text-mist">{t("limit")}</p>
      ) : null}

      {formOpen ? (
        <form
          className="surface step-in mt-5 rounded-3xl px-5 pt-5 pb-5"
          onSubmit={(event) => {
            event.preventDefault();
            savePartner();
          }}
        >
          <label className="block">
            <span className="font-display text-[0.62rem] tracking-[0.3em] text-gold/75 uppercase">
              {t("name")}
            </span>
            <input
              value={name}
              required
              maxLength={80}
              placeholder={t("namePlaceholder")}
              onChange={(event) => setName(event.target.value)}
              className="field mt-2 text-lg"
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
          <p className="mt-3 text-[0.85rem] text-mist italic">{t("placeNote")}</p>
          {formError ? <p className="mt-3 text-sm text-candle">{formError}</p> : null}
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              className="btn btn-ghost flex-1 px-3"
              onClick={() => setFormOpen(false)}
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              disabled={!dateReady || saving}
              className="btn btn-primary flex-1 px-3"
            >
              {t("save")}
            </button>
          </div>
        </form>
      ) : partners.length < 5 ? (
        <button
          type="button"
          className={`btn mt-5 w-full ${partners.length === 0 ? "btn-primary" : "btn-ghost"}`}
          onClick={openCreate}
        >
          <Icon name="plus" className="h-4.5 w-4.5" />
          {t("add")}
        </button>
      ) : null}

      {reading && !view ? (
        <p className="step-in mt-5 font-serif text-lg text-parchment/85 italic">
          {plainReply(reading)}
        </p>
      ) : null}

      {activeId ? (
        <section
          key={view ? `${activeId}-${view.score}` : activeId}
          ref={resultRef}
          className="mt-10 scroll-mt-6"
        >
          <div className="flex items-center justify-center gap-3">
            <SignMark
              motion="sign-from-left"
              sign={view?.userSign ?? null}
              caption={
                view ? `${t("you")} · ${signs(view.userSign as "aries")}` : t("you")
              }
            />
            <ScoreRing score={view?.score ?? null} />
            <SignMark
              motion="sign-from-right"
              sign={view?.partnerSign ?? null}
              caption={
                view ? `${view.partnerName} · ${signs(view.partnerSign as "aries")}` : ""
              }
            />
          </div>
          {view ? (
            <>
              {view.aspects.length > 0 ? (
                <div className="mt-8">
                  <SectionTitle>{t("aspectsTitle")}</SectionTitle>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {view.aspects.map((aspect) => (
                      <li
                        key={`${aspect.userBody}-${aspect.type}-${aspect.partnerBody}`}
                        className="rounded-full border border-gold/15 bg-velvet/25 px-3 py-1.5 text-[0.82rem] text-parchment/80"
                      >
                        {bodies(aspect.userBody as "sun")}{" "}
                        <span className="font-serif text-[0.95rem] text-[#f1d99a] italic">
                          {aspectNames(aspect.type)}
                        </span>{" "}
                        {bodies(aspect.partnerBody as "sun")}{" "}
                        <span className="text-mist">
                          · {format.number(aspect.orb, { maximumFractionDigits: 1 })}°
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <article className="surface mt-6 rounded-3xl px-5 py-4">
                <Portrait
                  characterId={characterId}
                  className={`float-left mt-1 mr-3 h-11 w-11 ${readingBusy && !reading ? "shimmer" : ""}`}
                />
                {outOfVelas ? <VelasNotice characterId={characterId} refused /> : null}
                <p className="font-serif text-[1.2rem] leading-snug whitespace-pre-line text-parchment">
                  {plainReply(reading) ||
                    (readingBusy ? (
                      <span className="text-parchment/60 italic">{t("reading")}</span>
                    ) : (
                      ""
                    ))}
                </p>
              </article>
              <ShareButton
                className="mt-3 flex justify-center"
                type="compat"
                id={activeId}
                quote={reading}
              />
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function Glyph({ sign, className }: { sign: string | null; className: string }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full border border-gold/45 bg-[radial-gradient(circle_at_50%_35%,rgba(74,36,110,0.9),rgba(14,11,31,0.9))] font-[Noto_Sans_Symbols_2,Noto_Sans_Symbols,Segoe_UI_Symbol,serif] text-[#f1d99a] shadow-[0_0_18px_-6px_rgba(201,162,75,0.6)] ${className}`}
    >
      {sign ? `${glyphs[sign] ?? "☉"}\uFE0E` : "☉\uFE0E"}
    </span>
  );
}

function SignMark({
  sign,
  caption,
  motion,
}: {
  sign: string | null;
  caption: string;
  motion: string;
}) {
  return (
    <div className={`${motion} flex w-24 flex-col items-center text-center`}>
      <Glyph sign={sign} className="h-16 w-16 text-3xl" />
      <p className="mt-2 min-h-8 text-[0.78rem] leading-tight text-parchment/80">
        {caption}
      </p>
    </div>
  );
}

const RING = 2 * Math.PI * 44;

function ScoreRing({ score }: { score: number | null }) {
  return (
    <div className="relative mb-8 h-28 w-28 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke="rgba(201,162,75,0.15)"
          strokeWidth="2"
        />
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke="url(#score-gold)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - (score ?? 0) / 100)}
          style={
            {
              "--ring": RING,
              animation: "score-fill 1600ms var(--ease-mystic) both",
            } as CSSProperties
          }
        />
        <defs>
          <linearGradient id="score-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f6e3a8" />
            <stop offset="100%" stopColor="#a67c33" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        {score === null ? (
          <span className="shimmer h-2 w-2 rotate-45 bg-gold" />
        ) : (
          <span className="text-gilded font-display text-[2.4rem] leading-none">
            {score}
          </span>
        )}
      </span>
    </div>
  );
}
