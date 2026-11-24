export type SseEvent = { kind: "data"; data: string } | { kind: "comment"; text: string };

/**
 * Разбирает буфер SSE. Незавершённая строка возвращается в rest,
 * чтобы следующий чанк мог её дописать.
 */
export function consumeSse(buffer: string): { events: SseEvent[]; rest: string } {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const rest = lines.pop() ?? "";
  const events: SseEvent[] = [];
  const dataLines: string[] = [];

  const flush = () => {
    if (dataLines.length === 0) return;
    events.push({ kind: "data", data: dataLines.join("\n") });
    dataLines.length = 0;
  };

  for (const line of lines) {
    if (line === "") {
      flush();
      continue;
    }
    if (line.startsWith(":")) {
      events.push({ kind: "comment", text: line.slice(1).trim() });
      continue;
    }
    if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).replace(/^ /, ""));
    }
  }

  const pending =
    dataLines.length > 0
      ? `${dataLines.map((line) => `data: ${line}`).join("\n")}\n`
      : "";
  return { events, rest: pending + rest };
}
