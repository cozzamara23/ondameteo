import WeatherIcon from "@/components/sea/WeatherIcon";
import { dateLabel, dayLabel, dirLabel, fmt, weatherInfo } from "@/lib/seaFormat";

export default function OpenMeteoComparison({ data, report }) {
  const hourly = data?.hourly || {};
  const times = hourly.time || [];
  const waves = hourly.wave_height || [];
  const periods = hourly.wave_period || [];
  const waveDays = new Map();

  times.forEach((time, index) => {
    const date = String(time).slice(0, 10);
    if (!waveDays.has(date)) waveDays.set(date, { max: null, period: null });
    const day = waveDays.get(date);
    const height = waves[index];
    if (height != null && Number.isFinite(Number(height)) && (day.max == null || Number(height) > day.max)) {
      day.max = Number(height);
      day.period = periods[index] ?? null;
    }
  });

  const weather = data?.weatherDaily || {};
  const copernicus = new Map((report?.daily || []).map((day) => [day.date, day]));
  const days = (weather.time || []).slice(0, 11).map((date, index) => {
    const wave = waveDays.get(date) || {};
    const info = weatherInfo(weather.weather_code?.[index]);
    return {
      date,
      info,
      rain: weather.precipitation_sum?.[index],
      probability: weather.precipitation_probability_max?.[index],
      sunshine: weather.sunshine_duration?.[index],
      clouds: weather.cloud_cover_mean?.[index],
      wind: weather.wind_speed_10m_max?.[index],
      gusts: weather.wind_gusts_10m_max?.[index],
      direction: weather.wind_direction_10m_dominant?.[index],
      wave: wave.max,
      period: wave.period,
      copernicus: copernicus.get(date)?.waveHeightMax,
    };
  });

  const updated = data?.fetchedAt
    ? new Date(data.fetchedAt).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })
    : null;
  const maxWave = Math.max(...days.map((day) => Number(day.wave) || 0), 0.5);

  return (
    <section className="rounded-[28px] border border-border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">Previsioni meteo e marine · fonte indipendente</p>
          <h2 className="mt-1 font-display text-[clamp(1.7rem,3vw,2.4rem)] font-semibold tracking-tight text-foreground">
            Previsioni prossimi 11 giorni
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Una panoramica giorno per giorno di pioggia, sole, vento e onde. I valori sono previsioni indicative del modello Open-Meteo.
          </p>
        </div>
        <span className="rounded-full bg-sea-tint px-3 py-1.5 text-xs font-semibold text-accent">11 giorni</span>
      </div>

      {days.length ? (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {days.map((day, index) => (
            <article key={day.date} className={`rounded-[22px] border p-4 ${index === 0 ? "border-accent/40 bg-sea-tint/60" : "border-border bg-background/70"}`}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-base font-semibold text-foreground">{dayLabel(day.date)}</p>
                  <p className="text-xs text-muted-foreground">{dateLabel(day.date)}</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-accent">
                  <WeatherIcon icon={day.info.icon} className="h-6 w-6" />
                </div>
              </div>
              <p className="mt-2 text-sm font-medium text-foreground">{day.info.label}</p>

              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Pioggia</p>
                  <p className="mt-0.5 text-lg font-semibold text-foreground tnum">{fmt(day.rain, 1)} <span className="text-xs font-normal text-muted-foreground">mm</span></p>
                  <p className="text-[11px] text-muted-foreground">{fmt(day.probability, 0)}% probabilità</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Sole</p>
                  <p className="mt-0.5 text-lg font-semibold text-foreground tnum">{day.sunshine == null ? "—" : fmt(day.sunshine / 3600, 1)} <span className="text-xs font-normal text-muted-foreground">ore</span></p>
                  <p className="text-[11px] text-muted-foreground">{fmt(day.clouds, 0)}% nuvole</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Vento max</p>
                  <p className="mt-0.5 text-lg font-semibold text-foreground tnum">{fmt(day.wind, 0)} <span className="text-xs font-normal text-muted-foreground">km/h</span></p>
                  <p className="text-[11px] text-muted-foreground">{day.direction == null ? "Direzione n.d." : dirLabel(day.direction)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Raffiche</p>
                  <p className="mt-0.5 text-lg font-semibold text-foreground tnum">{fmt(day.gusts, 0)} <span className="text-xs font-normal text-muted-foreground">km/h</span></p>
                </div>
              </div>

              <div className="mt-4 border-t border-border pt-3">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Onde · Open-Meteo</p>
                    <p className="mt-0.5 font-display text-2xl font-semibold text-foreground tnum">{fmt(day.wave, 1)} <span className="text-xs font-normal text-muted-foreground">m</span></p>
                  </div>
                  <p className="pb-1 text-xs text-muted-foreground">{fmt(day.period, 1)} s periodo</p>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(4, Math.min(100, ((Number(day.wave) || 0) / maxWave) * 100))}%` }} />
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Copernicus: <span className="font-semibold text-foreground tnum">{fmt(day.copernicus, 1)} m</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-5 rounded-2xl bg-secondary p-4 text-sm text-muted-foreground">I dati meteo alternativi non sono momentaneamente disponibili.</p>
      )}

      <p className="mt-5 text-[10px] leading-relaxed text-muted-foreground">
        Fonte: Open-Meteo Weather Forecast e Marine API; modelli aggregati tra cui ECMWF, NOAA/NCEP, DWD e Meteo-France. {updated ? "Ultimo scaricamento: " + updated + "." : ""}
        {" "}Dati indicativi: per la sicurezza in mare fanno fede gli avvisi ufficiali e le comunicazioni delle compagnie.
      </p>
      <a href="https://open-meteo.com/en/docs" target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-accent underline underline-offset-2">
        Documentazione Open-Meteo
      </a>
    </section>
  );
}
