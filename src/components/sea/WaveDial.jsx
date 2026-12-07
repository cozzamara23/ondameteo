import { dirLabel } from "@/lib/seaFormat";
import { useT } from "@/lib/i18n";

const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

export default function WaveDial({ direction = 0, size = 200, caption, wind = null }) {
  const { t } = useT();
  const deg = Number(direction) || 0;
  const label = caption || t("dial.caption");

  return (
    <div className="flex flex-col items-center gap-3">
      <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={`${label}: ${dirLabel(deg)}`}>
        <circle cx="100" cy="100" r="92" fill="hsl(var(--sea-tint))" opacity="0.55" />
        <circle cx="100" cy="100" r="92" fill="none" stroke="hsl(var(--foreground) / 0.12)" strokeWidth="1" />
        {TICKS.map((tick) => (
          <line
            key={tick}
            x1="100"
            y1="12"
            x2="100"
            y2="19"
            stroke="hsl(var(--foreground) / 0.22)"
            strokeWidth="1.5"
            transform={`rotate(${tick} 100 100)`}
          />
        ))}
        <text x="100" y="42" textAnchor="middle" fontSize="9" fill="hsl(var(--muted-foreground))">{dirLabel(0)}</text>
        <text x="158" y="104" textAnchor="middle" fontSize="9" fill="hsl(var(--muted-foreground))">{dirLabel(90)}</text>
        <text x="100" y="166" textAnchor="middle" fontSize="9" fill="hsl(var(--muted-foreground))">{dirLabel(180)}</text>
        <text x="42" y="104" textAnchor="middle" fontSize="9" fill="hsl(var(--muted-foreground))">{dirLabel(270)}</text>
        <g transform={`rotate(${deg} 100 100)`}>
          <line x1="100" y1="100" x2="100" y2="56" stroke="hsl(var(--foreground))" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M100 36 L110 60 L100 54 L90 60 Z" fill="hsl(var(--primary))" />
        </g>
        <circle cx="100" cy="100" r="5" fill="hsl(var(--foreground))" />
        <text x="100" y="130" textAnchor="middle" fontSize="22" fontWeight="600" fill="hsl(var(--foreground))">
          {dirLabel(deg)}
        </text>
        <text x="100" y="146" textAnchor="middle" fontSize="10" fill="hsl(var(--muted-foreground))">
          {Math.round(deg)}°
        </text>
      </svg>
      <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</span>
      {wind ? (
        <span className="font-display text-base font-semibold leading-none text-foreground">
          {t("stat.wind")} <span className="text-accent">{wind}</span>
        </span>
      ) : null}
    </div>
  );
}
