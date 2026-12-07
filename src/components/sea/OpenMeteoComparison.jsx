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
      copernicus: copernicus.get(date)?.waveHeightMax,
    };
  });

  const updated = data?.fetchedAt
    ? new Date(data.fetchedAt).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })
    : null;
  const maxWave = Math.max(...days.map((day) => Number(day.wave) || 0), 0.5);

  return (
    <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-950 p-5 shadow-2xl shadow-slate-900/15 sm:p-8 lg:p-10">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />

      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.9)]" />
            Meteo e mare · aggiornamento indipendente
          </div>
          <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.2rem)] font-bold leading-[1.05] tracking-tight text-white">
            Previsioni prossimi 11 giorni
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-100/75 sm:text-base">
            Tutto quello che serve per leggere il tempo e il mare: pioggia, ore di sole, vento, raffiche e altezza delle onde, giorno per giorno.
          </p>
        </div>
        <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-white shadow-lg backdrop-blur">
          <p className="text-3xl font-bold leading-none">11</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-100">giorni di previsione</p>
        </div>
      </div>

      {days.length ? (
        <div className="relative mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {days.map((day, index) => (
            <article key={day.date} className={`group relative overflow-hidden rounded-[26px] border bg-white p-4 text-slate-900 shadow-lg transition duration-200 hover:-translate-y-1 hover:shadow-2xl sm:p-5 ${index === 0 ? "border-cyan-300 ring-2 ring-cyan-300/70" : "border-white/70"}`}>
              <div className={`absolute inset-x-0 top-0 h-1.5 ${index === 0 ? "bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500" : "bg-gradient-to-r from-sky-300 via-cyan-300 to-blue-400"}`} />
              <div className="flex items-start justify-between gap-3 pt-1">
                <div>
                  <p className="font-display text-xl font-bold tracking-tight text-slate-900">{dayLabel(day.date)}</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">{dateLabel(day.date)}</p>
                  {index === 0 ? <span className="mt-2 inline-flex rounded-full bg-cyan-100 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-cyan-800">Oggi</span> : null}
                </div>
                <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[22px] bg-gradient-to-br from-sky-100 to-cyan-50 text-blue-700 ring-1 ring-sky-100">
                  <WeatherIcon icon={day.info.icon} className="h-10 w-10" />
                </div>
              </div>
              <p className="mt-2 min-h-5 text-sm font-semibold text-slate-700">{day.info.label}</p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-sky-50 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-sky-700">Pioggia</p>
                  <p className="mt-1 text-xl font-bold tracking-tight text-slate-900 tabular-nums">{fmt(day.rain, 1)} <span className="text-xs font-semibold text-slate-500">mm</span></p>
                  <p className="mt-0.5 text-[10px] text-slate-500">{fmt(day.probability, 0)}% probabilità</p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-amber-700">Sole</p>
                  <p className="mt-1 text-xl font-bold tracking-tight text-slate-900 tabular-nums">{day.sunshine == null ? "—" : fmt(day.sunshine / 3600, 1)} <span className="text-xs font-semibold text-slate-500">ore</span></p>
                  <p className="mt-0.5 text-[10px] text-slate-500">{fmt(day.clouds, 0)}% nuvole</p>
                </div>
                <div className="rounded-2xl bg-indigo-50 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-indigo-700">Vento max</p>
                  <p className="mt-1 text-xl font-bold tracking-tight text-slate-900 tabular-nums">{fmt(day.wind, 0)} <span className="text-xs font-semibold text-slate-500">km/h</span></p>
                  <p className="mt-0.5 text-[10px] text-slate-500">{day.direction == null ? "Direzione n.d." : dirLabel(day.direction)}</p>
                </div>
                <div className="rounded-2xl bg-violet-50 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-violet-700">Raffiche</p>
                  <p className="mt-1 text-xl font-bold tracking-tight text-slate-900 tabular-nums">{fmt(day.gusts, 0)} <span className="text-xs font-semibold text-slate-500">km/h</span></p>
                  <p className="mt-0.5 text-[10px] text-slate-500">Valore massimo</p>
                </div>
              </div>

              <div className="mt-3 rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-cyan-950 p-4 text-white">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-cyan-200">Altezza onde · Open-Meteo</p>
                    <p className="mt-1 font-display text-4xl font-bold leading-none tracking-tight tabular-nums">{fmt(day.wave, 1)}<span className="ml-1 text-base font-semibold text-cyan-200">m</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] uppercase tracking-wider text-blue-200">Periodo</p>
                    <p className="mt-1 text-lg font-bold tabular-nums">{fmt(day.period, 1)} <span className="text-xs font-medium text-blue-200">s</span></p>
                  </div>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-sky-400" style={{ width: `${Math.max(4, Math.min(100, ((Number(day.wave) || 0) / maxWave) * 100))}%` }} />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5 text-[10px]">
                  <span className="text-blue-200">Confronto Copernicus</span>
                  <span className="font-bold text-white tabular-nums">{fmt(day.copernicus, 1)} m</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="relative mt-6 rounded-2xl border border-white/15 bg-white/10 p-5 text-sm text-blue-100">I dati meteo alternativi non sono momentaneamente disponibili.</p>
      )}

      <div className="relative mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5">
        <p className="max-w-3xl text-[10px] leading-relaxed text-blue-100/65">
          Fonte: Open-Meteo Weather Forecast e Marine API; modelli aggregati tra cui ECMWF, NOAA/NCEP, DWD e Meteo-France. {updated ? "Ultimo scaricamento: " + updated + "." : ""} Dati indicativi: per la sicurezza in mare fanno fede gli avvisi ufficiali e le comunicazioni delle compagnie.
        </p>
        <a href="https://open-meteo.com/en/docs" target="_blank" rel="noreferrer" className="shrink-0 rounded-full border border-cyan-200/30 bg-cyan-200/10 px-4 py-2 text-[10px] font-bold text-cyan-100 transition hover:bg-cyan-200/20">
          Fonti e documentazione ↗
        </a>
      </div>
    </section>
  );
}
