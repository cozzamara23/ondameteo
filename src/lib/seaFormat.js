import { getLang } from "@/lib/i18n";

// Le funzioni di questo file rispondono nella lingua scelta (italiano, inglese, tedesco, francese).
const L = () => getLang();
const pick = (map) => map[L()] || map.it;

const CARDINALS_BY_LANG = {
  it: ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"],
  en: ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"],
  de: ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"],
  fr: ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"],
};
export const CARDINALS = CARDINALS_BY_LANG.it;

const sector = (deg) => Math.round((((Number(deg) % 360) + 360) % 360) / 22.5) % 16;

export function dirLabel(deg) {
  if (deg == null || Number.isNaN(Number(deg))) return "—";
  return pick(CARDINALS_BY_LANG)[sector(deg)];
}

// Nomi tradizionali dei venti del Mediterraneo.
const WIND_BASE = {
  it: ["Tramontana", "Greco", "Levante", "Scirocco", "Ostro", "Libeccio", "Ponente", "Maestrale"],
  en: ["Tramontane", "Gregale", "Levanter", "Sirocco", "Ostro", "Libeccio", "Ponente", "Mistral"],
  de: ["Tramontana", "Gregale", "Levante", "Scirocco", "Ostro", "Libeccio", "Ponente", "Mistral"],
  fr: ["Tramontane", "Grégal", "Levant", "Sirocco", "Ostro", "Labech", "Ponant", "Mistral"],
};

export function windName(deg) {
  if (deg == null || Number.isNaN(Number(deg))) return "—";
  const names = pick(WIND_BASE);
  const s = sector(deg);
  const main = Math.floor(s / 2);
  return s % 2 === 0 ? names[main] : `${names[main]}-${names[(main + 1) % 8]}`;
}

// I dati vento arrivano in nodi; in pagina li mostriamo in km/h.
export const KN_TO_KMH = 1.852;

export function kmh(kn) {
  if (kn == null || kn === "" || Number.isNaN(Number(kn))) return null;
  return Number(kn) * KN_TO_KMH;
}

// Numeri con la virgola (italiano, tedesco, francese) o il punto (inglese).
export function fmt(v, digits = 1) {
  if (v == null || v === "" || Number.isNaN(Number(v))) return "—";
  const s = Number(v).toFixed(digits);
  return L() === "en" ? s : s.replace(".", ",");
}

export function beaufort(kn) {
  if (kn == null || Number.isNaN(Number(kn))) return null;
  const limits = [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];
  let b = 0;
  while (b < limits.length && Number(kn) >= limits[b]) b += 1;
  return b;
}

// Descrizione della forza del vento (scala Beaufort) invece del solo numero.
const BEAUFORT_LABELS = {
  it: [
    "Calmo", "Bava di vento", "Brezza leggera", "Brezza tesa", "Vento moderato", "Vento teso",
    "Vento fresco", "Vento forte", "Burrasca moderata", "Burrasca forte", "Tempesta",
    "Tempesta violenta", "Uragano",
  ],
  en: [
    "Calm", "Light air", "Light breeze", "Gentle breeze", "Moderate breeze", "Fresh breeze",
    "Strong breeze", "Near gale", "Gale", "Strong gale", "Storm", "Violent storm", "Hurricane",
  ],
  de: [
    "Windstille", "Leiser Zug", "Leichte Brise", "Schwache Brise", "Mäßige Brise", "Frische Brise",
    "Starker Wind", "Steifer Wind", "Stürmischer Wind", "Sturm", "Schwerer Sturm",
    "Orkanartiger Sturm", "Orkan",
  ],
  fr: [
    "Calme", "Très légère brise", "Légère brise", "Petite brise", "Jolie brise", "Bonne brise",
    "Vent frais", "Grand frais", "Coup de vent", "Fort coup de vent", "Tempête",
    "Violente tempête", "Ouragan",
  ],
};

export function beaufortLabel(kn) {
  const b = beaufort(kn);
  if (b == null) return null;
  return pick(BEAUFORT_LABELS)[b];
}

