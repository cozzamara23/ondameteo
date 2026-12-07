import { fmt, dateLabel, dayLabel, dirLabel } from "@/lib/seaFormat";

export default function OpenMeteoComparison({ data, report }) {
  const hourly = data?.hourly || {};
  const times = hourly.time || [];
  const waves = hourly.wave_height || [];
  const periods = hourly.wave_period || [];
  const directions = hourly.wave_direction || [];
  const days = new Map();

  times.forEach((time, index) => {
    const date = String(time).slice(0, 10);
    if (!days.has(date)) days.set(date, { date, max: null, period: null, direction: null });
    const day = days.get(date);
    const height = waves[index];
    if (height != null && Number.isFinite(Number(height)) && (day.max == null || Number(height) > day.max)) {
      day.max = Number(height);
      day.period = periods[index] ?? null;
      day.direction = directions[index] ?? null;
    }
  });

  const weather = data?.weatherDaily || {};
  const weatherRows = (weather.time || []).slice(0, 11).map((date, index) => ({
    date, rain: weather.precipitation_sum?.[index], probability: weather.precipitation_probability_max?.[index],
    sunshine: weather.sunshine_duration?.[index], clouds: weather.cloud_cover_mean?.[index],
    wind: weather.wind_speed_10m_max?.[index], gusts: weather.wind_gusts_10m_max?.[index],
    direction: weather.wind_direction_10m_dominant?.[index],
  }));
  const copernicus = new Map((report?.daily || []).map((day) => [day.date, day]));
  const rows = [...days.values()].slice(0, 11);
  const updated = data?.fetchedAt ? new Date(data.fetchedAt).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" }) : null;

  return (
    <section className="rounded-[24px] border border-border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">Seconda fonte indipendente</p>
          <h2 className="mt-1 font-display text-[clamp(1.5rem,3vw,2.1rem)] font-semibold tracking-tight text-foreground">
            Confronto mare · Open-Meteo
          </h2>
        </div>
        <span className="text-xs text-muted-foreground">11 giorni</span>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        Altezza massima prevista delle onde. Confronta il modello Open-Meteo con Copernicus: sono modelli diversi e possono dare risultati differenti.
      </p>
      {weatherRows.length ? (
        <>
          <h3 className="mt-6 font-display text-lg font-semibold text-foreground">Pioggia, sole e vento · 11 giorni</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead><tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="pb-3 pr-3 font-medium">Giorno</th><th className="pb-3 pr-3 font-medium">Pioggia</th><th className="pb-3 pr-3 font-medium">Probabilità</th><th className="pb-3 pr-3 font-medium">Sole</th><th className="pb-3 pr-3 font-medium">Nuvole</th><th className="pb-3 pr-3 font-medium">Vento</th><th className="pb-3 font-medium">Raffiche</th>
              </tr></thead>
              <tbody>{weatherRows.map((day) => (
                <tr key={day.date} className="border-b border-border/70 last:border-0">
                  <td className="py-3 pr-3 font-medium text-foreground">{dayLabel(day.date)} {dateLabel(day.date)}</td>
                  <td className="py-3 pr-3 text-foreground tnum">{fmt(day.rain, 1)} mm</td>
                  <td className="py-3 pr-3 text-foreground tnum">{fmt(day.probability, 0)}%</td>
                  <td className="py-3 pr-3 text-foreground tnum">{day.sunshine == null ? "—" : fmt(day.sunshine / 3600, 1) + " h"}</td>
                  <td className="py-3 pr-3 text-foreground tnum">{fmt(day.clouds, 0)}%</td>
                  <td className="py-3 pr-3 text-foreground tnum">{fmt(day.wind, 0)} km/h {day.direction == null ? "" : dirLabel(day.direction)}</td>
                  <td className="py-3 text-foreground tnum">{fmt(day.gusts, 0)} km/h</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </>
      ) : null}
      <h3 className="mt-7 font-display text-lg font-semibold text-foreground">Confronto onde · Open-Meteo e Copernicus</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
              <th className="pb-3 pr-4 font-medium">Giorno</th>
              <th className="pb-3 pr-4 font-medium">Open-Meteo</th>
              <th className="pb-3 pr-4 font-medium">Copernicus</th>
              <th className="pb-3 font-medium">Periodo Open-Meteo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((day) => {
              const primary = copernicus.get(day.date);
              return (
                <tr key={day.date} className="border-b border-border/70 last:border-0">
                  <td className="py-3 pr-4 font-medium text-foreground">{dayLabel(day.date)} {dateLabel(day.date)}</td>
                  <td className="py-3 pr-4 font-semibold text-foreground tnum">{fmt(day.max, 1)} m</td>
                  <td className="py-3 pr-4 text-foreground/80 tnum">{fmt(primary?.waveHeightMax, 1)} m</td>
                  <td className="py-3 text-foreground/80 tnum">{fmt(day.period, 1)} s</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-[10px] leading-relaxed text-muted-foreground">
        Fonte alternativa: Open-Meteo Marine API. Modelli meteorologici marini aggregati da ECMWF, NOAA/NCEP, DWD e Meteo-France. {updated ? "Scaricato: " + updated + "." : ""}
        {" "}I dati sono indicativi e non sostituiscono gli avvisi ufficiali o le informazioni delle compagnie.
      </p>
      <a href="https://open-meteo.com/en/docs/marine-weather-api" target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-accent underline underline-offset-2">
        Documentazione e attribuzione Open-Meteo
      </a>
    </section>
  );
}
