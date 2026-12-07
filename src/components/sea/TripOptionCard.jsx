import { AlertTriangle, Clock, Sailboat, Ship } from "lucide-react";
import { formatDuration, portById } from "@/lib/tripPlanner";

const TONE = {
  suspended: "border-destructive/30 bg-destructive/5",
  best: "border-accent/30 bg-sea-tint",
  plain: "border-border bg-card",
};

export default function TripOptionCard({ option, best }) {
  const Icon = option.means === "nave" ? Ship : Sailboat;
  const tone = option.suspended ? TONE.suspended : best ? TONE.best : TONE.plain;
  const frequency = option.legs[0]?.frequency;

  return (
    <article className={`rounded-[24px] border px-5 py-4 ${tone}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background/70">
            <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-tight text-foreground">
              {option.meansLabel}
            </p>
            <p className="text-xs text-muted-foreground">{option.operators.join(" · ")}</p>
          </div>
        </div>

        {option.suspended ? (
          <span className="rounded-full bg-destructive/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-destructive">
            Servizio sospeso
          </span>
        ) : best ? (
          <span className="rounded-full bg-accent px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-accent-foreground">
            Consigliato
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground">
        <span className="inline-flex items-center gap-1.5 tnum">
          <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          {formatDuration(option.totalMinutes)}
        </span>
        <span className="text-xs text-muted-foreground">{frequency}</span>
      </div>

      {option.legs.length > 1 ? (
        <ol className="mt-3 space-y-1 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          {option.legs.map((leg, index) => (
            <li key={`${leg.from}-${leg.to}-${index}`} className="flex items-baseline justify-between gap-2">
              <span className="truncate">
                {portById(leg.from)?.name} → {portById(leg.to)?.name}
              </span>
              <span className="shrink-0 tnum">
                {leg.operator} · {formatDuration(leg.minutes)}
              </span>
            </li>
          ))}
        </ol>
      ) : null}

      {option.alerts.length > 0 ? (
        <p className="mt-3 flex items-start gap-2 rounded-[16px] bg-background/70 px-3 py-2 text-xs text-foreground">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
          <span className="line-clamp-2">{option.alerts[0].headline}</span>
        </p>
      ) : null}
    </article>
  );
}