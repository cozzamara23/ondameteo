import WeatherIcon from "@/components/sea/WeatherIcon";
import WaveArrow, { meanDirection } from "@/components/sea/WaveArrow";
import { dateLabel, dayLabel, dirLabel, fmt, weatherInfo } from "@/lib/seaFormat";
import { localeOf, useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";

export default function OpenMeteoComparison({ data, report }) {
  const { lang } = useT();
  const x = (k, v) => tx(k, v, lang);
  const hourly = data?.hourly || {};
  const times = hourly.time || [];
  const waves = hourly.wave_height || [];
  const periods = hourly.wave_period || [];
  const directions = hourly.wave_direction || [];
  const waveDays = new Map();

  times.forEach((time, index) => {
    const date = String(time).slice(0, 10);
    if (!waveDays.has(date)) waveDays.set(date, { max: null, period: null, dirs: [] });
    const day = waveDays.get(date);
    day.dirs.push(directions[index]);
    const height = waves[index];
    if (height != null && Number.isFinite(Number(height)) && (day.max == null || Number(height) > day.max)) {
      day.max = Number(height);
      day.period = periods[index] ?? null;
    }
  });

  const weather = data?.weatherDaily || {};
  const copernicus = new Map((report?.daily || []).map((day) => [day.date, day]));
  const days = (weather.time || []).slice(0, 7).map((date, index) => {
    const wave = waveDays.get(date) || {};
    return {
      date,
      info: weatherInfo(weather.weather_code?.[index]),
      rain: weather.precipitation_sum?.[index],
      probability: weather.precipitation_probability_max?.[index],
      sunshine: weather.sunshine_duration?.[index],
      clouds: weather.cloud_cover_mean?.[index],
      wind: weather.wind_speed_10m_max?.[index],
      gusts: weather.wind_gusts_10m_max?.[index],
      direction: weather.wind_direction_10m_dominant?.[index],
      wave: wave.max,
      period: wave.period,
      waveDir: wave.dirs ? meanDirection(wave.dirs) : null,
      copernicus: copernicus.get(date)?.waveHeightMax,
    };
  });

  const updated = data?.fetchedAt
    ? new Date(data.fetchedAt).toLocaleString(localeOf(lang), { dateStyle: "short", timeStyle: "short" })
    : null;
  const maxWave = Math.max(...days.map((day) => Number(day.wave) || 0), 0.5);

  return (
    <section className="rounded-[2rem] bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {x("om.kicker")}
          </div>
          <h2 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-foreground">
            {x("om.title")}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {x("om.intro")}
          </p>
        </div>
      </div>

      {days.length ? (
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {days.map((day, index) => (
            <article key={day.date} className={`rounded-[24px] border bg-background p-4 text-foreground sm:p-5 ${index === 0 ? "border-accent/50 ring-1 ring-accent/30" : "border-border"}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-semibold tracking-tight text-foreground">{dayLabel(day.date)}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{dateLabel(day.date)}</p>
                  {index === 0 ? <span className="mt-2 inline-flex rounded-full bg-accent px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent-foreground">{x("om.today")}</span> : null}
                </div>
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-secondary text-accent">
                  <WeatherIcon icon={day.info.icon} className="h-8 w-8" />
                </div>
              </div>
              <p className="mt-2 min-h-5 text-sm font-medium text-foreground/80">{day.info.label}</p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <Stat label={x("om.rain")} value={fmt(day.rain, 1)} unit="mm" note={x("om.prob", { n: fmt(day.probability, 0) })} />
                <Stat label={x("om.sun")} value={day.sunshine == null ? "—" : fmt(day.sunshine / 3600, 1)} unit={x("om.hours")} note={x("om.clouds", { n: fmt(day.clouds, 0) })} />
                <Stat label={x("om.wind")} value={fmt(day.wind, 0)} unit="km/h" note={day.direction == null ? x("om.noDir") : dirLabel(day.direction)} />
                <Stat label={x("om.gusts")} value={fmt(day.gusts, 0)} unit="km/h" note={x("om.maxVal")} />
              </div>

              <div className="mt-3 rounded-2xl bg-foreground p-4 text-background">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-background/70">{x("om.wave")}</p>
                    <p className="mt-1 font-display text-4xl font-semibold leading-none tracking-tight tabular-nums">{fmt(day.wave, 1)}<span className="ml-1 text-base font-medium text-background/70">m</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] uppercase tracking-wider text-background/70">{x("om.period")}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">{fmt(day.period, 1)} <span className="text-xs font-medium text-background/70">s</span></p>
                  </div>
                </div>
                {day.waveDir != null ? (
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold">
                    <WaveArrow direction={day.waveDir} size={16} />
                    {x("om.waveFrom", { d: dirLabel(day.waveDir) })}
                  </p>
                ) : null}
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-background/20">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(4, Math.min(100, ((Number(day.wave) || 0) / maxWave) * 100))}%` }} />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-background/15 pt-2.5 text-[10px]">
                  <span className="text-background/70">{x("om.compare")}</span>
                  <span className="font-semibold tabular-nums">{fmt(day.copernicus, 1)} m</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-2xl bg-secondary p-5 text-sm text-muted-foreground">{x("om.none")}</p>
      )}

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="max-w-3xl text-[10px] leading-relaxed text-muted-foreground">
          {x("om.source")} {updated ? x("om.last", { t: updated }) : ""} {x("om.note")}
        </p>
        <a href="https://open-meteo.com/en/docs" target="_blank" rel="noreferrer" className="shrink-0 rounded-full border border-border px-4 py-2 text-[10px] font-semibold text-accent transition hover:bg-secondary">
          {x("om.docs")}
        </a>
      </div>
    </section>
  );
}

function Stat({ label, value, unit, note }) {
  return (
    <div className="rounded-2xl bg-secondary/70 p-3">
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-accent">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-foreground tabular-nums">{value} <span className="text-xs font-medium text-muted-foreground">{unit}</span></p>
      <p className="mt-0.5 text-[10px] text-muted-foreground">{note}</p>
    </div>
  );
}
