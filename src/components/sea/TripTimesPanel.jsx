import { ArrowUpRight, Clock, RefreshCw, Ship } from "lucide-react";
import { getTripTimes } from "@/lib/tripTimes";

export default function TripTimesPanel({ fromId, toId, onShowReturn }) {
  const data = getTripTimes(fromId, toId);
  if (!data) return null;

  return (
    <section className="mt-6 rounded-[24px] border border-border bg-background px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Partenze reali
          </p>
          <h3 className="mt-0.5 font-display text-lg font-semibold leading-tight text-foreground">
            {data.from} → {data.to}
          </h3>
        </div>
        <button
          type="button"
          onClick={onShowReturn}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground transition hover:bg-secondary"
        >
          <RefreshCw className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Orari di ritorno
        </button>
      </div>

      <div className="mt-4 space-y-4">
        {data.operators.map((entry) => (
          <div key={entry.operator}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                {entry.means} · {entry.operator}
              </p>
              <a
                href={entry.url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
              >
                Verifica
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            {entry.times ? (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {entry.times.map((time) => (
                  <li
                    key={time}
                    className="rounded-full bg-secondary/70 px-2.5 py-1 text-xs font-semibold text-foreground tnum"
                  >
                    {time}
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="mt-2 divide-y divide-border/70">
                {entry.runs.map((run) => (
                  <li
                    key={`${run.time}-${run.days}`}
                    className="flex items-baseline justify-between gap-3 py-1.5"
                  >
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground tnum">
                      <Clock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                      {run.time}
                    </span>
                    <span className="text-right text-[11px] text-muted-foreground">{run.days}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <p className="mt-4 flex items-start gap-1.5 text-[11px] text-muted-foreground">
        <Ship className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
        Orari ufficiali in vigore dal {data.validFrom}: possono variare, controlla sempre con l'operatore.
      </p>
    </section>
  );
}