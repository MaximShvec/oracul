export const shareTypes = ["tarot", "natal", "compat", "daily"] as const;
export type ShareType = (typeof shareTypes)[number];

export type ShareCardCard = { src: string | null; label: string };

export type ShareCardProps = {
  background: string | null;
  title: string;
  subtitle: string | null;
  footer: string;
  quote: string | null;
  body:
    | { kind: "cards"; cards: ShareCardCard[] }
    | { kind: "rows"; rows: { label: string; value: string }[] }
    | { kind: "score"; score: number; names: string; detail: string | null }
    | { kind: "sign"; sign: string };
};
