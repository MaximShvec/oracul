"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SmokeVeil, smokeTextures, type VeilPhase } from "./smoke";

const COVER_MS = 600;
const REVEAL_MS = 1450;
// Если новая страница так и не отрисовалась, завеса всё равно уходит.
const STUCK_MS = 6000;

type Veil = {
  /** Переход на другой раздел через дым. */
  navigate: (href: string) => void;
  /** Смена сцены внутри экрана: change вызывается, когда экран закрыт дымом. */
  swap: (change: () => void) => void;
};

const VeilContext = createContext<Veil>({
  navigate: () => undefined,
  swap: (change) => change(),
});

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function VeilProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<VeilPhase>("idle");
  const pending = useRef<string | null>(null);
  const covered = useRef(false);
  const timers = useRef<number[]>([]);

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const clear = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      for (const src of smokeTextures) new Image().src = src;
    }, 1200);
    return () => {
      window.clearTimeout(id);
      clear();
    };
  }, [clear]);

  const reveal = useCallback(() => {
    if (!covered.current || pending.current !== null) return;
    covered.current = false;
    clear();
    // Два кадра: новая сцена успевает отрисоваться под завесой.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setPhase("reveal");
        later(REVEAL_MS, () => setPhase("idle"));
      }),
    );
  }, [clear, later]);

  useEffect(() => {
    if (pending.current !== null && pathname === pending.current) {
      pending.current = null;
      reveal();
    }
  }, [pathname, reveal]);

  const navigate = useCallback(
    (href: string) => {
      const target = new URL(href, window.location.href).pathname;
      if (target === window.location.pathname) return;
      if (reducedMotion()) {
        router.push(href);
        return;
      }
      clear();
      pending.current = target;
      covered.current = false;
      setPhase("cover");
      later(COVER_MS, () => {
        covered.current = true;
        router.push(href);
      });
      later(STUCK_MS, () => {
        pending.current = null;
        covered.current = true;
        reveal();
      });
    },
    [clear, later, reveal, router],
  );

  const swap = useCallback(
    (change: () => void) => {
      if (reducedMotion()) {
        change();
        return;
      }
      clear();
      pending.current = null;
      covered.current = false;
      setPhase("cover");
      later(COVER_MS, () => {
        change();
        covered.current = true;
        reveal();
      });
    },
    [clear, later, reveal],
  );

  const value = useMemo(() => ({ navigate, swap }), [navigate, swap]);

  return (
    <VeilContext value={value}>
      {children}
      <SmokeVeil phase={phase} />
    </VeilContext>
  );
}

export function useVeil(): Veil {
  return useContext(VeilContext);
}

/** Ссылка внутри приложения, переход по которой идёт через дымную завесу. */
export function VeilLink({
  href,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const { navigate } = useVeil();
  return (
    <Link
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        navigate(href);
      }}
    />
  );
}
