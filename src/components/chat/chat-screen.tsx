"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AvatarStage, useAvatar } from "@/components/avatar";
import { apiFetch, readSse } from "@/lib/api/browser";
type ChatMode =
  "welcome" | "general" | "tarot" | "dream" | "natal" | "compatibility" | "daily";

type Row = { id: string; role: "user" | "assistant"; content: string };

// crypto.randomUUID есть только в защищённом контексте (HTTPS, localhost); по http с LAN его нет.
let localSeq = 0;
function localId(): string {
  localSeq += 1;
  return `local-${Date.now().toString(36)}-${localSeq}`;
}

const actions: {
  mode: ChatMode;
  label: "drawCards" | "dream" | "chart" | "compat" | "daily";
  prompt:
    "drawCardsPrompt" | "dreamPrompt" | "chartPrompt" | "compatPrompt" | "dailyPrompt";
}[] = [
  { mode: "tarot", label: "drawCards", prompt: "drawCardsPrompt" },
  { mode: "dream", label: "dream", prompt: "dreamPrompt" },
  { mode: "natal", label: "chart", prompt: "chartPrompt" },
  { mode: "compatibility", label: "compat", prompt: "compatPrompt" },
  { mode: "daily", label: "daily", prompt: "dailyPrompt" },
];

export function ChatScreen() {
  const t = useTranslations("chat");
  const setCharacter = useAvatar((state) => state.setCharacter);
  const setAvatarState = useAvatar((state) => state.setState);
  const characterId = useAvatar((state) => state.characterId);
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [keyboard, setKeyboard] = useState(0);
  const [ready, setReady] = useState(false);
  const welcomed = useRef(false);
  const lastRequest = useRef<{ mode: ChatMode; message: string } | null>(null);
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
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [setCharacter]);

  const send = useCallback(
    async (mode: ChatMode, message: string) => {
      const text = message.trim();
      if (!text || busy) return;
      lastRequest.current = { mode, message: text };
      setError(null);
      setBusy(true);
      setThinking(true);
      setAvatarState("thinking");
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
          body: JSON.stringify({ characterId, mode, message: text }),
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
            if (event.event === "done") setAvatarState("idle");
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

  const panel = (expanded: boolean) => (
    <div
      ref={expanded ? scroller : undefined}
      className={
        expanded
          ? "flex-1 space-y-3 overflow-y-auto"
          : "max-h-36 space-y-2 overflow-hidden"
      }
    >
      {rows.map((row) => (
        <p
          key={row.id}
          className={
            row.role === "user"
              ? "text-right font-serif text-candle"
              : "font-serif text-gold"
          }
        >
          {row.content}
        </p>
      ))}
    </div>
  );

  return (
    <div className="flex h-dvh flex-col" style={{ paddingBottom: keyboard }}>
      <AvatarStage className="min-h-0 flex-[2]" />
      <section className="relative flex min-h-0 flex-1 flex-col bg-gradient-to-t from-background via-background/95 to-transparent px-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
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
                if (last) void send(last.mode, last.message);
              }}
            >
              {t("retry")}
            </button>
          </div>
        ) : null}
        <button
          type="button"
          className="self-start py-1 text-xs tracking-wide text-gold/80"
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
            if (start - end > 40) setHistoryOpen(true);
          }}
        >
          {panel(false)}
        </div>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
          {actions.map((action) => (
            <button
              key={action.mode}
              type="button"
              disabled={busy}
              className="min-h-11 shrink-0 rounded-full border border-gold/30 px-4 text-sm text-candle disabled:opacity-40"
              onClick={() => void send(action.mode, t(action.prompt))}
            >
              {t(action.label)}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void send("general", draft);
          }}
        >
          <input
            value={draft}
            placeholder={t("placeholder")}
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
      {historyOpen ? (
        <div className="absolute inset-0 z-30 flex flex-col bg-background/95 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <button
            type="button"
            className="min-h-11 self-end text-gold"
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
