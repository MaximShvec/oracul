"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { AccountScene } from "@/components/account/account-scene";
import { useAccountOffer } from "@/components/account/use-account";
import { AvatarStage, useAvatar } from "@/components/avatar";
import { DailyScene } from "@/components/chat/daily-scene";
import { HistorySheet, SHEET_MS } from "@/components/chat/history-sheet";
import { PreviewLine, type ChatRow } from "@/components/chat/messages";
import { VeilLink, useVeil } from "@/components/fx/veil";
import { ShareButton } from "@/components/share/share-button";
import { preloadFaces, cardBackUrl } from "@/components/tarot/preload";
import { SpreadPicker } from "@/components/tarot/spread-picker";
import { SpreadStrip } from "@/components/tarot/spread-strip";
import { TarotLightbox, type CardFocus } from "@/components/tarot/tarot-lightbox";
import { Icon, type IconName } from "@/components/ui/icons";
import { Portrait } from "@/components/ui/portrait";
import { useRefreshWallet, useWallet } from "@/components/velas/use-wallet";
import { VelasScene } from "@/components/velas/velas-scene";
import { track, trackOnce } from "@/lib/analytics/client";
import { bumpActiveDays, OFFER_ACTIVE_DAYS } from "@/lib/account/offer";
import { apiFetch, readSse } from "@/lib/api/browser";
import { recordEngagement } from "@/lib/pwa/record";
import { characters, type CharacterId } from "@/lib/shared";
import { localDate } from "@/lib/shared/daily";
import { isClarifyingQuestion } from "@/lib/shared/dreams";
import { drawnReadingSchema, type DrawnReading, type SpreadId } from "@/lib/shared/tarot";
import { INSUFFICIENT_FUNDS } from "@/lib/shared/velas";
import { useUiStore } from "@/lib/ui-store";

type ChatMode =
  | "welcome"
  | "general"
  | "tarot"
  | "dream"
  | "natal"
  | "compatibility"
  | "daily"
  | "numerology";

type Scene = "chat" | "spread" | "daily" | "velas" | "account";
type HistoryPhase = "closed" | "open" | "closing";

const DAILY_SEEN_KEY = "oracul:daily-seen";
const SHUFFLE_MS = 2500;
// Дольше этого карты не ждём: расклад показывается, картинки догрузятся сами.
const CARDS_GIVE_UP_MS = 15000;

