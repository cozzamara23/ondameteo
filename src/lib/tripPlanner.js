import { PORTS, ROUTES } from "@/lib/tripRoutes";

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const AREA_TERMS = {
  "Isole Eolie": ["eolie", "eolia"],
  "Isole Egadi": ["egadi"],
  "Isole Pelagie": ["pelagie", "lampedusa", "linosa"],
  Ustica: ["ustica"],
  Pantelleria: ["pantelleria"],
};

const HUB_IDS = ["milazzo", "messina", "palermo", "trapani", "porto-empedocle", "reggio-calabria"];

const MEANS_LABEL = { aliscafo: "Aliscafo", nave: "Nave o traghetto", misto: "Aliscafo + nave" };
const MEANS_RANK = { aliscafo: 0, misto: 1, nave: 2 };

export const portById = (id) => PORTS.find((port) => port.id === id) || null;

export function portIdByName(name) {
  const target = normalize(name).trim();
  if (!target) return null;
  const hit = PORTS.find((port) =>
    [port.name, ...(port.aliases || [])].some((label) => normalize(label) === target),
  );
  return hit ? hit.id : null;
}

export function formatDuration(minutes) {
  if (minutes == null) return "—";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${String(rest).padStart(2, "0")}` : `${hours} h`;
}

const portTerms = (port) =>
  [port.name, ...(port.aliases || []), ...(AREA_TERMS[port.group] || [])].map(normalize);

const mentionsPort = (post, port) => {
  if (!port) return false;
  const text = normalize(`${post.headline || ""} ${post.text || ""}`);
  return portTerms(port).some((term) => text.includes(term));
};

const operatorOf = (post, source) => {
  if (source === "liberty") return "Liberty Lines";
  const text = normalize(post.text);
  if (/siremar|caronte|traghett|\bnavi?\b|\bnave\b/.test(text)) return "Siremar";
  if (/aliscaf/.test(text)) return "Liberty Lines";
  return "Entrambi";
};

const noticesFrom = (feeds) => {
  const list = [];
  for (const [source, feed] of Object.entries(feeds || {})) {
    for (const post of feed?.items || []) {
      list.push({ ...post, source, operator: operatorOf(post, source) });
    }
  }
  return list;
};

const legsBetween = (from, to) => ROUTES.filter((route) => route.from === from && route.to === to);

function makeOption(legs, notices) {
  const alerts = [];
  const seen = new Set();
  for (const leg of legs) {
    const fromPort = portById(leg.from);
    const toPort = portById(leg.to);
    for (const notice of notices) {
      if (notice.status !== "sospeso" && notice.status !== "incerto") continue;
      if (notice.operator !== "Entrambi" && notice.operator !== leg.operator) continue;
      if (!mentionsPort(notice, fromPort) && !mentionsPort(notice, toPort)) continue;
      const key = `${notice.source}-${notice.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      alerts.push(notice);
    }
  }

  const means = legs.every((leg) => leg.means === "aliscafo")
    ? "aliscafo"
    : legs.some((leg) => leg.means === "aliscafo")
      ? "misto"
      : "nave";

  return {
    key: legs.map((leg) => `${leg.from}-${leg.to}-${leg.operator}-${leg.means}`).join("|"),
    legs,
    means,
    meansLabel: MEANS_LABEL[means],
    operators: [...new Set(legs.map((leg) => leg.operator))],
    totalMinutes: legs.reduce((sum, leg) => sum + leg.minutes, 0),
    suspended: alerts.some((alert) => alert.status === "sospeso"),
    alerts,
  };
}

export function planTrip(fromId, toId, feeds) {
  const from = portById(fromId);
  const to = portById(toId);
  if (!from || !to || from.id === to.id) return { from, to, options: [], notices: [] };

  const notices = noticesFrom(feeds);
  const options = [];

  const push = (legs) => {
    const option = makeOption(legs, notices);
    if (!options.some((item) => item.key === option.key)) options.push(option);
  };

  for (const leg of legsBetween(from.id, to.id)) push([leg]);

  for (const hub of HUB_IDS) {
    if (hub === from.id || hub === to.id) continue;
    for (const first of legsBetween(from.id, hub)) {
      for (const second of legsBetween(hub, to.id)) push([first, second]);
    }
  }

  options.sort((a, b) => {
    if (a.suspended !== b.suspended) return a.suspended ? 1 : -1;
    if (MEANS_RANK[a.means] !== MEANS_RANK[b.means]) return MEANS_RANK[a.means] - MEANS_RANK[b.means];
    if (a.legs.length !== b.legs.length) return a.legs.length - b.legs.length;
    return a.totalMinutes - b.totalMinutes;
  });

  const relevant = notices
    .filter((notice) => notice.status !== "info" && (mentionsPort(notice, from) || mentionsPort(notice, to)))
    .slice(0, 3);

  return { from, to, options: options.slice(0, 4), notices: relevant };
}