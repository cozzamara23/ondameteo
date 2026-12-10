// Le onde principali vengono da Open-Meteo (come nella versione Base44).
// Copernicus resta come riserva per le ore che Open-Meteo non copre
// e come confronto nella sezione "Previsioni prossimi 11 giorni".

const num = (v) => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function withOpenMeteoWaves(report, openMeteo) {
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

  const merge = (row) => {
    const wave = row?.time ? byHour.get(String(row.time).slice(0, 13)) : null;
    if (!wave) return row;
    const out = { ...row, copernicusWaveHeight: row.waveHeight ?? null };
    Object.entries(wave).forEach(([key, value]) => {
      if (value != null) out[key] = value;
    });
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

  return {
    ...report,
    current: merge(report.current),
    hourly,
    daily,
    marineInfo: {
      ...(report.marineInfo || {}),
      source: "Open-Meteo Marine API",
      fallback: report.marineInfo?.source || null,
    },
  };
}
