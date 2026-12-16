// Freccia della direzione dell'onda: punta verso dove l'onda va (come su Windfinder),
// l'etichetta dice da dove arriva ("da NO").
export default function WaveArrow({ direction, size = 18, className = "" }) {
  const deg = Number(direction);
  if (direction == null || !Number.isFinite(deg)) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
      <g transform={`rotate(${deg + 180} 12 12)`}>
        <path d="M12 3 L18 14 L13 12 L13 21 L11 21 L11 12 L6 14 Z" fill="currentColor" />
      </g>
    </svg>
  );
}

// Direzione media di più valori in gradi (media vettoriale, così 350° e 10° danno 0°).
export function meanDirection(values) {
  let x = 0;
  let y = 0;
  let n = 0;
  values.forEach((v) => {
    const d = Number(v);
    if (v == null || !Number.isFinite(d)) return;
    x += Math.cos((d * Math.PI) / 180);
    y += Math.sin((d * Math.PI) / 180);
    n += 1;
  });
  if (!n || (Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9)) return null;
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