// crypto.randomUUID есть только в защищённом контексте (HTTPS, localhost); по http с LAN его нет.
let localSeq = 0;
function localId(): string {
  localSeq += 1;
  return `local-${Date.now().toString(36)}-${localSeq}`;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

const actions: {
  mode: ChatMode;
  icon: IconName;
  label: "drawCards" | "dream" | "chart" | "compat" | "daily" | "numerology";
  prompt:
    | "drawCardsPrompt"
    | "dreamPrompt"
    | "chartPrompt"
    | "compatPrompt"
    | "dailyPrompt"
    | "numerologyPrompt";
}[] = [
  { mode: "tarot", icon: "cards", label: "drawCards", prompt: "drawCardsPrompt" },
  { mode: "dream", icon: "moon", label: "dream", prompt: "dreamPrompt" },
  { mode: "natal", icon: "wheel", label: "chart", prompt: "chartPrompt" },
  { mode: "compatibility", icon: "rings", label: "compat", prompt: "compatPrompt" },
  { mode: "daily", icon: "sun", label: "daily", prompt: "dailyPrompt" },
  { mode: "numerology", icon: "star", label: "numerology", prompt: "numerologyPrompt" },
];

const chipClass =
  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[0.9rem] transition-colors duration-300 disabled:opacity-40";

async function loadRows(character: CharacterId): Promise<ChatRow[] | null> {
  const loaded = await apiFetch(`/api/v1/conversations/${character}/messages?limit=30`);
  if (!loaded.ok) return null;
  const body = (await loaded.json()) as {
    messages: (ChatRow & { mode?: string | null })[];
  };
  // Служебная реплика приветствия: пользователь её не писал.
  return body.messages
    .filter((row) => row.role === "assistant" || row.role === "user")
    .filter((row) => !(row.role === "user" && row.mode === "welcome"))
    .map(({ id, role, content }) => ({ id, role, content }));
}

export function ChatScreen() {
  const t = useTranslations("chat");
  const tarot = useTranslations("tarot");
  const { swap } = useVeil();
  const setCharacter = useAvatar((state) => state.setCharacter);
  const setAvatarState = useAvatar((state) => state.setState);
  const characterId = useAvatar((state) => state.characterId);
  const inputFocused = useUiStore((state) => state.inputFocused);
  const [rows, setRows] = useState<ChatRow[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryPhase>("closed");
  const [scene, setScene] = useState<Scene>("chat");
  const [keyboard, setKeyboard] = useState(0);
  const [ready, setReady] = useState(false);
  const welcomed = useRef(false);
  const lastRequest = useRef<{
    mode: ChatMode;
    message: string;
    payload?: Record<string, unknown>;
  } | null>(null);
  const interpreted = useRef<string | null>(null);
  const drawGeneration = useRef(0);
  const revealedRef = useRef<boolean[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [drawError, setDrawError] = useState(false);
  const [spreadView, setSpreadView] = useState<DrawnReading | null>(null);
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [shuffling, setShuffling] = useState(false);
  const [slowCards, setSlowCards] = useState(false);
  const [focus, setFocus] = useState<CardFocus | null>(null);
  const [dreaming, setDreaming] = useState(false);
  const [chartOffer, setChartOffer] = useState(false);
  const replyRef = useRef("");
  const queryClient = useQueryClient();
  const velas = useTranslations("velas");
  const wallet = useWallet();
  const refreshWallet = useRefreshWallet();
  const offerAccount = useAccountOffer();
  const [velasRefused, setVelasRefused] = useState(false);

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
      const loaded = await loadRows(useAvatar.getState().characterId);
      if (!cancelled && loaded) setRows(loaded);
      if (!cancelled) {
        setReady(true);
        const mode = new URLSearchParams(window.location.search).get("mode");
        if (mode === "dream" || mode === "tarot") {
          if (mode === "dream") setDreaming(true);
          else setScene("spread");
          window.history.replaceState(null, "", window.location.pathname);
          return;
        }
        const today = localDate(
          new Date(),
          Intl.DateTimeFormat().resolvedOptions().timeZone,
        );
        bumpActiveDays(today);
        try {
          if (window.localStorage.getItem(DAILY_SEEN_KEY) !== today) {
            window.localStorage.setItem(DAILY_SEEN_KEY, today);
            setScene("daily");
          }
        } catch {
          // Хранилище закрыто (приватный режим): послание доступно по кнопке.
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setCharacter]);

  const send = useCallback(
    async (
      mode: ChatMode,
      message: string,
      payload?: Record<string, unknown>,
      options?: { retry?: boolean },
    ) => {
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
      const userId = localId();
      const retried = options?.retry === true;
      setRows((current) => {
        // Повтор: прошлая реплика пользователя уже на экране, второй раз её не добавляем.
        const base = retried
          ? current.filter((row) => row.role !== "assistant" || row.content)
          : current;
        const user: ChatRow[] =
          mode === "welcome" || retried
            ? []
            : [{ id: userId, role: "user", content: text }];
        return [...base, ...user, { id: assistantId, role: "assistant", content: "" }];
      });
      if (!retried) setDraft("");
      const controller = new AbortController();
      // Velas не хватило: реплика не ушла, поэтому убираем её с экрана и возвращаем в поле ввода.
      const outOfVelas = () => {
        setRows((current) =>
          current.filter((row) => row.id !== assistantId && row.id !== userId),
        );
        if (mode === "general" || mode === "dream") setDraft(text);
        setAvatarState("idle");
        setVelasRefused(true);
        setScene("velas");
      };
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
            error?: { code?: string; message?: string };
          } | null;
          if (body?.error?.code === INSUFFICIENT_FUNDS) {
            outOfVelas();
            return;
          }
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
              const replaced = (event.data as { text?: string }).text ?? "";
              replyRef.current = replaced;
              setRows((current) =>
                current.map((row) =>
                  row.id === assistantId ? { ...row, content: replaced } : row,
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
              const notice = (event.data as { text?: string }).text ?? "";
              if (notice) {
                setRows((current) => [
                  ...current,
                  { id: localId(), role: "assistant", content: notice },
                ]);
              }
            }
            if (event.event === "error") {
              const code = (event.data as { code?: string }).code;
              if (code === INSUFFICIENT_FUNDS) outOfVelas();
              else setError(t("error"));
            }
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
      } catch (caught) {
        setError(caught instanceof Error && caught.message ? caught.message : t("error"));
        setAvatarState("idle");
      } finally {
        setBusy(false);
        setThinking(false);
        refreshWallet();
      }
    },
    [busy, characterId, refreshWallet, setAvatarState, t],
  );

  useEffect(() => {
    if (!ready || rows.length > 0 || welcomed.current) return;
    welcomed.current = true;
    void send("welcome", t("welcomeSeed"));
  }, [ready, rows.length, send, t]);

  const onDraft = (value: string) => {
    setDraft(value);
    if (!busy) setAvatarState(value.trim() ? "listening" : "idle");
  };

  const openHistory = () => {
    if (history === "closed") setHistory("open");
  };

  const closeHistory = () => {
    if (history !== "open") return;
    setHistory("closing");
    window.setTimeout(() => setHistory("closed"), SHEET_MS);
  };

  const beginDraw = async (spread: SpreadId, question: string) => {
    setDrawing(true);
    setDrawError(false);
    const response = await apiFetch("/api/v1/tarot/draw", {
      method: "POST",
      body: JSON.stringify({ spread, question: question || undefined }),
    });
    setDrawing(false);
    if (response.status === 402) {
      refreshWallet();
      setVelasRefused(true);
      setScene("velas");
      return;
    }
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
    const generation = drawGeneration.current + 1;
    drawGeneration.current = generation;
    setScene("chat");
    recordEngagement("spreads");
    track("tarot_drawn", { spread });
    setSpreadView(body);
    const closed = body.cards.map(() => false);
    revealedRef.current = closed;
    setRevealed(closed);
    setFocus(null);
    interpreted.current = null;
    setShuffling(true);
    setSlowCards(false);
    setAvatarState("shuffle");

    // Лица карт грузятся, пока персонаж тасует колоду; на медленной сети — ждём с подписью.
    const startedAt = Date.now();
    const slowTimer = window.setTimeout(() => {
      if (drawGeneration.current === generation) setSlowCards(true);
    }, SHUFFLE_MS + 400);
    await Promise.race([
      preloadFaces(body.cards.map((card) => card.cardId)),
      delay(CARDS_GIVE_UP_MS),
    ]);
    const rest = SHUFFLE_MS - (Date.now() - startedAt);
    if (rest > 0) await delay(rest);
    window.clearTimeout(slowTimer);
    if (drawGeneration.current !== generation) return;
    setSlowCards(false);
    setShuffling(false);
    setAvatarState("idle");
  };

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

  const switchCharacter = () => {
    if (busy || shuffling) return;
    const next: CharacterId = characterId === "luna" ? "dante" : "luna";
    track("character_selected", { character: next, source: "chat" });
    swap(() => {
      drawGeneration.current += 1;
      setCharacter(next);
      setRows([]);
      setSpreadView(null);
      setFocus(null);
      setError(null);
      setChartOffer(false);
      setDreaming(false);
      setScene("chat");
      setHistory("closed");
      welcomed.current = false;
      setReady(false);
      void loadRows(next).then((loaded) => {
        if (useAvatar.getState().characterId !== next) return;
        if (loaded) setRows(loaded);
        setReady(true);
      });
    });
    // Выбор запоминаем: в следующий раз чат откроется с тем же персонажем.
    void apiFetch("/api/v1/me", {
      method: "PATCH",
      body: JSON.stringify({ defaultCharacter: next }),
    }).then(async (response) => {
      if (response.ok) queryClient.setQueryData(["me"], await response.json());
    });
  };

  const openDaily = () => {
    if (scene === "daily") return;
    swap(() => setScene("daily"));
  };

  // С третьего дня после послания дня персонаж предлагает сохранить аккаунт.
  const closeDaily = () => {
    const today = localDate(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
    const due = offerAccount && bumpActiveDays(today) >= OFFER_ACTIVE_DAYS;
    setScene(due ? "account" : "chat");
  };

  const openVelas = () => {
    refreshWallet();
    setVelasRefused(false);
    setScene("velas");
  };

  const visibleRows = rows.filter((row) => row.content);
  const preview = visibleRows.slice(-3);
  const lastAssistant = [...preview].reverse().find((row) => row.role === "assistant");
  // Аккаунт сохранён или предложение отклонено: сцена сама уступает место чату.
  const accountScene = scene === "account" && offerAccount;
  const dimmed =
    history !== "closed" || scene === "daily" || scene === "velas" || accountScene;
  const name = characters[characterId].name;
  const other: CharacterId = characterId === "luna" ? "dante" : "luna";

  return (
    <div
      className={`relative overflow-hidden ${
        inputFocused
          ? "h-[calc(100dvh-env(safe-area-inset-bottom))]"
          : "h-[calc(100dvh-var(--nav-h)-env(safe-area-inset-bottom))]"
      }`}
    >
      <div
        className="absolute inset-0 transition-[transform,filter] duration-700 ease-[var(--ease-mystic)]"
        style={
          dimmed
            ? { transform: "scale(1.06)", filter: "blur(6px) brightness(0.45)" }
            : undefined
        }
      >
        <AvatarStage className="h-full w-full" />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background/85 via-background/30 to-transparent"
      />

      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 pt-[max(0.9rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="h-1.5 w-1.5 rounded-full bg-candle shadow-[0_0_10px_3px_rgba(243,181,98,0.55)]"
            style={{ animation: "candle-flicker 2.4s ease-in-out infinite" }}
          />
          <p className="text-gilded font-display text-lg tracking-[0.3em] uppercase">
            {name}
          </p>
        </div>
        <button
          type="button"
          onClick={switchCharacter}
          disabled={busy || shuffling}
          aria-label={t("switchTo", { name: characters[other].name })}
          className="ml-auto mr-2 flex h-11 items-center gap-2 rounded-full py-1 pr-3 pl-1 text-parchment/80 transition-opacity disabled:opacity-40"
        >
          <Portrait characterId={other} className="h-9 w-9" />
          <span className="font-display text-[0.6rem] tracking-[0.25em] uppercase">
            {characters[other].name}
          </span>
        </button>
        {wallet ? (
          <button
            type="button"
            aria-label={velas("open", { count: wallet.balance })}
            onClick={openVelas}
            className="surface mr-2 flex h-11 min-w-11 items-center justify-center gap-0.5 rounded-full pr-3 pl-2 text-candle tabular-nums"
          >
            <Icon name="candle" className="h-5 w-5" />
            <span className="text-[0.95rem]">{wallet.balance}</span>
          </button>
        ) : null}
        <button
          type="button"
          aria-label={t("daily")}
          onClick={openDaily}
          className="surface flex h-11 w-11 items-center justify-center rounded-full text-[#f1d99a]"
        >
          <Icon name="sun" className="h-6 w-6" />
        </button>
      </header>

      <section
        className="absolute inset-x-0 bottom-0 z-10 flex flex-col px-4 pt-20 pb-3"
        style={{
          bottom: keyboard,
          background:
            "linear-gradient(to top, #0e0b1f 0%, #0e0b1f 50%, rgba(14,11,31,0.78) 70%, rgba(14,11,31,0) 100%)",
        }}
      >
        {scene === "spread" ? (
          <SpreadPicker
            busy={drawing}
            error={drawError}
            onBack={() => setScene("chat")}
            onDraw={(spread, question) => {
              void beginDraw(spread, question);
            }}
          />
        ) : null}

        {scene === "velas" ? (
          <VelasScene
            characterId={characterId}
            refused={velasRefused}
            onDaily={openDaily}
            onClose={() => setScene("chat")}
          />
        ) : null}

        {scene === "daily" ? <DailyScene onClose={closeDaily} /> : null}

        {accountScene ? (
          <AccountScene
            characterId={characterId}
            reason="days"
            next="/chat"
            onClose={() => setScene("chat")}
          />
        ) : null}

        {scene === "chat" || (scene === "account" && !accountScene) ? (
          <div className="step-in flex flex-col">
            {shuffling ? (
              <div className="flex flex-col items-center pb-3">
                <div className="relative h-24 w-16" aria-hidden>
                  {[0, 1, 2].map((index) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={index}
                      src={cardBackUrl()}
                      alt=""
                      className="card-shuffle absolute inset-0 h-full w-full rounded-md object-cover shadow-[0_0_0_1px_rgba(201,162,75,0.5)]"
                      style={
                        {
                          "--i": index,
                          "--sx": `${(index - 1) * 14 + 8}px`,
                          "--sr": `${(index - 1) * 6 + 3}deg`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </div>
                <p
                  className="mt-3 font-serif text-lg text-parchment/80 italic"
                  role="status"
                >
                  {slowCards ? tarot("slow") : tarot("shuffling")}
                </p>
              </div>
            ) : null}
            {spreadView && !shuffling ? (
              <SpreadStrip
                cards={spreadView.cards}
                revealed={revealed}
                hint={revealed.every(Boolean) ? undefined : tarot("tapToOpen")}
                onReveal={revealCard}
                onOpen={(index, origin) => {
                  const card = spreadView.cards[index];
                  if (card) setFocus({ card, origin });
                }}
              />
            ) : null}
            {spreadView && !shuffling && !busy && revealed.every(Boolean) ? (
              <ShareButton
                className="flex justify-center"
                type="tarot"
                id={spreadView.readingId}
              />
            ) : null}

            <button
              type="button"
              onClick={openHistory}
              className="mx-auto mb-1 flex min-h-8 flex-col items-center gap-1 px-6 text-gold/70"
            >
              <span aria-hidden className="h-1 w-9 rounded-full bg-gold/35" />
              <span className="font-display text-[0.58rem] tracking-[0.35em] uppercase">
                {t("history")}
              </span>
            </button>
            <div
              className={`flex flex-col justify-end gap-2.5 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_42%)] ${
                spreadView ? "h-24" : "h-36"
              }`}
              onClick={openHistory}
              onTouchStart={(event) => {
                event.currentTarget.dataset.startY = String(
                  event.touches[0]?.clientY ?? 0,
                );
              }}
              onTouchEnd={(event) => {
                const start = Number(event.currentTarget.dataset.startY ?? 0);
                const end = event.changedTouches[0]?.clientY ?? start;
                if (start - end > 60) openHistory();
              }}
            >
              {preview.map((row) => (
                <PreviewLine key={row.id} row={row} latest={row === lastAssistant} />
              ))}
            </div>

            {thinking ? (
              <p className="flex items-center gap-2 pt-2 font-serif text-lg text-gold/90 italic">
                <span aria-hidden className="flex gap-1">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="shimmer h-1 w-1 rounded-full bg-gold"
                      style={{ animationDelay: `${dot * 200}ms` }}
                    />
                  ))}
                </span>
                {characterId === "dante" ? t("thinkingDante") : t("thinkingLuna")}
              </p>
            ) : null}
            {error ? (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl border border-bordeaux bg-bordeaux/45 py-1.5 pr-1.5 pl-4 text-sm text-parchment">
                <span>{error}</span>
                <button
                  type="button"
                  className="btn btn-ghost min-h-10 px-4 text-[0.65rem]"
                  onClick={() => {
                    const last = lastRequest.current;
                    if (last) {
                      void send(last.mode, last.message, last.payload, { retry: true });
                    }
                  }}
                >
                  {t("retry")}
                </button>
              </div>
            ) : null}

            <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-3 [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none]">
              {chartOffer ? (
                <VeilLink
                  href="/mapa"
                  className={`${chipClass} border-gold/70 bg-velvet/70 text-[#f1d99a]`}
                >
                  <Icon name="wheel" className="h-4.5 w-4.5" />
                  {t("openChart")}
                </VeilLink>
              ) : null}
              {actions.map((action) => {
                const active = action.mode === "dream" && dreaming;
                const className = `${chipClass} ${
                  active
                    ? "border-gold/80 bg-velvet text-[#f1d99a] shadow-[0_0_16px_-4px_rgba(201,162,75,0.6)]"
                    : "border-gold/20 bg-background/50 text-parchment/90"
                }`;
                const icon = (
                  <span className="text-gold">
                    <Icon name={action.icon} className="h-4.5 w-4.5" />
                  </span>
                );
                if (action.mode === "compatibility") {
                  return (
                    <VeilLink
                      key={action.mode}
                      href="/compat"
                      onClick={() =>
                        track("quick_action_tapped", { action: action.mode })
                      }
                      className={className}
                    >
                      {icon}
                      {t(action.label)}
                    </VeilLink>
                  );
                }
                return (
                  <button
                    key={action.mode}
                    type="button"
                    disabled={busy}
                    aria-pressed={action.mode === "dream" ? dreaming : undefined}
                    className={className}
                    onClick={() => {
                      track("quick_action_tapped", { action: action.mode });
                      if (action.mode === "tarot") {
                        setDrawError(false);
                        setScene("spread");
                        return;
                      }
                      if (action.mode === "dream") {
                        setDreaming((current) => !current);
                        return;
                      }
                      if (action.mode === "daily") {
                        openDaily();
                        return;
                      }
                      void send(action.mode, t(action.prompt));
                    }}
                  >
                    {icon}
                    {t(action.label)}
                  </button>
                );
              })}
            </div>

            <form
              className={`flex h-[3.4rem] items-center gap-2 rounded-full border pr-1.5 pl-4 transition-[border-color,box-shadow] duration-300 ${
                dreaming
                  ? "border-gold/60 bg-velvet/60 shadow-[0_0_24px_-8px_rgba(201,162,75,0.6)]"
                  : "border-gold/25 bg-background/70 focus-within:border-gold/55"
              }`}
              style={{ backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}
              onSubmit={(event) => {
                event.preventDefault();
                void send(dreaming ? "dream" : "general", draft);
              }}
            >
              {dreaming ? (
                <span className="glow-gold text-[#f1d99a]" aria-hidden="true">
                  <Icon name="moon" className="h-5 w-5" />
                </span>
              ) : null}
              <input
                value={draft}
                aria-label={dreaming ? t("dreamPlaceholder") : t("placeholder")}
                placeholder={dreaming ? t("dreamPlaceholder") : t("placeholder")}
                onChange={(event) => onDraft(event.target.value)}
                onFocus={() => setAvatarState("listening")}
                onBlur={() => {
                  if (!busy && !draft.trim()) setAvatarState("idle");
                }}
                className="h-full min-w-0 flex-1 bg-transparent font-serif text-[1.2rem] text-parchment outline-none placeholder:text-mist/60 placeholder:italic"
              />
              <button
                type="submit"
                aria-label={t("send")}
                disabled={busy || !draft.trim()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#2a1405] transition-[opacity,transform] duration-300 active:scale-95 disabled:opacity-30"
                style={{
                  background:
                    "radial-gradient(circle at 35% 30%, #f6e3a8, #c9a24b 60%, #8e6b2a)",
                  boxShadow: "0 0 18px -4px rgba(201,162,75,0.7)",
                }}
              >
                <Icon name="send" className="h-5 w-5" strokeWidth={2} />
              </button>
            </form>
          </div>
        ) : null}
      </section>

      {history !== "closed" ? (
        <HistorySheet
          rows={visibleRows}
          characterId={characterId}
          closing={history === "closing"}
          onClose={closeHistory}
        />
      ) : null}
      {focus ? <TarotLightbox focus={focus} onClose={() => setFocus(null)} /> : null}
    </div>
  );
}
