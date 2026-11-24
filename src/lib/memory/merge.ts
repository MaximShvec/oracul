export const MEMORY_LIMIT = 40;

export type MemoryFact = {
  key: string;
  value: string;
  priority: number;
  updatedAt: number;
};

/** Обновляет факты по key и оставляет не больше 40: сначала низкий priority, потом старые. */
export function mergeFacts(existing: MemoryFact[], incoming: MemoryFact[]): MemoryFact[] {
  const byKey = new Map(existing.map((fact) => [fact.key, fact]));
  for (const fact of incoming) {
    byKey.set(fact.key, fact);
  }
  const all = [...byKey.values()];
  if (all.length <= MEMORY_LIMIT) return all;
  const ranked = [...all].sort(
    (left, right) => right.priority - left.priority || right.updatedAt - left.updatedAt,
  );
  return ranked.slice(0, MEMORY_LIMIT);
}