// Stato del mare (scala Douglas) dall'altezza dell'onda in metri: forza 0-9.
export function douglas(h) {
  if (h == null || h === "" || Number.isNaN(Number(h))) return null;
  const limits = [0.0001, 0.1, 0.5, 1.25, 2.5, 4, 6, 9, 14];
  let d = 0;
  while (d < limits.length && Number(h) > limits[d]) d += 1;
  return d;
}

const DOUGLAS_LABELS = {
  it: ["Calmo", "Quasi calmo", "Poco mosso", "Mosso", "Molto mosso", "Agitato", "Molto agitato", "Grosso", "Molto grosso", "Tempestoso"],
  en: ["Calm (glassy)", "Calm (rippled)", "Smooth", "Slight", "Moderate", "Rough", "Very rough", "High", "Very high", "Phenomenal"],
  de: ["Spiegelglatt", "Ruhig", "Schwach bewegt", "Leicht bewegt", "Mäßig bewegt", "Grob", "Sehr grob", "Hoch", "Sehr hoch", "Außergewöhnlich schwer"],
  fr: ["Calme (miroir)", "Calme (ridée)", "Belle", "Peu agitée", "Agitée", "Forte", "Très forte", "Grosse", "Très grosse", "Énorme"],
};

export function douglasLabel(h) {
  const d = douglas(h);
  if (d == null) return null;
  return pick(DOUGLAS_LABELS)[d];
}

// Descrizione con il grado della scala accanto: "Brezza tesa (Bft 5)".
export function beaufortFull(kn) {
  const b = beaufort(kn);
  if (b == null) return null;
  return `${pick(BEAUFORT_LABELS)[b]} (Bft ${b})`;
}

const WAVE_LABELS = {
  it: ["Dati non disponibili", "Piatto", "Onde piccole", "Onde medie", "Mare mosso", "Molto mosso", "Agitato"],
  en: ["No data", "Flat", "Small waves", "Medium waves", "Rough sea", "Very rough", "High seas"],
  de: ["Keine Daten", "Glatt", "Kleine Wellen", "Mittlere Wellen", "Grobe See", "Sehr grobe See", "Hohe See"],
  fr: ["Pas de données", "Plate", "Petites vagues", "Vagues moyennes", "Mer agitée", "Très agitée", "Mer forte"],
};

export function waveLabel(h) {
  const w = pick(WAVE_LABELS);
  if (h == null || Number.isNaN(Number(h))) return w[0];
  if (h < 0.3) return w[1];
  if (h < 0.8) return w[2];
  if (h < 1.5) return w[3];
  if (h < 2.5) return w[4];
  if (h < 4) return w[5];
  return w[6];
}

const TONES = {
  cyan: "border-accent/25 bg-sea-tint text-accent",
  emerald: "border-[#2E7D5B]/25 bg-[#DDEEE4] text-[#2E7D5B]",
  amber: "border-[#B7791F]/25 bg-[#F6E8C9] text-[#B7791F]",
  rose: "border-destructive/25 bg-[#F7DDD6] text-destructive",
  slate: "border-border bg-secondary text-muted-foreground",
};

export function toneClass(tone) {
  return TONES[tone] || TONES.slate;
}

// Valutazione pensata per chi deve spostarsi via mare (aliscafi e navi), non per chi fa surf.
// Soglie indicative: gli aliscafi soffrono prima delle navi.
const TONES_BY_LEVEL = ["emerald", "cyan", "amber", "rose", "rose"];

