"use client";

import type { CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
import { SectionTitle } from "@/components/ui/section-title";
import { apiFetch } from "@/lib/api/browser";

type Fact = { id: string; key: string; value: string; priority: number };

async function loadFacts(): Promise<Fact[]> {
  const response = await apiFetch("/api/v1/memory");
  if (!response.ok) throw new Error(String(response.status));
  const body = (await response.json()) as { facts: Fact[] };
  return body.facts;
}

export function MemoryPanel() {
  const t = useTranslations("profile");
  const queryClient = useQueryClient();
  const facts = useQuery({ queryKey: ["memory"], queryFn: loadFacts });

  const remove = useMutation({
    mutationFn: async (id: string | null) => {
      const response = await apiFetch(id ? `/api/v1/memory/${id}` : "/api/v1/memory", {
        method: "DELETE",
      });
      if (!response.ok) throw new Error(String(response.status));
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["memory"] });
    },
  });

  return (
    <section className="mt-9">
      <SectionTitle>{t("memoryTitle")}</SectionTitle>
      <p className="mt-2 font-serif text-lg leading-snug text-parchment/70 italic">
        {t("memoryLead")}
      </p>
      {facts.data && facts.data.length === 0 ? (
        <p className="mt-4 text-sm text-mist">{t("memoryEmpty")}</p>
      ) : null}
      {facts.data && facts.data.length > 0 ? (
        <ul className="surface mt-4 overflow-hidden rounded-3xl">
          {facts.data.map((fact, index) => (
            <li
              key={fact.id}
              className="rise-in flex items-center gap-3 border-b border-gold/10 py-1.5 pr-1.5 pl-4 last:border-0"
              style={{ "--i": index } as CSSProperties}
            >
              <span aria-hidden className="h-1.5 w-1.5 shrink-0 rotate-45 bg-gold/60" />
              <span className="flex-1 text-[0.95rem] leading-snug text-parchment/90">
                {fact.value}
              </span>
              <button
                type="button"
                aria-label={t("memoryDelete")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-mist transition-colors hover:text-parchment"
                onClick={() => remove.mutate(fact.id)}
              >
                <Icon name="close" className="h-4.5 w-4.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {facts.data && facts.data.length > 0 ? (
        <button
          type="button"
          className="btn btn-ghost mt-4 min-h-11 text-[0.68rem]"
          onClick={() => remove.mutate(null)}
        >
          {t("memoryDeleteAll")}
        </button>
      ) : null}
    </section>
  );
}
