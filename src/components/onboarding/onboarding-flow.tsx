"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { apiFetch } from "@/lib/api/browser";
import type { PlaceHit } from "@/lib/geo/geonames";
import {
  goBack,
  goForward,
  progressOf,
  stepReady,
  withCharacterDefault,
  type CharacterId,
  type Gender,
  type OnboardingDraft,
  type OnboardingStep,
} from "@/lib/onboarding/flow";

const emptyDraft: OnboardingDraft = {
  adult: null,
  gender: null,
  character: null,
  name: "",
  birthDate: "",
  birthTime: "",
  birthTimeKnown: false,
  placeLabel: "",
};

export function OnboardingFlow() {
  const t = useTranslations("onboarding");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<OnboardingStep>("welcome");
  const [draft, setDraft] = useState<OnboardingDraft>(emptyDraft);
  const [place, setPlace] = useState<PlaceHit | null>(null);
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const progress = progressOf(step);

  function advance(nextDraft = draft) {
    if (step === "gender") {
      const withDefault = withCharacterDefault(nextDraft);
      setDraft(withDefault);
      setStep(goForward(step, withDefault));
      return;
    }
    setStep(goForward(step, nextDraft));
  }

  async function finish() {
    if (!terms || !draft.gender || !draft.character) return;
    setSaving(true);
    setSaveError(false);
    try {
      const response = await apiFetch("/api/v1/me", {
        method: "PATCH",
        body: JSON.stringify({
          displayName: draft.name.trim(),
          gender: draft.gender,
          locale,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          birthDate: draft.birthDate,
          birthTime: draft.birthTimeKnown && draft.birthTime ? draft.birthTime : null,
          birthTimeKnown: draft.birthTimeKnown && Boolean(draft.birthTime),
          birthPlace: place ? draft.placeLabel : null,
          birthLat: place?.lat ?? null,
          birthLon: place?.lon ?? null,
          birthTz: place?.tz ?? null,
          defaultCharacter: draft.character,
          adultConfirmed: true,
          termsAccepted: true,
          marketingOptIn: marketing,
          onboardingCompleted: true,
        }),
      });
      if (!response.ok) {
        setSaveError(true);
        return;
      }
      queryClient.setQueryData(["me"], await response.json());
      router.replace("/chat");
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-8">
      <div className="mb-6">
        <p className="text-xs tracking-[0.2em] text-gold/70">
          {t("progress", { current: progress.current, total: progress.total })}
        </p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-velvet"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={progress.total}
          aria-valuenow={progress.current}
        >
          <div
            className="h-full rounded-full bg-gold transition-[width] duration-300"
            style={{ width: `${(progress.current / progress.total) * 100}%` }}
          />
        </div>
      </div>

      <div key={step} className="step-in flex flex-1 flex-col">
        {step === "welcome" ? (
          <Welcome lead={t("welcomeLead")} start={t("start")} onStart={() => advance()} />
        ) : null}
        {step === "age" ? (
          <Choice
            title={t("ageTitle")}
            options={[
              { id: "yes", label: t("ageYes") },
              { id: "no", label: t("ageNo") },
            ]}
            onPick={(id) => {
              const next = { ...draft, adult: id === "yes" };
              setDraft(next);
              setStep(goForward("age", next));
            }}
          />
        ) : null}
        {step === "blocked" ? (
          <h1 className="font-display text-4xl text-gold">{t("blocked")}</h1>
        ) : null}
        {step === "gender" ? (
          <Choice
            title={t("genderTitle")}
            selected={draft.gender}
            options={[
              { id: "female", label: t("female") },
              { id: "male", label: t("male") },
              { id: "unspecified", label: t("unspecified") },
            ]}
            onPick={(id) => setDraft({ ...draft, gender: id as Gender, character: null })}
          />
        ) : null}
        {step === "character" ? (
          <CharacterStep
            title={t("characterTitle")}
            lunaLead={t("lunaLead")}
            danteLead={t("danteLead")}
            selected={draft.character}
            onPick={(character) => setDraft({ ...draft, character })}
          />
        ) : null}
        {step === "name" ? (
          <Field title={t("nameTitle")}>
            <input
              value={draft.name}
              placeholder={t("namePlaceholder")}
              autoComplete="given-name"
              maxLength={80}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className="mt-6 w-full rounded-control border border-gold/30 bg-velvet/30 px-4 py-3 font-serif text-2xl text-candle outline-none focus:border-gold"
            />
          </Field>
        ) : null}
        {step === "birth" ? (
          <BirthStep
            title={t("birthTitle")}
            dateLabel={t("birthDate")}
            timeLabel={t("birthTime")}
            unknownLabel={t("birthUnknown")}
            placeLabel={t("birthPlace")}
            placePlaceholder={t("birthPlacePlaceholder")}
            draft={draft}
            onDraft={setDraft}
            onPlace={(next) => {
              setPlace(next);
              setDraft((current) => ({
                ...current,
                placeLabel: next ? `${next.name}, ${next.country}` : current.placeLabel,
              }));
            }}
          />
        ) : null}
        {step === "consent" ? (
          <div>
            <h1 className="font-display text-4xl text-gold">{t("consentTitle")}</h1>
            <p className="mt-4 font-serif text-lg leading-relaxed text-candle">
              {t("disclaimer")}
            </p>
            <label className="mt-6 flex min-h-12 items-start gap-3 text-candle">
              <input
                type="checkbox"
                checked={terms}
                onChange={(event) => setTerms(event.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 rounded accent-gold"
              />
              {t("terms")}
            </label>
            <label className="mt-3 flex min-h-12 items-start gap-3 text-candle">
              <input
                type="checkbox"
                checked={marketing}
                onChange={(event) => setMarketing(event.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 rounded accent-gold"
              />
              {t("marketing")}
            </label>
            {saveError ? <p className="mt-4 text-candle">{t("saveError")}</p> : null}
          </div>
        ) : null}
      </div>

      <div className="mt-8 flex gap-3">
        {step !== "welcome" ? (
          <button
            type="button"
            className="min-h-12 flex-1 rounded-full border border-gold/30 text-gold"
            onClick={() => setStep(goBack(step))}
          >
            {t("back")}
          </button>
        ) : null}
        {step === "gender" ||
        step === "character" ||
        step === "name" ||
        step === "birth" ? (
          <button
            type="button"
            disabled={!stepReady(step, draft)}
            className="min-h-12 flex-1 rounded-full border border-gold/40 bg-bordeaux text-gold disabled:opacity-40"
            onClick={() => advance()}
          >
            {t("next")}
          </button>
        ) : null}
        {step === "consent" ? (
          <button
            type="button"
            disabled={!terms || saving}
            className="min-h-12 flex-1 rounded-full border border-gold/40 bg-bordeaux text-gold disabled:opacity-40"
            onClick={() => {
              void finish();
            }}
          >
            {t("finish")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function Welcome({
  lead,
  start,
  onStart,
}: {
  lead: string;
  start: string;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="grid flex-1 grid-cols-2 gap-3">
        <Portrait id="luna" />
        <Portrait id="dante" />
      </div>
      <p className="mt-6 font-serif text-xl leading-relaxed text-candle">{lead}</p>
      <button
        type="button"
        className="mt-6 min-h-12 rounded-full border border-gold/40 bg-bordeaux text-gold"
        onClick={onStart}
      >
        {start}
      </button>
    </div>
  );
}

type IdleClip = { webm?: string; mp4?: string; poster?: string };

function assetUrl(base: string, path: string) {
  return path.startsWith("http") ? path : `${base}/${path.replace(/^\//, "")}`;
}

function Portrait({ id }: { id: CharacterId }) {
  const [clip, setClip] = useState<IdleClip | null>(null);
  const name = id === "luna" ? "Luna" : "Dante";
  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_ASSETS_URL?.replace(/\/$/, "");
    if (!base) return;
    let cancelled = false;
    void fetch(`${base}/characters/manifest.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((manifest: unknown) => {
        if (cancelled || !manifest || typeof manifest !== "object") return;
        const idle = (manifest as Record<string, { idle?: IdleClip[] }>)[id]?.idle?.[0];
        if (!idle) return;
        setClip({
          webm: idle.webm ? assetUrl(base, idle.webm) : undefined,
          mp4: idle.mp4 ? assetUrl(base, idle.mp4) : undefined,
          poster: idle.poster ? assetUrl(base, idle.poster) : undefined,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (clip?.webm || clip?.mp4) {
    return (
      <video
        className="aspect-[9/14] w-full rounded-card bg-velvet object-cover"
        autoPlay
        muted
        loop
        playsInline
        poster={clip.poster}
        aria-label={name}
      >
        {clip.webm ? <source src={clip.webm} type="video/webm" /> : null}
        {clip.mp4 ? <source src={clip.mp4} type="video/mp4" /> : null}
      </video>
    );
  }

  if (clip?.poster) {
    return (
      // Remote character poster, not a layout image.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={clip.poster}
        alt={name}
        className="aspect-[9/14] w-full rounded-card bg-velvet object-cover"
      />
    );
  }

  return (
    <div className="flex aspect-[9/14] items-end rounded-card bg-velvet p-3">
      <span className="font-display text-2xl text-gold">{name}</span>
    </div>
  );
}

function Choice({
  title,
  options,
  selected,
  onPick,
}: {
  title: string;
  options: { id: string; label: string }[];
  selected?: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <div>
      <h1 className="font-display text-4xl text-gold">{title}</h1>
      <div className="mt-8 flex flex-col gap-3">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected === option.id}
            className={`min-h-12 rounded-control border px-4 text-left ${
              selected === option.id
                ? "border-gold bg-velvet/60 text-gold"
                : "border-gold/30 text-candle"
            }`}
            onClick={() => onPick(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function CharacterStep({
  title,
  lunaLead,
  danteLead,
  selected,
  onPick,
}: {
  title: string;
  lunaLead: string;
  danteLead: string;
  selected: CharacterId | null;
  onPick: (id: CharacterId) => void;
}) {
  return (
    <div>
      <h1 className="font-display text-4xl text-gold">{title}</h1>
      <div className="mt-8 grid grid-cols-2 gap-3">
        {(
          [
            ["luna", "Luna", lunaLead],
            ["dante", "Dante", danteLead],
          ] as const
        ).map(([id, name, lead]) => (
          <button
            key={id}
            type="button"
            aria-pressed={selected === id}
            className={`min-h-36 rounded-card border p-4 text-left ${
              selected === id ? "border-gold bg-velvet/60" : "border-gold/30"
            }`}
            onClick={() => onPick(id)}
          >
            <span className="font-display text-2xl text-gold">{name}</span>
            <span className="mt-2 block font-serif text-candle">{lead}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h1 className="font-display text-4xl text-gold">{title}</h1>
      {children}
    </div>
  );
}

function BirthStep({
  title,
  dateLabel,
  timeLabel,
  unknownLabel,
  placeLabel,
  placePlaceholder,
  draft,
  onDraft,
  onPlace,
}: {
  title: string;
  dateLabel: string;
  timeLabel: string;
  unknownLabel: string;
  placeLabel: string;
  placePlaceholder: string;
  draft: OnboardingDraft;
  onDraft: (draft: OnboardingDraft) => void;
  onPlace: (place: PlaceHit | null) => void;
}) {
  const [query, setQuery] = useState(draft.placeLabel);
  const [hits, setHits] = useState<PlaceHit[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void apiFetch(`/api/v1/geo/search?q=${encodeURIComponent(text)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) return [];
          return (await response.json()) as PlaceHit[];
        })
        .then((next) => setHits(next))
        .catch(() => undefined);
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div>
      <h1 className="font-display text-4xl text-gold">{title}</h1>
      <label className="mt-6 block text-sm text-gold/80">
        {dateLabel}
        <input
          type="date"
          required
          value={draft.birthDate}
          onChange={(event) => onDraft({ ...draft, birthDate: event.target.value })}
          className="mt-2 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle"
        />
      </label>
      <label className="mt-4 block text-sm text-gold/80">
        {timeLabel}
        <input
          type="time"
          value={draft.birthTime}
          disabled={!draft.birthTimeKnown}
          onChange={(event) =>
            onDraft({ ...draft, birthTime: event.target.value, birthTimeKnown: true })
          }
          className="mt-2 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle disabled:opacity-40"
        />
      </label>
      <label className="mt-3 flex min-h-12 items-center gap-3 text-candle">
        <input
          type="checkbox"
          checked={!draft.birthTimeKnown}
          onChange={(event) =>
            onDraft({
              ...draft,
              birthTimeKnown: !event.target.checked,
              birthTime: event.target.checked ? "" : draft.birthTime,
            })
          }
        />
        {unknownLabel}
      </label>
      <label className="mt-4 block text-sm text-gold/80">
        {placeLabel}
        <input
          value={query}
          placeholder={placePlaceholder}
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            onPlace(null);
            if (event.target.value.trim().length < 2) setHits([]);
          }}
          className="mt-2 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle"
        />
      </label>
      {hits.length > 0 ? (
        <ul className="mt-2 overflow-hidden rounded-control border border-gold/20 bg-velvet/40">
          {hits.map((hit) => (
            <li key={`${hit.lat},${hit.lon}`}>
              <button
                type="button"
                className="min-h-12 w-full px-4 text-left text-candle"
                onClick={() => {
                  setQuery(`${hit.name}, ${hit.country}`);
                  setHits([]);
                  onPlace(hit);
                }}
              >
                {hit.name}
                {hit.admin ? `, ${hit.admin}` : ""} · {hit.country}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
