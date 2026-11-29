"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AvatarStage, useAvatar } from "@/components/avatar";
import { DailyCard } from "@/components/chat/daily-card";
import { DrawSheet } from "@/components/tarot/draw-sheet";
import { ShareButton } from "@/components/share/share-button";
import { SpreadStrip } from "@/components/tarot/spread-strip";
import { TarotLightbox } from "@/components/tarot/tarot-lightbox";
import { track, trackOnce } from "@/lib/analytics/client";
import { apiFetch, readSse } from "@/lib/api/browser";
import { recordEngagement } from "@/lib/pwa/record";
import { useUiStore } from "@/lib/ui-store";
import { localDate } from "@/lib/shared/daily";
import { isClarifyingQuestion } from "@/lib/shared/dreams";
import {
  drawnReadingSchema,
  type DrawnCardView,
  type DrawnReading,
  type SpreadId,
} from "@/lib/shared/tarot";
type ChatMode =
  | "welcome"
  | "general"
  | "tarot"
  | "dream"
  | "natal"
  | "compatibility"
  | "daily"
  | "numerology";

type Row = { id: string; role: "user" | "assistant"; content: string };

const DAILY_SEEN_KEY = "oracul:daily-seen";

// crypto.randomUUID есть только в защищённом контексте (HTTPS, localhost); по http с LAN его нет.
let localSeq = 0;
function localId(): string {
  localSeq += 1;
  return `local-${Date.now().toString(36)}-${localSeq}`;
}

const actions: {
  mode: ChatMode;
  label: "drawCards" | "dream" | "chart" | "compat" | "daily" | "numerology";
  prompt:
    | "drawCardsPrompt"
    | "dreamPrompt"
    | "chartPrompt"
    | "compatPrompt"
    | "dailyPrompt"
    | "numerologyPrompt";
}[] = [
  { mode: "tarot", label: "drawCards", prompt: "drawCardsPrompt" },
  { mode: "dream", label: "dream", prompt: "dreamPrompt" },
  { mode: "natal", label: "chart", prompt: "chartPrompt" },
  { mode: "compatibility", label: "compat", prompt: "compatPrompt" },
  { mode: "daily", label: "daily", prompt: "dailyPrompt" },
  { mode: "numerology", label: "numerology", prompt: "numerologyPrompt" },
];

