import WaveDial from "@/components/sea/WaveDial";
import { beaufort, beaufortLabel, dirLabel, douglas, douglasLabel, fmt, kmh, seaRating, toneClass, windName } from "@/lib/seaFormat";
import { tx } from "@/lib/i18n-extra";
import { useT } from "@/lib/i18n";

function Stat({ label, value, unit, small = false }) {
  return (
    <div className="sm:px-6 sm:first:pl-0">
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p
        className={`mt-1.5 font-display font-semibold leading-tight text-foreground ${
          small ? "text-lg" : "text-2xl leading-none tnum"
        }`}
      >
        {value}
        {unit ? <span className="ml-1 font-body text-sm font-medium text-muted-foreground">{unit}</span> : null}
      </p>
    </div>
  );
}

export default function HeroWave({ current }) {
  const { t, lang } = useT();
  const seaForce = douglas(current?.waveHeight);
  const rating = seaRating({ waveHeight: current?.waveHeight, windSpeed: current?.windSpeed });
  const bft = beaufortLabel(current?.windSpeed);
  const bftNum = beaufort(current?.windSpeed);

  return (
    <section className="rounded-[2rem] bg-card p-6 soft-shadow sm:p-10">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{t("wave.height")}</p>
          <div className="mt-2 flex items-start gap-2">
            <span className="font-display text-[clamp(5rem,15vw,10rem)] font-semibold leading-[0.82] tracking-[-0.04em] text-foreground tnum">
              {fmt(current?.waveHeight, 1)}
            </span>
            <span className="mt-3 font-body text-xl font-medium text-muted-foreground">m</span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${toneClass(rating.tone)}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
              {rating.label}
            </span>
            <span className="text-sm text-muted-foreground">
              {t("wave.swellLine", {
                h: fmt(current?.swellHeight, 1),
                p: fmt(current?.swellPeriod, 1),
                d: dirLabel(current?.swellDirection),
              })}
            </span>
          </div>

          <p className="mt-4 max-w-lg font-display text-lg italic leading-snug text-foreground/75">{rating.advice}</p>
        </div>

        <div className="flex flex-col items-center gap-3 lg:col-span-5 lg:items-end">
          <WaveDial direction={current?.waveDirection} size={200} wind={windName(current?.windDirection)} />
          {/* Stato del mare con la scala Douglas, più facile da capire dei soli metri. */}
          {seaForce != null ? (
            <div className="w-[200px] rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-center">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{tx("sea.state", null, lang)}</p>
              <p className="mt-1 font-display text-lg font-semibold leading-tight text-foreground">
                {tx("sea.force", { n: seaForce }, lang)} · {douglasLabel(current?.waveHeight)}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{tx("sea.scale", null, lang)}</p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-y-6 border-t border-border pt-6 sm:grid-cols-4 sm:divide-x sm:divide-border">
        <Stat label={t("stat.period")} value={fmt(current?.wavePeriod, 1)} unit="s" />
        <Stat label={t("stat.wind")} value={fmt(kmh(current?.windSpeed), 0)} unit="km/h" />
        <Stat
          label={t("stat.force")}
          value={bft || "—"}
          unit={bftNum != null ? `(Bft ${bftNum})` : undefined}
          small
        />
        <Stat label={t("stat.water")} value={fmt(current?.waterTemp, 1)} unit="°C" />
      </div>
    </section>
  );
}