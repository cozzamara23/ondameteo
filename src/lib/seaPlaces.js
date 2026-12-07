const RECENT_KEY = "marea.recenti";
const FAV_KEY = "marea.preferita";
const MAX_RECENT = 8;

const isPlace = (p) =>
  !!p && typeof p.name === "string" && Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude));

const normalize = (p) => ({
  name: p.name,
  admin1: p.admin1 || "",
  country: p.country || "",
  latitude: Number(p.latitude),
  longitude: Number(p.longitude),
});

export const placeKey = (p) => `${Number(p.latitude).toFixed(4)},${Number(p.longitude).toFixed(4)}`;

export const isSamePlace = (a, b) => !!a && !!b && placeKey(a) === placeKey(b);

export function placeToSearch(p) {
  return {
    lat: p.latitude,
    lon: p.longitude,
    nome: p.name,
    regione: p.admin1 || undefined,
    paese: p.country || undefined,
  };
}

export function readRecentPlaces() {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter(isPlace).map(normalize).slice(0, MAX_RECENT) : [];
  } catch (e) {
    return [];
  }
}

export function addRecentPlace(place) {
  if (!isPlace(place)) return readRecentPlaces();
  const entry = normalize(place);
  const next = [entry, ...readRecentPlaces().filter((p) => placeKey(p) !== placeKey(entry))].slice(0, MAX_RECENT);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch (e) {
      /* storage non disponibile */
    }
  }
  return next;
}

export function clearRecentPlaces() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(RECENT_KEY);
    } catch (e) {
      /* storage non disponibile */
    }
  }
  return [];
}

export function readFavorite() {
  if (typeof window === "undefined") return null;
  try {
    const raw = JSON.parse(window.localStorage.getItem(FAV_KEY) || "null");
    return isPlace(raw) ? normalize(raw) : null;
  } catch (e) {
    return null;
  }
}

export function writeFavorite(place) {
  if (typeof window === "undefined") return;
  try {
    if (place && isPlace(place)) window.localStorage.setItem(FAV_KEY, JSON.stringify(normalize(place)));
    else window.localStorage.removeItem(FAV_KEY);
  } catch (e) {
    /* storage non disponibile */
  }
}