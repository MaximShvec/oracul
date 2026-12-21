// Плашка закрывает английскую подпись скана (полоса около 89–99% высоты карты).
// У перевёрнутой карты подпись оказывается сверху, а надпись на плашке остаётся прямой.
export function CardPlate({ name, reversed }: { name?: string; reversed: boolean }) {
  return (
    <span aria-hidden="true" className={`card-plate ${reversed ? "card-plate-top" : ""}`}>
      {name ? (
        <span
          className="text-gilded px-[6%] font-display"
          style={{ fontSize: `${Math.min(8.2, 118 / name.length)}cqw` }}
        >
          {name}
        </span>
      ) : (
        <span className="card-plate-ornament">
          <span />
          <span />
          <span />
        </span>
      )}
    </span>
  );
}
