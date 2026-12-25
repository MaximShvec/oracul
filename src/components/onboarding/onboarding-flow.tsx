"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { LoginLink } from "@/components/account/login-link";
import { SmokeEdge, SmokeWisp } from "@/components/fx/smoke";
import { BirthFields } from "@/components/onboarding/birth-fields";
import { Icon, type IconName } from "@/components/ui/icons";
import { Ornament } from "@/components/ui/ornament";
import { track } from "@/lib/analytics/client";
import { apiFetch } from "@/lib/api/browser";
import type { PlaceHit } from "@/lib/geo/geonames";
import { assetUrl } from "@/lib/shared";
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
  const brand = useTranslations("app");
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
    if (step === "birth")
      track("birth_data_entered", { time_known: nextDraft.birthTimeKnown });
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

  const showFooter = step !== "welcome" && step !== "age" && step !== "blocked";

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip px-6 md:overflow-x-visible pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {step !== "welcome" ? (
        <div className="mb-8 flex items-center gap-3">
          <button
            type="button"
            aria-label={t("back")}
            className="-ml-2.5 flex h-11 w-11 items-center justify-center rounded-full text-parchment/70"
            onClick={() => setStep(goBack(step))}
          >
            <Icon name="back" className="h-6 w-6" />
          </button>
          <div
            className="relative h-px flex-1 bg-gold/15"
            role="progressbar"
            aria-label={t("progress", {
              current: progress.current,
              total: progress.total,
            })}
            aria-valuemin={1}
            aria-valuemax={progress.total}
            aria-valuenow={progress.current}
          >
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-gold/30 to-[#f1d99a] transition-[width] duration-700 ease-[var(--ease-mystic)]"
              style={{ width: `${(progress.current / progress.total) * 100}%` }}
            >
              <span className="absolute top-1/2 right-0 h-2 w-2 translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#f1d99a] shadow-[0_0_10px_2px_rgba(241,217,154,0.6)]" />
            </div>
          </div>
          <span className="font-display text-[0.65rem] tracking-[0.25em] text-gold/70">
            {progress.current}/{progress.total}
          </span>
        </div>
      ) : null}

      <div key={step} className="step-in flex flex-1 flex-col">
        {step === "welcome" ? (
          <Welcome
            brand={brand("brand")}
            lead={t("welcomeLead")}
            start={t("start")}
            onStart={() => {
              track("onboarding_started");
              advance();
            }}
          />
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
              if (next.adult) track("age_confirmed");
              setDraft(next);
              setStep(goForward("age", next));
            }}
          />
        ) : null}
        {step === "blocked" ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="text-gold/70">
              <Icon name="moon" className="h-12 w-12" strokeWidth={1} />
            </span>
            <Title>{t("blocked")}</Title>
          </div>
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
            onPick={(character) => {
              track("character_selected", { character });
              setDraft({ ...draft, character });
            }}
          />
        ) : null}
        {step === "name" ? (
          <div>
            <Title>{t("nameTitle")}</Title>
            <input
              value={draft.name}
              aria-label={t("nameTitle")}
              placeholder={t("namePlaceholder")}
              autoComplete="given-name"
              maxLength={80}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className="mt-10 w-full border-b border-gold/30 bg-transparent pb-3 text-center font-serif text-[2rem] text-parchment outline-none transition-colors duration-300 placeholder:text-mist/40 placeholder:italic focus:border-gold"
            />
          </div>
        ) : null}
        {step === "birth" ? (
          <div>
            <Title>{t("birthTitle")}</Title>
            <BirthFields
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
          </div>
        ) : null}
        {step === "consent" ? (
          <div>
            <Title>{t("consentTitle")}</Title>
            <Ornament className="mt-5" />
            <p className="mt-5 font-serif text-xl leading-snug text-parchment/80 italic">
              {t("disclaimer")}
            </p>
            <div className="mt-7 space-y-2">
              <Check
                checked={terms}
                onChange={setTerms}
                label={t.rich("terms", {
                  terms: (chunks) => (
                    <LegalLink href="/legal/termos-de-uso">{chunks}</LegalLink>
                  ),
                  privacy: (chunks) => (
                    <LegalLink href="/legal/politica-de-privacidade">{chunks}</LegalLink>
                  ),
                })}
              />
              <Check checked={marketing} onChange={setMarketing} label={t("marketing")} />
            </div>
            {saveError ? <p className="mt-4 text-candle">{t("saveError")}</p> : null}
          </div>
        ) : null}
      </div>

      {showFooter ? (
        <div className="mt-8">
          {step === "consent" ? (
            <button
              type="button"
              disabled={!terms || saving}
              className="btn btn-primary w-full"
              onClick={() => {
                void finish();
              }}
            >
              {t("finish")}
            </button>
          ) : (
            <button
              type="button"
              disabled={!stepReady(step, draft)}
              className="btn btn-primary w-full"
              onClick={() => advance()}
            >
              {t("next")}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

function Title({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-gilded mt-2 font-display text-[2rem] leading-[1.15]">
      {children}
    </h1>
  );
}

function Welcome({
  brand,
  lead,
  start,
  onStart,
}: {
  brand: string;
  lead: string;
  start: string;
  onStart: () => void;
}) {
  return (
    <div className="relative flex flex-1 flex-col">
      <div className="relative flex flex-1 items-end justify-center pt-6">
        <div className="flex w-full items-end justify-center [mask-image:linear-gradient(to_bottom,black_62%,transparent_96%)]">
          <Arch id="luna" className="-mr-5 mb-8 -rotate-3" />
          <Arch id="dante" className="z-[1] -ml-5 rotate-3" />
        </div>
        <SmokeEdge className="inset-x-0 bottom-0 z-[3] h-40" />
      </div>
      <div className="relative z-[4] -mt-10 text-center">
        <p className="text-gilded font-display text-[2.6rem] tracking-[0.18em] uppercase">
          {brand}
        </p>
        <Ornament className="mx-auto mt-1 max-w-[60%]" />
        <p className="mx-auto mt-4 max-w-xs font-serif text-[1.35rem] leading-snug text-parchment/85 italic">
          {lead}
        </p>
      </div>
      <button type="button" className="btn btn-primary mt-8 w-full" onClick={onStart}>
        {start}
      </button>
      <LoginLink />
    </div>
  );
}

type IdleClip = { webm?: string; mp4?: string; poster?: string };

function resolveAsset(base: string, path: string) {
  return path.startsWith("http") ? path : assetUrl(base, path);
}

const assetsBase = process.env.NEXT_PUBLIC_ASSETS_URL?.replace(/\/$/, "") ?? "";

function posterOf(id: CharacterId) {
  return assetsBase ? assetUrl(assetsBase, `characters/${id}/v1/idle.jpg`) : undefined;
}

/** Клип idle из манифеста CDN: на экранах выбора персонаж «живой». */
function useIdleClip(id: CharacterId): IdleClip | null {
  const [clip, setClip] = useState<IdleClip | null>(null);
  useEffect(() => {
    if (!assetsBase) return;
    let cancelled = false;
    void fetch(`${assetsBase}/characters/manifest.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((manifest: unknown) => {
        if (cancelled || !manifest || typeof manifest !== "object") return;
        const idle = (manifest as Record<string, { idle?: IdleClip[] }>)[id]?.idle?.[0];
        if (!idle) return;
        setClip({
          webm: idle.webm ? resolveAsset(assetsBase, idle.webm) : undefined,
          mp4: idle.mp4 ? resolveAsset(assetsBase, idle.mp4) : undefined,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [id]);
  return clip;
}

function IdleVideo({ clip, className }: { clip: IdleClip; className: string }) {
  return (
    <video className={className} autoPlay muted loop playsInline aria-hidden>
      {clip.webm ? <source src={clip.webm} type="video/webm" /> : null}
      {clip.mp4 ? <source src={clip.mp4} type="video/mp4" /> : null}
    </video>
  );
}

/** Персонаж в арочной раме: живое видео, пока не загрузилось — постер. */
function Arch({ id, className }: { id: CharacterId; className: string }) {
  const clip = useIdleClip(id);
  const poster = posterOf(id);
  return (
    <div
      className={`relative aspect-[9/15] w-[49%] shrink-0 overflow-hidden rounded-t-full bg-velvet shadow-[0_0_0_1px_rgba(217,182,100,0.55),0_0_0_6px_rgba(14,11,31,0.85),0_0_0_7px_rgba(201,162,75,0.25),0_30px_60px_-20px_rgba(0,0,0,0.9)] ${className}`}
    >
      {poster ? (
        // Постер с CDN, а не оптимизируемая картинка Next.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={poster}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      {clip?.webm || clip?.mp4 ? (
        <IdleVideo clip={clip} className="absolute inset-0 h-full w-full object-cover" />
      ) : null}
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
      <Title>{title}</Title>
      <div className="mt-9 flex flex-col gap-3">
        {options.map((option, index) => {
          const active = selected === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              className="option rise-in justify-between text-[1.05rem]"
              style={{ "--i": index + 1 } as CSSProperties}
              onClick={() => onPick(option.id)}
            >
              {option.label}
              <Seal active={active} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Seal({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${
        active ? "border-[#f1d99a]" : "border-gold/30"
      }`}
    >
      <span
        className={`h-2 w-2 rotate-45 bg-[#f1d99a] transition-[transform,opacity] duration-300 ${
          active ? "scale-100 opacity-100" : "scale-0 opacity-0"
        }`}
      />
    </span>
  );
}

/** Документ открывается в новой вкладке, чтобы не потерять заполненный онбординг. */
function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="text-[#f1d99a] underline decoration-gold/40 underline-offset-4"
      onClick={(event) => event.stopPropagation()}
    >
      {children}
    </a>
  );
}

function Check({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3.5 py-1 text-[0.95rem] leading-snug text-parchment/85">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-300 peer-focus-visible:ring-2 peer-focus-visible:ring-gold/50 ${
          checked ? "border-[#f1d99a] bg-velvet" : "border-gold/35"
        }`}
      >
        <span
          className={`h-2 w-2 rotate-45 bg-[#f1d99a] transition-transform duration-300 ${
            checked ? "scale-100" : "scale-0"
          }`}
        />
      </span>
      <span>{label}</span>
    </label>
  );
}

const characterChoices = [
  { id: "luna", name: "Luna", icon: "moon" },
  { id: "dante", name: "Dante", icon: "wheel" },
] as const;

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
  const leads: Record<CharacterId, string> = { luna: lunaLead, dante: danteLead };
  return (
    <div>
      <Title>{title}</Title>
      <div className="mt-8 grid grid-cols-2 gap-3">
        {characterChoices.map((choice, index) => (
          <CharacterCard
            key={choice.id}
            id={choice.id}
            name={choice.name}
            icon={choice.icon}
            lead={leads[choice.id]}
            index={index}
            state={
              selected === null ? "asleep" : selected === choice.id ? "awake" : "faded"
            }
            onPick={() => onPick(choice.id)}
          />
        ))}
      </div>
    </div>
  );
}

const cardLook = {
  asleep: "brightness-[0.8] saturate-[0.55]",
  awake: "-translate-y-1.5 scale-[1.04]",
  faded: "scale-[0.94] brightness-[0.35] grayscale blur-[1px]",
} as const;

/** До выбора персонажи «спят»; выбранный оживает: видео, свет свечи, дым, медальон. */
function CharacterCard({
  id,
  name,
  icon,
  lead,
  index,
  state,
  onPick,
}: {
  id: CharacterId;
  name: string;
  icon: IconName;
  lead: string;
  index: number;
  state: keyof typeof cardLook;
  onPick: () => void;
}) {
  const clip = useIdleClip(id);
  const poster = posterOf(id);
  const awake = state === "awake";
  return (
    <div className="rise-in relative" style={{ "--i": index + 1 } as CSSProperties}>
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-x-[4%] -bottom-6 h-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(243,181,98,0.8),transparent)] blur-2xl transition-opacity duration-700 ${
          awake ? "opacity-100" : "opacity-0"
        }`}
      />
      <button
        type="button"
        aria-pressed={awake}
        className={`relative block aspect-[3/4.4] w-full overflow-hidden rounded-t-[999px] rounded-b-3xl text-left transition-[transform,filter] duration-700 ease-[var(--ease-mystic)] ${cardLook[state]}`}
        onClick={onPick}
      >
        {poster ? (
          // Постер с CDN, а не оптимизируемая картинка Next.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[50%_20%]"
          />
        ) : (
          <span className="absolute inset-0 bg-velvet" />
        )}
        {awake && (clip?.webm || clip?.mp4) ? (
          <IdleVideo
            clip={clip}
            className="absolute inset-0 h-full w-full object-cover object-[50%_20%] [animation:fade-in_1200ms_var(--ease-mystic)_both]"
          />
        ) : null}
        <span
          aria-hidden
          className={`absolute inset-0 bg-[radial-gradient(90%_55%_at_50%_100%,rgba(243,181,98,0.45),transparent_70%)] mix-blend-soft-light transition-opacity duration-1000 ${
            awake ? "opacity-100" : "opacity-0"
          }`}
        />
        {awake ? <SmokeWisp key={`${id}-awake`} warm /> : null}
        <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-background via-background/70 to-transparent" />
        <span className="absolute inset-x-0 bottom-0 p-3.5">
          <span
            aria-hidden
            className={`mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-[radial-gradient(circle_at_50%_35%,rgba(74,36,110,0.95),rgba(14,11,31,0.95))] text-[#f1d99a] shadow-[0_0_0_1px_rgba(241,217,154,0.7),0_0_16px_rgba(243,181,98,0.6)] transition-[opacity,transform] duration-700 ease-[var(--ease-mystic)] ${
              awake ? "scale-100 opacity-100" : "translate-y-2 scale-50 opacity-0"
            }`}
          >
            <Icon name={icon} className="h-4.5 w-4.5" />
          </span>
          <span
            className={`block font-display text-[1.6rem] leading-none transition-[text-shadow] duration-700 ${
              awake
                ? "text-gilded drop-shadow-[0_0_12px_rgba(243,181,98,0.55)]"
                : "text-gilded"
            }`}
          >
            {name}
          </span>
          <span className="mt-1.5 block font-serif text-[1.02rem] leading-snug text-parchment/85 italic">
            {lead}
          </span>
        </span>
      </button>
    </div>
  );
}
