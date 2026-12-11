// Le onde principali vengono da Open-Meteo (come nella versione Base44).
// Copernicus resta come riserva per le ore che Open-Meteo non copre
// e come confronto nella sezione "Previsioni prossimi 11 giorni".

const num = (v) => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function withOpenMeteoWaves(report, openMeteo) {
  return dropPastDays(mergeOpenMeteo(report, openMeteo));
}

// Il file Copernicus comincia dal giorno prima: i giorni passati non vanno mostrati.
function dropPastDays(report) {
  if (!report || !Array.isArray(report.daily)) return report;
  const today = romeHourKey().slice(0, 10);
  const daily = report.daily.filter((day) => !day?.date || day.date >= today);
  return daily.length ? { ...report, daily } : report;
}

function mergeOpenMeteo(report, openMeteo) {
  const om = openMeteo?.hourly;
  if (!report || !Array.isArray(report.hourly) || !om?.time?.length) return report;

  const byHour = new Map();
  om.time.forEach((time, i) => {
    const height = num(om.wave_height?.[i]);
    if (height == null) return;
    const swell = num(om.swell_wave_height?.[i]);
    byHour.set(String(time).slice(0, 13), {
      waveHeight: height,
      wavePeriod: num(om.wave_period?.[i]),
      waveDirection: num(om.wave_direction?.[i]),
      swellHeight: swell,
      swellPeriod: num(om.swell_wave_period?.[i]),
      swellDirection: num(om.swell_wave_direction?.[i]),
      windWaveHeight: swell == null ? null : Math.max(0, Number((height - swell).toFixed(2))),
    });
  });
  if (!byHour.size) return report;

  const weatherByHour = new Map();
  const wh = openMeteo?.weatherHourly;
  (wh?.time || []).forEach((time, i) => {
    weatherByHour.set(String(time).slice(0, 13), {
      windSpeed: num(wh.wind_speed_10m?.[i]),
      windGusts: num(wh.wind_gusts_10m?.[i]),
      windDirection: num(wh.wind_direction_10m?.[i]),
      airTemp: num(wh.temperature_2m?.[i]),
      weatherCode: num(wh.weather_code?.[i]),
      cloudCover: num(wh.cloud_cover?.[i]),
      pressure: num(wh.pressure_msl?.[i]),
      humidity: num(wh.relative_humidity_2m?.[i]),
      precipitation: num(wh.precipitation?.[i]),
    });
  });

  const merge = (row) => {
    const key = row?.time ? String(row.time).slice(0, 13) : null;
    const wave = key ? byHour.get(key) : null;
    const weather = key ? weatherByHour.get(key) : null;
    if (!wave && !weather) return row;
    const out = { ...row };
    if (wave) out.copernicusWaveHeight = row.waveHeight ?? null;
    [wave, weather].forEach((src) =>
      Object.entries(src || {}).forEach(([k, value]) => {
        if (value != null) out[k] = value;
      }),
    );
    return out;
  };

  const hourly = report.hourly.map(merge);

  // Massimi e minimi giornalieri ricalcolati sulle ore con i dati Open-Meteo.
  const days = new Map();
  hourly.forEach((row) => {
    const date = String(row?.time || "").slice(0, 10);
    if (!date || !byHour.has(String(row.time).slice(0, 13))) return;
    const d = days.get(date) || { max: null, min: null, period: null };
    const h = num(row.waveHeight);
    if (h != null) {
      if (d.max == null || h > d.max) d.max = h;
      if (d.min == null || h < d.min) d.min = h;
    }
    const p = num(row.wavePeriod);
    if (p != null && (d.period == null || p > d.period)) d.period = p;
    days.set(date, d);
  });
  const daily = (report.daily || []).map((day) => {
    const d = days.get(day?.date);
    if (!d || d.max == null) return day;
    return {
      ...day,
      copernicusWaveHeightMax: day.waveHeightMax ?? null,
      waveHeightMax: d.max,
      waveHeightMin: d.min,
      wavePeriodMax: d.period ?? day.wavePeriodMax,
    };
  });

  // "Adesso" = l'ora attuale di Roma, non l'ora in cui GitHub ha generato il file.
  const nowKey = romeHourKey();
  const nowRow = hourly.find((row) => String(row?.time || "").slice(0, 13) === nowKey);
  const liveAt = openMeteo?.fetchedAt && Date.parse(openMeteo.fetchedAt);
  const fileAt = report.fetchedAt && Date.parse(report.fetchedAt);
  const current = nowRow
    ? { ...report.current, ...nowRow, waterTemp: nowRow.waterTemp ?? report.current?.waterTemp }
    : merge(report.current);

  return {
    ...report,
    current,
    updatedAt: nowRow ? nowRow.time : report.updatedAt,
    fetchedAt: liveAt && (!fileAt || liveAt > fileAt) ? openMeteo.fetchedAt : report.fetchedAt,
    hourly,
    daily,
    marineInfo: {
      ...(report.marineInfo || {}),
      source: "Open-Meteo Marine API",
      fallback: report.marineInfo?.source || null,
    },
  };
}

function romeHourKey(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
    }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}`;
}

// Scarica Open-Meteo direttamente dal browser (gratuito, senza chiave):
// così il sito è aggiornato anche quando gli orari programmati di GitHub saltano.
const MARINE_URL = "https://marine-api.open-meteo.com/v1/marine";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const MARINE_HOURLY = "wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,sea_surface_temperature";
const WEATHER_HOURLY = "temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m";
const WEATHER_DAILY = "weather_code,precipitation_sum,precipitation_probability_max,sunshine_duration,cloud_cover_mean,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";

async function getJson(url, params, signal) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${url}?${qs}`, { signal, cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchOpenMeteoLive({ latitude, longitude, placeId }, previous = null, signal) {
  if (latitude == null || longitude == null) throw new Error("Coordinate mancanti");
  const base = { latitude, longitude, forecast_days: 11, timezone: "Europe/Rome" };
  const [marine, weather] = await Promise.all([
    getJson(MARINE_URL, { ...base, hourly: MARINE_HOURLY, length_unit: "metric", cell_selection: "sea" }, signal),
    getJson(WEATHER_URL, { ...base, hourly: WEATHER_HOURLY, daily: WEATHER_DAILY, wind_speed_unit: "kn", precipitation_unit: "mm" }, signal).catch(() => null),
  ]);
  const waves = marine?.hourly?.wave_height || [];
  if ((marine?.hourly?.time || []).length < 24 || !waves.some((v) => v != null)) throw new Error("Onde non disponibili");
  // Le raffiche/vento giornalieri della sezione 11 giorni sono in km/h: li converto da nodi.
  const daily = weather?.daily ? { ...weather.daily } : null;
  if (daily) {
    ["wind_speed_10m_max", "wind_gusts_10m_max"].forEach((k) => {
      if (Array.isArray(daily[k])) daily[k] = daily[k].map((v) => (v == null ? v : Math.round(v * 1.852 * 10) / 10));
    });
  }
  return {
    placeId: placeId || previous?.placeId,
    source: "Open-Meteo Marine API",
    attribution: previous?.attribution || "Dati marini: modelli ECMWF, NOAA/NCEP, DWD e Meteo-France tramite Open-Meteo",
    fetchedAt: new Date().toISOString(),
    timezone: "Europe/Rome",
    latitude: marine.latitude,
    longitude: marine.longitude,
    hourly: marine.hourly,
    weatherHourly: weather?.hourly || null,
    weatherDaily: daily || previous?.weatherDaily || null,
    weatherUnits: { windSpeed: "km/h", precipitation: "mm", sunshine: "h" },
    live: true,
  };
}
