import type { ReactElement } from "react";
import type { ShareCardCard, ShareCardProps } from "./types";

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;

const GOLD = "#C9A24B";
const CANDLE = "#F3B562";
const NIGHT = "#0E0B1F";

function Cards({ cards }: { cards: ShareCardCard[] }) {
  const perRow = cards.length > 5 ? 5 : cards.length;
  const gap = 24;
  const cardW = Math.min(
    520,
    Math.floor((CARD_WIDTH - 160 - gap * (perRow - 1)) / perRow),
  );
  const cardH = Math.round((cardW * 1050) / 600);
  const rows: ShareCardCard[][] = [];
  for (let index = 0; index < cards.length; index += perRow) {
    rows.push(cards.slice(index, index + perRow));
  }
  const labelSize = perRow === 1 ? 44 : perRow <= 3 ? 34 : 26;
  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}
    >
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} style={{ display: "flex", gap }}>
          {row.map((card, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: cardW,
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: cardW,
                  height: cardH,
                  borderRadius: 16,
                  border: `3px solid ${GOLD}`,
                  backgroundColor: "#2A1745",
                  overflow: "hidden",
                }}
              >
                {card.src ? (
                  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- satori, не DOM
                  <img
                    src={card.src}
                    width={cardW}
                    height={cardH}
                    style={{ width: cardW, height: cardH }}
                  />
                ) : null}
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: 14,
                  fontFamily: "Cormorant",
                  fontSize: labelSize,
                  color: CANDLE,
                  textAlign: "center",
                  justifyContent: "center",
                }}
              >
                {card.label}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Rows({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 800 }}>
      {rows.map((row) => (
        <div
          key={row.label}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "26px 40px",
            borderRadius: 24,
            border: `2px solid ${GOLD}`,
            backgroundColor: "rgba(42,23,69,0.72)",
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "Cormorant",
              fontSize: 44,
              color: CANDLE,
            }}
          >
            {row.label}
          </div>
          <div
            style={{ display: "flex", fontFamily: "Cinzel", fontSize: 54, color: GOLD }}
          >
            {row.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function Score({
  score,
  names,
  detail,
}: {
  score: number;
  names: string;
  detail: string | null;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          fontFamily: "Cinzel",
          fontSize: 340,
          color: GOLD,
          lineHeight: 1,
        }}
      >
        {`${score}%`}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 24,
          fontFamily: "Cinzel",
          fontSize: 50,
          color: CANDLE,
          textAlign: "center",
          justifyContent: "center",
        }}
      >
        {names}
      </div>
      {detail ? (
        <div
          style={{
            display: "flex",
            marginTop: 20,
            fontFamily: "Cormorant",
            fontSize: 40,
            color: CANDLE,
            textAlign: "center",
            justifyContent: "center",
          }}
        >
          {detail}
        </div>
      ) : null}
    </div>
  );
}

function Sign({ sign }: { sign: string }) {
  return (
    <div
      style={{
        display: "flex",
        padding: "28px 70px",
        borderRadius: 999,
        border: `3px solid ${GOLD}`,
        backgroundColor: "rgba(42,23,69,0.72)",
        fontFamily: "Cinzel",
        fontSize: 72,
        color: GOLD,
      }}
    >
      {sign}
    </div>
  );
}

export function ShareCard(props: ShareCardProps): ReactElement {
  const { body } = props;
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        backgroundColor: NIGHT,
      }}
    >
      {props.background ? (
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- satori, не DOM
        <img
          src={props.background}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: CARD_WIDTH,
            height: CARD_HEIGHT,
            objectFit: "cover",
          }}
        />
      ) : null}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          backgroundImage:
            "linear-gradient(180deg, rgba(14,11,31,0.78) 0%, rgba(14,11,31,0.72) 45%, rgba(14,11,31,0.94) 100%)",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          padding: "230px 80px 200px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontFamily: "Cinzel",
            fontSize: 38,
            letterSpacing: 14,
            color: GOLD,
          }}
        >
          ORACUL
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 36,
            fontFamily: "Cinzel",
            fontSize: 78,
            color: GOLD,
            textAlign: "center",
            justifyContent: "center",
          }}
        >
          {props.title}
        </div>
        {props.subtitle ? (
          <div
            style={{
              display: "flex",
              marginTop: 14,
              fontFamily: "Cormorant",
              fontSize: 44,
              color: CANDLE,
              textAlign: "center",
              justifyContent: "center",
            }}
          >
            {props.subtitle}
          </div>
        ) : null}
        <div
          style={{
            display: "flex",
            flex: 1,
            width: "100%",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {body.kind === "cards" ? <Cards cards={body.cards} /> : null}
          {body.kind === "rows" ? <Rows rows={body.rows} /> : null}
          {body.kind === "score" ? (
            <Score score={body.score} names={body.names} detail={body.detail} />
          ) : null}
          {body.kind === "sign" ? <Sign sign={body.sign} /> : null}
        </div>
        {props.quote ? (
          <div
            style={{
              display: "flex",
              maxWidth: 900,
              fontFamily: "Cormorant",
              fontSize: 50,
              lineHeight: 1.25,
              color: "#F4EBDD",
              textAlign: "center",
              justifyContent: "center",
              lineClamp: 4,
            }}
          >
            {`“${props.quote}”`}
          </div>
        ) : null}
        <div
          style={{
            display: "flex",
            marginTop: 54,
            fontFamily: "Cinzel",
            fontSize: 36,
            letterSpacing: 2,
            color: GOLD,
          }}
        >
          {props.footer}
        </div>
      </div>
    </div>
  );
}