export function ChatScreen() {
  const t = useTranslations("chat");
  const tarot = useTranslations("tarot");
  const setCharacter = useAvatar((state) => state.setCharacter);
  const setAvatarState = useAvatar((state) => state.setState);
  const characterId = useAvatar((state) => state.characterId);
  const inputFocused = useUiStore((state) => state.inputFocused);
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [keyboard, setKeyboard] = useState(0);
  const [ready, setReady] = useState(false);
  const welcomed = useRef(false);
  const lastRequest = useRef<{
    mode: ChatMode;
    message: string;
    payload?: Record<string, unknown>;
  } | null>(null);
  const interpreted = useRef<string | null>(null);
  const shuffleTimer = useRef<number | undefined>(undefined);
  const revealedRef = useRef<boolean[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [drawError, setDrawError] = useState(false);
  const [spreadView, setSpreadView] = useState<DrawnReading | null>(null);
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [shuffling, setShuffling] = useState(false);
  const [focus, setFocus] = useState<DrawnCardView | null>(null);
  const [dreaming, setDreaming] = useState(false);
  const [chartOffer, setChartOffer] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const replyRef = useRef("");
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      setKeyboard(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    };
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const me = await apiFetch("/api/v1/me");
      if (me.ok) {
        const body = (await me.json()) as {
          profile?: { defaultCharacter?: string | null };
        };
        const id = body.profile?.defaultCharacter;
        if (id === "luna" || id === "dante") setCharacter(id);
      }
      const character = useAvatar.getState().characterId;
      const history = await apiFetch(
        `/api/v1/conversations/${character}/messages?limit=30`,
      );
      if (!cancelled && history.ok) {
        const body = (await history.json()) as { messages: Row[] };
        setRows(
          body.messages.filter((row) => row.role === "user" || row.role === "assistant"),
        );
      }
      if (!cancelled) {
        setReady(true);
        const today = localDate(
          new Date(),
          Intl.DateTimeFormat().resolvedOptions().timeZone,
        );
        try {
          if (window.localStorage.getItem(DAILY_SEEN_KEY) !== today) {
            window.localStorage.setItem(DAILY_SEEN_KEY, today);
            setDailyOpen(true);
          }
        } catch {
          // Хранилище закрыто (приватный режим): карточка доступна по кнопке.
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setCharacter]);

  const send = useCallback(
    async (mode: ChatMode, message: string, payload?: Record<string, unknown>) => {
      const text = message.trim();
      if (!text || busy) return;
      if (mode === "natal") setChartOffer(true);
      if (mode !== "welcome") {
        recordEngagement("messages");
        trackOnce("first_message_sent", { mode });
      }
      lastRequest.current = { mode, message: text, payload };
      setError(null);
      setBusy(true);
      setThinking(true);
      setAvatarState("thinking");
      replyRef.current = "";
      const assistantId = localId();
      setRows((current) => [
        ...current,
        { id: localId(), role: "user", content: text },
        { id: assistantId, role: "assistant", content: "" },
      ]);
      setDraft("");
      const controller = new AbortController();
      try {
        const response = await apiFetch("/api/v1/chat/stream", {
          method: "POST",
          body: JSON.stringify({
            characterId,
            mode,
            message: text,
            ...(payload ? { payload } : {}),
          }),
          signal: controller.signal,
        });
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(body?.error?.message ?? t("error"));
        }
        let started = false;
        await readSse(
          response,
          (event) => {
            if (event.event === "token") {
              const token = (event.data as { text?: string }).text ?? "";
              replyRef.current += token;
              if (!started) {
                started = true;
                setThinking(false);
                setAvatarState("speaking");
              }
              setRows((current) =>
                current.map((row) =>
                  row.id === assistantId ? { ...row, content: row.content + token } : row,
                ),
              );
            }
            if (event.event === "replace") {
              const text = (event.data as { text?: string }).text ?? "";
              replyRef.current = text;
              setRows((current) =>
                current.map((row) =>
                  row.id === assistantId ? { ...row, content: text } : row,
                ),
              );
            }
            if (event.event === "emotion") {
              const emotion = (event.data as { emotion?: string }).emotion;
              if (
                emotion === "smile" ||
                emotion === "surprise" ||
                emotion === "concern" ||
                emotion === "idle"
              ) {
                setAvatarState(emotion);
              }
            }
            if (event.event === "notice") {
              const text = (event.data as { text?: string }).text ?? "";
              if (text) {
                setRows((current) => [
                  ...current,
                  { id: localId(), role: "assistant", content: text },
                ]);
              }
            }
            if (event.event === "error") setError(t("error"));
            if (event.event === "done") {
              setAvatarState("idle");
              if (mode === "dream" && !isClarifyingQuestion(replyRef.current)) {
                track("dream_logged");
                setDreaming(false);
              }
            }
          },
          controller.signal,
        );
      } catch (error) {
        setError(error instanceof Error && error.message ? error.message : t("error"));
        setAvatarState("idle");
      } finally {
        setBusy(false);
        setThinking(false);
      }
    },
    [busy, characterId, setAvatarState, t],
  );

  useEffect(() => {
    if (!ready || rows.length > 0 || welcomed.current) return;
    welcomed.current = true;
    void send("welcome", t("welcomeSeed"));
  }, [ready, rows.length, send, t]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [rows, historyOpen]);

  const onDraft = (value: string) => {
    setDraft(value);
    if (!busy) setAvatarState(value.trim() ? "listening" : "idle");
  };

  const beginDraw = async (spread: SpreadId, question: string) => {
    setDrawing(true);
    setDrawError(false);
    const response = await apiFetch("/api/v1/tarot/draw", {
      method: "POST",
      body: JSON.stringify({ spread, question: question || undefined }),
    });
    setDrawing(false);
    if (!response.ok) {
      setDrawError(true);
      return;
    }
    let body;
    try {
      body = drawnReadingSchema.parse(await response.json());
    } catch {
      setDrawError(true);
      return;
    }
    setSheetOpen(false);
    recordEngagement("spreads");
    track("tarot_drawn", { spread });
    setSpreadView(body);
    const closed = body.cards.map(() => false);
    revealedRef.current = closed;
    setRevealed(closed);
    setFocus(null);
    interpreted.current = null;
    setShuffling(true);
    setAvatarState("shuffle");
    window.clearTimeout(shuffleTimer.current);
    shuffleTimer.current = window.setTimeout(() => {
      setShuffling(false);
      setAvatarState("idle");
    }, 2500);
  };

  useEffect(() => () => window.clearTimeout(shuffleTimer.current), []);

  const revealCard = (index: number) => {
    if (!spreadView || shuffling || busy || revealedRef.current[index]) return;
    const next = revealedRef.current.map((open, item) => open || item === index);
    revealedRef.current = next;
    setRevealed(next);
    if (!next.every(Boolean) || interpreted.current === spreadView.readingId) return;
    interpreted.current = spreadView.readingId;
    const text = spreadView.question?.trim() || tarot("readingSeed");
    void send("tarot", text, { readingId: spreadView.readingId });
  };

  const panel = (expanded: boolean) => (
    <div
      ref={expanded ? scroller : undefined}
      className={
        expanded
          ? "flex-1 space-y-4 overflow-y-auto pb-6"
          : `flex flex-col justify-end gap-2 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_35%)] ${
              spreadView ? "h-28" : "h-40"
            }`
      }
    >
      {rows.map((row) => (
        <p
          key={row.id}
          className={`font-serif text-xl leading-snug ${
            row.role === "user" ? "text-right text-candle" : "text-gold"
          }`}
        >
          {row.content}
        </p>
      ))}
    </div>
  );

  return (
    <div
      className={`flex flex-col ${
        inputFocused
          ? "h-[calc(100dvh-env(safe-area-inset-bottom))]"
          : "h-[calc(100dvh-var(--nav-h)-env(safe-area-inset-bottom))]"
      }`}
      style={{ paddingBottom: keyboard }}
    >
      <div className="relative flex min-h-40 flex-1 flex-col">
        <AvatarStage className="min-h-40 flex-1" />
        {dailyOpen ? <DailyCard onClose={() => setDailyOpen(false)} /> : null}
      </div>
      <section className="relative -mt-16 flex shrink-0 flex-col bg-gradient-to-t from-background from-80% to-transparent px-4 pt-6 pb-3">
        {shuffling ? (
          <p className="pb-2 text-center font-serif text-lg text-candle">
            {tarot("shuffling")}
          </p>
        ) : null}
        {spreadView && !shuffling ? (
          <SpreadStrip
            cards={spreadView.cards}
            revealed={revealed}
            hint={revealed.every(Boolean) ? undefined : tarot("tapToOpen")}
            onReveal={revealCard}
            onOpen={(index) => {
              const card = spreadView.cards[index];
              if (card) setFocus(card);
            }}
          />
        ) : null}
        {spreadView && !shuffling && !busy && revealed.every(Boolean) ? (
          <ShareButton
            className="pt-2 text-center"
            type="tarot"
            id={spreadView.readingId}
          />
        ) : null}
        {thinking ? (
          <p className="py-2 text-sm text-candle">
            {characterId === "dante" ? t("thinkingDante") : t("thinkingLuna")}
          </p>
        ) : null}
        {error ? (
          <div className="mb-2 flex items-center justify-between gap-3 rounded-control bg-bordeaux/80 px-3 py-2 text-sm text-gold">
            <span>{error}</span>
            <button
              type="button"
              className="min-h-11 rounded-full border border-gold/40 px-3"
              onClick={() => {
                const last = lastRequest.current;
                if (last) void send(last.mode, last.message, last.payload);
              }}
            >
              {t("retry")}
            </button>
          </div>
        ) : null}
        <button
          type="button"
          className="min-h-10 self-start text-sm tracking-wide text-gold/80"
          onClick={() => setHistoryOpen(true)}
        >
          {t("history")}
        </button>
        <div
          onTouchStart={(event) => {
            const start = event.touches[0]?.clientY ?? 0;
            const node = event.currentTarget;
            node.dataset.startY = String(start);
          }}
          onTouchEnd={(event) => {
            const start = Number(event.currentTarget.dataset.startY ?? 0);
            const end = event.changedTouches[0]?.clientY ?? start;
            if (start - end > 80) setHistoryOpen(true);
          }}
        >
          {panel(false)}
        </div>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
          {actions.map((action) =>
            action.mode === "compatibility" ? (
              <Link
                key={action.mode}
                href="/compat"
                onClick={() => track("quick_action_tapped", { action: action.mode })}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-gold/30 px-4 text-base text-candle"
              >
                {t(action.label)}
              </Link>
            ) : (
              <button
                key={action.mode}
                type="button"
                disabled={busy}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-base disabled:opacity-40 ${
                  action.mode === "dream" && dreaming
                    ? "border-gold bg-velvet text-gold"
                    : "border-gold/30 text-candle"
                }`}
                onClick={() => {
                  track("quick_action_tapped", { action: action.mode });
                  if (action.mode === "tarot") {
                    setDrawError(false);
                    setSheetOpen(true);
                    return;
                  }
                  if (action.mode === "dream") {
                    setDreaming((current) => !current);
                    return;
                  }
                  if (action.mode === "daily") {
                    setDailyOpen(true);
                    return;
                  }
                  void send(action.mode, t(action.prompt));
                }}
              >
                {t(action.label)}
              </button>
            ),
          )}
        </div>
        {chartOffer ? (
          <Link href="/mapa" className="mt-1 inline-flex min-h-11 items-center text-gold">
            {t("openChart")}
          </Link>
        ) : null}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void send(dreaming ? "dream" : "general", draft);
          }}
        >
          {dreaming ? (
            <span className="flex items-center pl-1 text-gold" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M16 16.5A6 6 0 1 1 15.5 6 4.5 4.5 0 0 1 16 16.5z" />
              </svg>
            </span>
          ) : null}
          <input
            value={draft}
            placeholder={dreaming ? t("dreamPlaceholder") : t("placeholder")}
            onChange={(event) => onDraft(event.target.value)}
            onFocus={() => setAvatarState("listening")}
            onBlur={() => {
              if (!busy && !draft.trim()) setAvatarState("idle");
            }}
            className="min-h-12 flex-1 rounded-full border border-gold/30 bg-transparent px-4 text-candle outline-none"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="min-h-12 rounded-full border border-gold/40 bg-bordeaux px-4 text-gold disabled:opacity-40"
          >
            {t("send")}
          </button>
        </form>
      </section>
      <DrawSheet
        open={sheetOpen}
        busy={drawing}
        error={drawError}
        onClose={() => setSheetOpen(false)}
        onDraw={(spread, question) => {
          void beginDraw(spread, question);
        }}
      />
      {focus ? <TarotLightbox card={focus} onClose={() => setFocus(null)} /> : null}
      {historyOpen ? (
        <div className="fixed inset-y-0 left-1/2 z-40 flex w-full -translate-x-1/2 flex-col bg-background px-4 pt-[max(0.5rem,env(safe-area-inset-top))] md:w-[480px]">
          <button
            type="button"
            className="min-h-12 self-end rounded-full border border-gold/40 px-5 text-base text-gold"
            onClick={() => setHistoryOpen(false)}
          >
            {t("closeHistory")}
          </button>
          {panel(true)}
        </div>
      ) : null}
    </div>
  );
}