const TRAVEL_TEXT = {
  it: {
    labels: ["Calmo", "Buono", "Mosso", "Difficile", "Proibitivo"],
    advice: [
      "Mare calmo: viaggio confortevole sia in aliscafo sia in nave. Buon momento per spostarsi tra le isole.",
      "Condizioni buone per viaggiare: aliscafi e navi in genere regolari, a bordo si sente al massimo un leggero movimento.",
      "Mare mosso: aliscafi di solito attivi ma con movimento a bordo e possibili ritardi o scali con riserva verso le isole minori. Chi soffre il mal di mare preferisca la nave.",
      "Mare molto mosso: aliscafi a rischio di sospensione, soprattutto per Stromboli, Ginostra, Filicudi e Alicudi. La nave è l'opzione più affidabile: controlla gli avvisi prima di andare al porto.",
      "Mare agitato: probabili sospensioni anche delle navi. Se puoi, rimanda il viaggio e segui gli avvisi ufficiali delle compagnie.",
    ],
    noData: "Dati assenti",
    noDataAdvice: "Per questa località non sono disponibili dati marini: scegli un porto o un punto sulla costa.",
  },
  en: {
    labels: ["Calm", "Good", "Choppy", "Difficult", "Prohibitive"],
    advice: [
      "Calm sea: comfortable crossing by hydrofoil or ship. A good time to travel between the islands.",
      "Good conditions for travelling: hydrofoils and ships usually run normally, with at most a slight movement on board.",
      "Choppy sea: hydrofoils usually run, but with movement on board and possible delays or conditional stops at the smaller islands. If you get seasick, take the ship.",
      "Very rough sea: hydrofoils at risk of cancellation, especially to Stromboli, Ginostra, Filicudi and Alicudi. The ship is the most reliable option: check the notices before going to the port.",
      "High seas: even ships are likely to be cancelled. If you can, postpone your trip and follow the companies' official notices.",
    ],
    noData: "No data",
    noDataAdvice: "No marine data for this place: choose a port or a point on the coast.",
  },
  de: {
    labels: ["Ruhig", "Gut", "Bewegt", "Schwierig", "Kritisch"],
    advice: [
      "Ruhige See: angenehme Überfahrt mit Tragflügelboot oder Schiff. Ein guter Zeitpunkt, um zwischen den Inseln zu reisen.",
      "Gute Reisebedingungen: Tragflügelboote und Schiffe fahren meist planmäßig, an Bord spürt man höchstens leichte Bewegung.",
      "Bewegte See: Tragflügelboote fahren meist, aber mit Bewegung an Bord und möglichen Verspätungen oder Halten unter Vorbehalt an den kleineren Inseln. Wer zu Seekrankheit neigt, nimmt besser das Schiff.",
      "Sehr bewegte See: Tragflügelboote könnten ausfallen, besonders nach Stromboli, Ginostra, Filicudi und Alicudi. Das Schiff ist die zuverlässigste Option: Prüfe die Hinweise, bevor du zum Hafen gehst.",
      "Stürmische See: Wahrscheinlich fallen auch Schiffe aus. Verschiebe die Reise, wenn möglich, und verfolge die offiziellen Hinweise der Reedereien.",
    ],
    noData: "Keine Daten",
    noDataAdvice: "Für diesen Ort gibt es keine Meeresdaten: Wähle einen Hafen oder einen Küstenort.",
  },
  fr: {
    labels: ["Calme", "Bon", "Agité", "Difficile", "Impraticable"],
    advice: [
      "Mer calme : traversée confortable en hydroglisseur comme en navire. Bon moment pour se déplacer entre les îles.",
      "Bonnes conditions pour voyager : hydroglisseurs et navires circulent en général normalement, avec tout au plus un léger mouvement à bord.",
      "Mer agitée : les hydroglisseurs circulent généralement, mais avec du mouvement à bord et d'éventuels retards ou escales sous réserve vers les petites îles. Si vous avez le mal de mer, préférez le navire.",
      "Mer très agitée : hydroglisseurs menacés d'annulation, surtout vers Stromboli, Ginostra, Filicudi et Alicudi. Le navire est l'option la plus fiable : consultez les avis avant d'aller au port.",
      "Mer forte : des annulations sont probables, même pour les navires. Si possible, reportez votre voyage et suivez les avis officiels des compagnies.",
    ],
    noData: "Pas de données",
    noDataAdvice: "Pas de données marines pour ce lieu : choisissez un port ou un point sur la côte.",
  },
};

// Compatibilità: elenco in italiano dei livelli.
export const TRAVEL_LEVELS = TRAVEL_TEXT.it.labels.map((label, i) => ({
  label,
  tone: TONES_BY_LEVEL[i],
  advice: TRAVEL_TEXT.it.advice[i],
}));

