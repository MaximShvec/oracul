import { Portrait } from "@/components/ui/portrait";
import type { CharacterId } from "@/lib/shared";
import { plainReply } from "@/lib/shared/text";

export type ChatRow = { id: string; role: "user" | "assistant"; content: string };

/** Реплика в коротком превью над полем ввода. */
export function PreviewLine({ row, latest }: { row: ChatRow; latest: boolean }) {
  if (row.role === "user") {
    return (
      <p className="ml-auto max-w-[85%] text-right text-[0.95rem] leading-snug text-mist">
        {row.content}
      </p>
    );
  }
  return (
    <p
      className={`font-serif text-[1.3rem] leading-snug whitespace-pre-line transition-opacity duration-500 ${
        latest ? "text-parchment" : "text-parchment/55"
      }`}
    >
      {plainReply(row.content)}
    </p>
  );
}

/** Полная история: реплики персонажа с медальоном в начале каждой серии. */
export function HistoryLines({
  rows,
  characterId,
}: {
  rows: ChatRow[];
  characterId: CharacterId;
}) {
  return rows.map((row, index) => {
    if (row.role === "user") {
      return (
        <div key={row.id} className="flex justify-end">
          <p className="max-w-[82%] rounded-2xl rounded-br-md border border-gold/20 bg-velvet/45 px-4 py-2.5 text-[0.95rem] leading-snug whitespace-pre-line text-parchment/90">
            {row.content}
          </p>
        </div>
      );
    }
    const first = rows[index - 1]?.role !== "assistant";
    return (
      <div key={row.id} className="flex gap-3">
        {first ? (
          <Portrait characterId={characterId} className="mt-1 h-8 w-8" />
        ) : (
          <span className="w-8 shrink-0" />
        )}
        <p className="flex-1 font-serif text-[1.25rem] leading-snug whitespace-pre-line text-parchment">
          {plainReply(row.content)}
        </p>
      </div>
    );
  });
}
