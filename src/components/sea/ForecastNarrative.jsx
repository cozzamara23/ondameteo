import { beaufortFull, dirLabel, fmt, kmh, seaRating, toneClass, waveLabel } from "@/lib/seaFormat";
import { useT } from "@/lib/i18n";

function Skeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[100, 96, 88, 94, 62].map((w, i) => (
        <div key={i} className="h-3.5 animate-pulse rounded-full bg-secondary" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

export default function ForecastNarrative({ current, narrative, loading, updatedAt, place }) {
  const { t } = useT();
  const rating = seaRating({ waveHeight: current?.waveHeight, windSpeed: current?.windSpeed });
  const bft = beaufortFull(current?.windSpeed);

  return (
    <section className="grid gap-6 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-5">
        <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-foreground">
          {t("fc.title")}
        </h2>
        <p className="mt-2 text-xs text-muted-foreground">
          {updatedAt ? `${t("fc.updated", { t: String(updatedAt).slice(11, 16) })} · ` : ""}
          {t("fc.sub", { place })}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${toneClass(rating.tone)}`}>
            {t("fc.travel", { label: rating.label })}
          </span>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs text-foreground/70">
            {waveLabel(current?.waveHeight)}
          </span>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs text-foreground/70">
            {t("stat.wind")} {fmt(kmh(current?.windSpeed), 0)} km/h {dirLabel(current?.windDirection)}
            {bft ? ` · ${bft}` : ""}
          </span>
        </div>
      </div>

      <div className="lg:col-span-7">
        {loading ? (
          <Skeleton />
        ) : (
          <p className="whitespace-pre-line font-display text-[clamp(1.15rem,1.8vw,1.6rem)] leading-relaxed text-foreground/85">
            {narrative}
          </p>
        )}
        <p className="mt-5 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">{t("fc.advice")} </span>
          {rating.advice}
        </p>
      </div>
    </section>
  );
}