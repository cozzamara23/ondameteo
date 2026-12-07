import WeatherIcon from "@/components/sea/WeatherIcon";
import { dateLabel, dayLabel, dirLabel, fmt, kmh, seaRating, toneClass, weatherInfo } from "@/lib/seaFormat";
import { useT } from "@/lib/i18n";

export default function DailyForecast({ daily = [] }) {
  const { t } = useT();
  const peak = Math.max(...daily.map((d) => Number(d.waveHeightMax) || 0), 1);

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-foreground">
          {t("wk.title")}
        </h2>
        <p className="text-xs text-muted-foreground">{t("wk.sub")}</p>
      </div>

      <div className="relative mt-6">
        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2 pr-10 no-scrollbar lg:grid lg:grid-cols-7 lg:gap-0 lg:overflow-visible lg:pb-0 lg:pr-0 lg:divide-x lg:divide-border">
          {daily.map((d, i) => {
            const info = weatherInfo(d.weatherCode);
            const h = Number(d.waveHeightMax) || 0;
            const travel = seaRating({ waveHeight: d.waveHeightMax, windSpeed: d.windMax });
            return (
              <div
                key={d.date}
                className={`min-w-[142px] snap-start p-4 lg:min-w-0 lg:px-4 ${
                  i === 0 ? "rounded-[20px] bg-sea-tint lg:rounded-none lg:bg-sea-tint" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-semibold text-foreground">{dayLabel(d.date)}</p>
                  <span className="text-[11px] text-muted-foreground tnum">{dateLabel(d.date)}</span>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <WeatherIcon icon={info.icon} className="h-5 w-5 shrink-0 text-accent" />
                  <span className="truncate text-[11px] text-muted-foreground">{info.label}</span>
                </div>

                <div className="mt-3 flex items-end gap-1">
                  <span className="font-display text-3xl font-semibold leading-none text-foreground tnum">{fmt(h, 1)}</span>
                  <span className="pb-0.5 font-body text-xs text-muted-foreground">m</span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-foreground/10">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.max(8, Math.round((h / peak) * 100))}%` }}
                  />
                </div>

                {travel.level != null ? (
                  <span
                    className={`mt-3 inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${toneClass(travel.tone)}`}
                    title={t("wk.travelTitle")}
                  >
                    {travel.label}
                  </span>
                ) : null}

                <dl className="mt-3 space-y-1 text-[11px] text-muted-foreground">
                  <div className="flex justify-between gap-2">
                    <dt>{t("stat.period")}</dt>
                    <dd className="text-foreground/80 tnum">{fmt(d.wavePeriodMax, 1)} s</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>{t("stat.wind")}</dt>
                    <dd className="text-foreground/80 tnum">
                      {fmt(kmh(d.windMax), 0)} km/h {d.windDirection != null ? dirLabel(d.windDirection) : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>{t("stat.air")}</dt>
                    <dd className="text-foreground/80 tnum">
                      {fmt(d.airMin, 0)}° / {fmt(d.airMax, 0)}°
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>{t("stat.water")}</dt>
                    <dd className="text-foreground/80 tnum">{fmt(d.waterMax, 0)}°</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
        {/* Sfumatura sul bordo: su telefono fa capire che la fila scorre di lato. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-background to-transparent lg:hidden"
        />
      </div>
    </section>
  );
}