export function travelLevel(waveHeight, windSpeed) {
  if (waveHeight == null || Number.isNaN(Number(waveHeight))) return null;
  const h = Number(waveHeight);
  const w = windSpeed == null || Number.isNaN(Number(windSpeed)) ? 0 : Number(windSpeed);
  if (h < 0.6 && w <= 12) return 0;
  if (h < 1.2 && w <= 18) return 1;
  if (h < 2 && w <= 24) return 2;
  if (h < 3 && w <= 32) return 3;
  return 4;
}

// Punteggio per confrontare momenti diversi: più basso = mare più tranquillo.
export function travelScore(waveHeight, windSpeed) {
  if (waveHeight == null || Number.isNaN(Number(waveHeight))) return null;
  const w = windSpeed == null || Number.isNaN(Number(windSpeed)) ? 0 : Number(windSpeed);
  return Number(waveHeight) + w / 20;
}

export function seaRating({ waveHeight, windSpeed } = {}) {
  const text = pick(TRAVEL_TEXT);
  const level = travelLevel(waveHeight, windSpeed);
  if (level == null) {
    return { label: text.noData, tone: "slate", level: null, score: null, advice: text.noDataAdvice };
  }
  return {
    label: text.labels[level],
    tone: TONES_BY_LEVEL[level],
    advice: text.advice[level],
    level,
    score: travelScore(waveHeight, windSpeed),
  };
}

const DAYS_BY_LANG = {
  it: ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  de: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
  fr: ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"],
};
const DAYS_FULL_BY_LANG = {
  it: ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  de: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
  fr: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
};
export const DAYS = DAYS_BY_LANG.it;
export const DAYS_FULL = DAYS_FULL_BY_LANG.it;

export function dayIndex(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d).getDay();
}

export function dayLabel(iso) {
  const i = dayIndex(iso);
  return i == null ? "—" : pick(DAYS_BY_LANG)[i];
}

export function dayFullLabel(iso) {
  const i = dayIndex(iso);
  return i == null ? "—" : pick(DAYS_FULL_BY_LANG)[i];
}

// Giorno e mese: 29/11 (in tedesco 29.11.).
export function dateLabel(iso) {
  if (!iso) return "";
  const [, m, d] = String(iso).slice(0, 10).split("-");
  if (!d || !m) return "";
  return L() === "de" ? `${d}.${m}.` : `${d}/${m}`;
}

export function hourLabel(iso) {
  if (!iso) return "";
  const s = String(iso);
  return s.includes("T") ? s.slice(11, 16) : s;
}

const WEATHER = {
  it: ["Meteo n.d.", "Sereno", "Poco nuvoloso", "Nuvoloso", "Nebbia", "Pioviggine", "Pioggia", "Neve", "Rovesci", "Rovesci di neve", "Temporale"],
  en: ["Weather n/a", "Clear", "Partly cloudy", "Cloudy", "Fog", "Drizzle", "Rain", "Snow", "Showers", "Snow showers", "Thunderstorm"],
  de: ["Wetter k. A.", "Klar", "Leicht bewölkt", "Bewölkt", "Nebel", "Nieselregen", "Regen", "Schnee", "Schauer", "Schneeschauer", "Gewitter"],
  fr: ["Météo n.d.", "Dégagé", "Peu nuageux", "Nuageux", "Brouillard", "Bruine", "Pluie", "Neige", "Averses", "Averses de neige", "Orage"],
};

export function weatherInfo(code) {
  const w = pick(WEATHER);
  if (code == null || Number.isNaN(Number(code))) return { label: w[0], icon: "cloud" };
  const c = Number(code);
  if (c === 0) return { label: w[1], icon: "sun" };
  if (c <= 2) return { label: w[2], icon: "cloud-sun" };
  if (c === 3) return { label: w[3], icon: "cloud" };
  if (c <= 48) return { label: w[4], icon: "fog" };
  if (c <= 57) return { label: w[5], icon: "drizzle" };
  if (c <= 67) return { label: w[6], icon: "rain" };
  if (c <= 77) return { label: w[7], icon: "snow" };
  if (c <= 82) return { label: w[8], icon: "rain" };
  if (c <= 86) return { label: w[9], icon: "snow" };
  return { label: w[10], icon: "storm" };
}