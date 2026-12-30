// Vento e onde ogni 3 ore per 3 giorni: dati usati dal riquadro in pagina e dal PDF.
import { fetchOpenMeteoLive, withOpenMeteoWaves } from "@/lib/openMeteoPrimary";
import { POPULAR_SPOTS } from "@/lib/seaDefaults";

export const TABLE_SLOTS = 24; // 3 giorni

// Stesse soglie del giudizio "per chi viaggia" (vento in nodi, onda in metri).
const TRAVEL_TONES = ["emerald", "cyan", "amber", "rose"];
export const windTone = (kn) => TRAVEL_TONES[kn <= 12 ? 0 : kn <= 18 ? 1 : kn <= 24 ? 2 : 3];
export const waveTone = (h) => TRAVEL_TONES[h < 0.6 ? 0 : h < 1.2 ? 1 : h < 2 ? 2 : 3];

const romeNow = () =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(new Date())
    .replace(" ", "T");

// Una colonna ogni 3 ore, a partire da adesso. La pioggia è la somma delle 3 ore.
function toSlots(hourly) {
  const now = romeNow();
  const from = `${now.slice(0, 11)}${String(Math.floor(Number(now.slice(11, 13)) / 3) * 3).padStart(2, "0")}`;
  const start = hourly.findIndex((h) => String(h.time).slice(0, 13) === from);
  if (start < 0) return [];
  const slots = [];
  for (let i = start; i < hourly.length && slots.length < TABLE_SLOTS; i += 3) {
    const rain = hourly.slice(i, i + 3).map((h) => h.precipitation).filter((v) => v != null);
    slots.push({ ...hourly[i], rain: rain.length ? rain.reduce((x, v) => x + Number(v), 0) : null });
  }
  return slots;
}

// Dati in diretta da Open-Meteo; se non risponde uso le previsioni già pubblicate sul sito.
export async function loadSpotTable(id) {
  const spot = POPULAR_SPOTS.find((item) => item.id === id);
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 8000);
  try {
    const live = await fetchOpenMeteoLive({ ...spot, placeId: id }, null, timeout.signal);
    const m = live.hourly;
    const w = live.weatherHourly;
    if (!w?.time?.length) throw new Error("Vento non disponibile");
    const at = new Map(w.time.map((time, i) => [time, i]));
    const hourly = m.time.map((time, i) => {
      const j = at.get(time);
      return {
        time,
        waveHeight: m.wave_height?.[i],
        waveDirection: m.wave_direction?.[i],
        wavePeriod: m.wave_period?.[i],
        windSpeed: w.wind_speed_10m?.[j],
        windGusts: w.wind_gusts_10m?.[j],
        windDirection: w.wind_direction_10m?.[j],
        airTemp: w.temperature_2m?.[j],
        precipitation: w.precipitation?.[j],
      };
    });
    return { name: spot.name, slots: toSlots(hourly), source: "Open-Meteo" };
  } catch (e) {
    try {
      const read = async (path) => {
        const res = await fetch(`${import.meta.env.BASE_URL}forecasts/${path}${id}.json`, { cache: "no-cache" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      };
      // Stesse onde Open-Meteo mostrate nel resto della pagina: Copernicus solo dove mancano.
      const [saved, waves] = await Promise.all([read(""), read("open-meteo/").catch(() => null)]);
      const report = withOpenMeteoWaves(saved, waves);
      return {
        name: spot?.name || id,
        slots: toSlots(report.hourly || []),
        source: `${waves ? "Open-Meteo" : "Copernicus Marine"} · MET Norway`,
      };
    } catch (e2) {
      return { name: spot?.name || id, slots: [], source: "" };
    }
  } finally {
    clearTimeout(timer);
  }
}
