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

// Divide un paragrafo in frasi (punto seguito da maiuscola).
function sentences(text) {
  return String(text || "")
    .split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Ý])/)
    .map((x) => x.trim())
    .filter(Boolean);
}

// Il testo arriva in 1-3 paragrafi: adesso, prossime 24 ore, prossimi giorni.
// Lo mostro a blocchi con un titolo, e i prossimi giorni come elenco.
function NarrativeBlocks({ text, t }) {
  const paras = String(text || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (paras.length <= 1) {
    return <p className="text-base leading-relaxed text-foreground/85 sm:text-lg">{paras[0] || ""}</p>;
  }
  const titles = paras.length >= 3 ? ["fc.h.now", "fc.h.next", "fc.h.days"] : ["fc.h.now", "fc.h.days"];
  const lastSentences = sentences(paras[paras.length - 1]);
  const note = lastSentences.length > 1 ? lastSentences[lastSentences.length - 1] : null;
  const dayItems = note ? lastSentences.slice(0, -1) : lastSentences;

  return (
    <div className="space-y-5">
      {paras.map((p, i) => {
        const isLast = i === paras.length - 1;
        return (
          <div key={i}>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">{t(titles[i] || "fc.h.days")}</h3>
            {isLast ? (
              <ul className="mt-2 space-y-1.5">
                {dayItems.map((s, k) => (
                  <li key={k} className="flex gap-2.5 text-base leading-relaxed text-foreground/85 sm:text-lg">
                    <span className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={`mt-1.5 leading-relaxed text-foreground/85 ${i === 0 ? "font-display text-[clamp(1.15rem,1.8vw,1.45rem)]" : "text-base sm:text-lg"}`}>
                {p}
              </p>
            )}
          </div>
        );
      })}
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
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
          <NarrativeBlocks text={narrative} t={t} />
        )}
        <p className="mt-5 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">{t("fc.advice")} </span>
          {rating.advice}
        </p>
      </div>
    </section>
  );
}