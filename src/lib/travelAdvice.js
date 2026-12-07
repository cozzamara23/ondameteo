import { getTripTimes } from "@/lib/tripTimes";
import { dayIndex, seaRating } from "@/lib/seaFormat";

// Tratte con orari noti (vedi tripTimes.js).
const LEGS = [
  ["milazzo", "lipari"],
  ["lipari", "milazzo"],
];

// Zona Eolie + Milazzo: solo qui ha senso proporre le corse.
export function isEolieArea(place) {
  const lat = Number(place?.latitude);
  const lon = Number(place?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  return lat >= 38.1 && lat <= 38.95 && lon >= 14.2 && lon <= 15.5;
}

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const DAY_KEYS = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

function dayOf(token) {
  const t = norm(token).trim();
  return DAY_KEYS.findIndex((k) => t.startsWith(k));
}

// Interpreta testi come "Tutti i giorni tranne la domenica", "Da lunedì a venerdì", "Lun · Gio · Ven".
export function runsOnDay(text, dow) {
  const t = norm(text);
  if (!t || dow == null) return true;
  if (t.includes("tutti i giorni")) {
    const m = t.match(/tranne (?:la |il |l')?([a-z]+)/);
    return m ? dayOf(m[1]) !== dow : true;
  }
  const range = t.match(/da ([a-z]+) a ([a-z]+)/);
  if (range) {
    const a = dayOf(range[1]);
    const b = dayOf(range[2]);
    if (a < 0 || b < 0) return true;
    const pos = (d) => (d + 6) % 7; // lunedì = 0
    return pos(dow) >= pos(a) && pos(dow) <= pos(b);
  }
  const days = t
    .split(/·|,| e /)
    .map((s) => dayOf(s))
    .filter((i) => i >= 0);
  return days.length ? days.includes(dow) : true;
}

// Le navi reggono il mare meglio degli aliscafi: valuto un livello in meno.
export function effectiveLevel(level, means) {
  if (level == null) return null;
  return /nave/i.test(means) ? Math.max(0, level - 1) : level;
}

export const OUTLOOK = [
  { label: "Mare calmo", tone: "emerald" },
  { label: "Regolare", tone: "cyan" },
  { label: "Possibili disagi", tone: "amber" },
  { label: "A rischio", tone: "rose" },
  { label: "Probabile sospensione", tone: "rose" },
];

function hourAt(hourly, date, time) {
  const key = `${date}T${String(time).slice(0, 2)}`;
  return hourly.find((h) => String(h.time).slice(0, 13) === key) || null;
}

export function addDays(date, n) {
  const [y, m, d] = String(date).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return date;
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

// Tutte le partenze di un giorno sulle tratte note, con il mare previsto all'ora di partenza.
export function departuresForDay(hourly = [], date, legs = LEGS) {
  const dow = dayIndex(date);
  return legs.map(([from, to]) => {
    const table = getTripTimes(from, to);
    if (!table) return null;
    const runs = table.operators.flatMap((op) => {
      const list = op.times
        ? op.times.map((time) => ({ time }))
        : (op.runs || []).filter((run) => runsOnDay(run.days, dow)).map((run) => ({ time: run.time }));
      return list.map((run) => ({ ...run, operator: op.operator, means: op.means, url: op.url }));
    });
    runs.sort((a, b) => a.time.localeCompare(b.time));

    const departures = runs.map((run) => {
      const h = hourAt(hourly, date, run.time);
      const rating = seaRating({ waveHeight: h?.waveHeight, windSpeed: h?.windSpeed });
      const level = effectiveLevel(rating.level, run.means);
      return {
        ...run,
        key: `${from}-${to}-${run.operator}-${run.time}`,
        waveHeight: h?.waveHeight ?? null,
        windSpeed: h?.windSpeed ?? null,
        score: rating.score,
        level,
        outlook: level == null ? null : OUTLOOK[level],
      };
    });

    return { from: table.from, to: table.to, validFrom: table.validFrom, departures };
  }).filter(Boolean);
}

// Segna come consigliate le (al massimo) due corse con il mare più tranquillo.
export function markBest(departures, max = 2) {
  const eligible = departures
    .filter((d) => d.level != null && d.level <= 2 && d.score != null)
    .sort((a, b) => a.score - b.score || a.time.localeCompare(b.time));
  if (!eligible.length) return departures.map((d) => ({ ...d, best: false }));
  const limit = eligible[0].score + 0.2;
  const best = new Set(eligible.filter((d) => d.score <= limit).slice(0, max).map((d) => d.key));
  return departures.map((d) => ({ ...d, best: best.has(d.key) }));
}