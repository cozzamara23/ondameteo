// Onde a prua, al traverso o a poppa sulle rotte degli aliscafi.
// La rotta è approssimata con la linea retta tra i due porti: i percorsi reali
// girano attorno alle isole, quindi il risultato è indicativo.

export const HYDROFOIL_PORTS = {
  milazzo: { name: "Milazzo", lat: 38.221, lon: 15.242 },
  lipari: { name: "Lipari", lat: 38.4705, lon: 14.96 },
  vulcano: { name: "Vulcano", lat: 38.418, lon: 14.961 },
  salina: { name: "Salina", lat: 38.559, lon: 14.874 },
  panarea: { name: "Panarea", lat: 38.637, lon: 15.077 },
  stromboli: { name: "Stromboli", lat: 38.802, lon: 15.242 },
  filicudi: { name: "Filicudi", lat: 38.562, lon: 14.574 },
  alicudi: { name: "Alicudi", lat: 38.544, lon: 14.36 },
};

const rad = (d) => (d * Math.PI) / 180;

// Rotta iniziale (gradi dal nord) da a verso b.
export function bearing(a, b) {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// waveFrom: da dove arrivano le onde (convenzione meteo). course: verso dove va l'aliscafo.
// 0° = onde dritte sulla prua, 180° = onde dritte sulla poppa.
export function seaSide(waveFrom, course) {
  const w = Number(waveFrom);
  if (waveFrom == null || !Number.isFinite(w)) return null;
  const rel = (w - course + 360) % 360;
  const off = rel > 180 ? 360 - rel : rel; // 0..180
  const side = off < 20 || off > 160 ? null : rel < 180 ? "right" : "left";
  let key;
  if (off <= 30) key = "bow";
  else if (off <= 70) key = "bowQuarter";
  else if (off <= 110) key = "beam";
  else if (off <= 150) key = "sternQuarter";
  else key = "stern";
  return { key, side, rel };
}

// Rotte da mostrare per il luogo scelto: dalle isole verso le altre isole e Milazzo,
// da Milazzo verso le isole. Per gli altri luoghi nessuna rotta.
export function hydrofoilRoutes(placeId) {
  const from = HYDROFOIL_PORTS[placeId];
  if (!from) return [];
  return Object.entries(HYDROFOIL_PORTS)
    .filter(([id]) => id !== placeId)
    .map(([id, to]) => ({ id, from, to, course: bearing(from, to) }));
}
