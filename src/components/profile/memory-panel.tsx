"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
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
    <section className="mt-8">
      <h2 className="font-display text-2xl text-gold">{t("memoryTitle")}</h2>
      <p className="mt-2 font-serif text-candle">{t("memoryLead")}</p>
      {facts.data && facts.data.length === 0 ? (
        <p className="mt-4 text-sm text-gold/70">{t("memoryEmpty")}</p>
      ) : null}
      <ul className="mt-4 space-y-2">
        {facts.data?.map((fact) => (
          <li
            key={fact.id}
            className="flex items-center gap-3 rounded-control border border-gold/20 px-3 py-2"
          >
            <span className="flex-1 text-candle">{fact.value}</span>
            <button
              type="button"
              className="min-h-11 rounded-full border border-gold/30 px-3 text-sm text-gold"
              onClick={() => remove.mutate(fact.id)}
            >
              {t("memoryDelete")}
            </button>
          </li>
        ))}
      </ul>
      {facts.data && facts.data.length > 0 ? (
        <button
          type="button"
          className="mt-4 min-h-11 rounded-full border border-gold/40 px-4 text-gold"
          onClick={() => remove.mutate(null)}
        >
          {t("memoryDeleteAll")}
        </button>
      ) : null}
    </section>
  );
}
