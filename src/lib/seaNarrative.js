import { dirLabel, fmt, kmh, dayFullLabel, dateLabel, seaRating } from "@/lib/seaFormat";
import { departuresForDay, isEolieArea } from "@/lib/travelAdvice";
import { getLang, meansLabel } from "@/lib/i18n";

// Frasi della previsione testuale nelle quattro lingue.
const P = {
  it: {
    sea: ["il mare è quasi piatto", "il mare è poco mosso, con onde piccole", "il mare è poco mosso, con onde di media altezza", "il mare è mosso", "il mare è molto mosso", "il mare è agitato"],
    and: "e",
    today: "oggi",
    tomorrow: "domani",
    place: "questa località",
    noData: (n) => `Per ${n} non risultano dati marini disponibili: la località sembra essere nell'entroterra o fuori copertura. Cerca un porto o un punto sulla costa per vedere onde, vento e consigli di viaggio.`,
    now: (n, sea, h, dir, w, g, label) =>
      `A ${n} ${sea}: onda di ${h} metri, vento da ${dir} a ${w} km/h${g ? ` con raffiche fino a ${g} km/h` : ""}. Per chi deve spostarsi via mare la situazione adesso è: ${label}.`,
    allCalm: "Mare calmo per tutte le prossime 24 ore: qualsiasi corsa va bene, sia in aliscafo sia in nave.",
    window: (when, a, b, h, w) =>
      `Nelle prossime 24 ore il momento più tranquillo per mettersi in mare è ${when} tra le ${a} e le ${b}: onda intorno a ${h} metri${w ? ` e vento sui ${w} km/h` : ""}.`,
    run: (m, from, to, time) => `${m} ${from}→${to} delle ${time}`,
    runs: (list) => ` Corse consigliate in quella fascia: ${list}.`,
    stillHard: " Anche nel momento migliore il mare resta impegnativo: aliscafi a rischio, valuta la nave o un altro giorno.",
    worst: (when, time, h) => ` Le ore più difficili sono ${when} verso le ${time} (onda ${h} m): se puoi, non partire in quel momento.`,
    best: (day, h, w) => `Nei prossimi giorni il giorno migliore per viaggiare è ${day}, con onda massima di ${h} metri${w ? ` e vento fino a ${w} km/h` : ""}. `,
    risky: (list) => `Giorni a rischio per gli aliscafi: ${list}. In quei giorni la nave è più affidabile, oppure conviene spostare il viaggio. `,
    rough: (list) => `Mare mosso ${list}: aliscafi probabilmente attivi ma con movimento a bordo. `,
    calm: (list) => `Mare calmo anche ${list}. `,
    close: "Ricorda che sono le compagnie a confermare o sospendere le corse: controlla sempre gli avvisi prima di andare al porto.",
  },
  en: {
    sea: ["the sea is almost flat", "the sea is slight, with small waves", "the sea is slight, with medium waves", "the sea is rough", "the sea is very rough", "the sea is high"],
    and: "and",
    today: "today",
    tomorrow: "tomorrow",
    place: "this place",
    noData: (n) => `No marine data is available for ${n}: the place seems to be inland or outside coverage. Search for a port or a point on the coast to see waves, wind and travel advice.`,
    now: (n, sea, h, dir, w, g, label) =>
      `In ${n} ${sea}: waves of ${h} metres, wind from ${dir} at ${w} km/h${g ? ` with gusts up to ${g} km/h` : ""}. For anyone travelling by sea, conditions right now are: ${label}.`,
    allCalm: "Calm sea for the whole of the next 24 hours: any sailing is fine, by hydrofoil or ship.",
    window: (when, a, b, h, w) =>
      `In the next 24 hours the calmest time to go to sea is ${when} between ${a} and ${b}: waves around ${h} metres${w ? ` and wind around ${w} km/h` : ""}.`,
    run: (m, from, to, time) => `${m} ${from}→${to} at ${time}`,
    runs: (list) => ` Recommended sailings in that window: ${list}.`,
    stillHard: " Even at the best time the sea remains rough: hydrofoils at risk, consider the ship or another day.",
    worst: (when, time, h) => ` The roughest hours are ${when} around ${time} (waves ${h} m): if you can, don't leave then.`,
    best: (day, h, w) => `Over the coming days the best day to travel is ${day}, with a maximum wave of ${h} metres${w ? ` and wind up to ${w} km/h` : ""}. `,
    risky: (list) => `Days at risk for hydrofoils: ${list}. On those days the ship is more reliable, or it's better to move your trip. `,
    rough: (list) => `Choppy sea on ${list}: hydrofoils probably running but with movement on board. `,
    calm: (list) => `Calm sea also on ${list}. `,
    close: "Remember that it is the companies that confirm or cancel sailings: always check the notices before going to the port.",
  },
  de: {
    sea: ["ist die See fast glatt", "ist die See leicht bewegt, mit kleinen Wellen", "ist die See leicht bewegt, mit mittelhohen Wellen", "ist die See bewegt", "ist die See sehr bewegt", "ist die See stürmisch"],
    and: "und",
    today: "heute",
    tomorrow: "morgen",
    place: "diesen Ort",
    noData: (n) => `Für ${n} liegen keine Meeresdaten vor: Der Ort scheint im Landesinneren oder außerhalb der Abdeckung zu liegen. Suche einen Hafen oder einen Küstenort, um Wellen, Wind und Reisetipps zu sehen.`,
    now: (n, sea, h, dir, w, g, label) =>
      `In ${n} ${sea}: Wellen von ${h} Metern, Wind aus ${dir} mit ${w} km/h${g ? ` und Böen bis ${g} km/h` : ""}. Für Reisende auf dem Seeweg ist die Lage gerade: ${label}.`,
    allCalm: "Ruhige See in den gesamten nächsten 24 Stunden: Jede Verbindung passt, ob mit Tragflügelboot oder Schiff.",
    window: (when, a, b, h, w) =>
      `In den nächsten 24 Stunden ist die ruhigste Zeit für eine Überfahrt ${when} zwischen ${a} und ${b} Uhr: Wellen um ${h} Meter${w ? ` und Wind um ${w} km/h` : ""}.`,
    run: (m, from, to, time) => `${m} ${from}→${to} um ${time}`,
    runs: (list) => ` Empfohlene Verbindungen in diesem Zeitraum: ${list}.`,
    stillHard: " Selbst zum besten Zeitpunkt bleibt die See schwierig: Tragflügelboote gefährdet, ziehe das Schiff oder einen anderen Tag in Betracht.",
    worst: (when, time, h) => ` Am schwierigsten wird es ${when} gegen ${time} Uhr (Wellen ${h} m): Fahre dann möglichst nicht los.`,
    best: (day, h, w) => `In den kommenden Tagen ist ${day} der beste Reisetag, mit maximal ${h} Metern Welle${w ? ` und Wind bis ${w} km/h` : ""}. `,
    risky: (list) => `Riskante Tage für Tragflügelboote: ${list}. An diesen Tagen ist das Schiff zuverlässiger, oder du verschiebst die Reise besser. `,
    rough: (list) => `Bewegte See am ${list}: Tragflügelboote fahren wahrscheinlich, aber mit Bewegung an Bord. `,
    calm: (list) => `Ruhige See auch am ${list}. `,
    close: "Denk daran: Die Reedereien bestätigen oder streichen die Fahrten – prüfe vor dem Weg zum Hafen immer die Hinweise.",
  },
  fr: {
    sea: ["la mer est presque plate", "la mer est peu agitée, avec de petites vagues", "la mer est peu agitée, avec des vagues moyennes", "la mer est agitée", "la mer est très agitée", "la mer est forte"],
    and: "et",
    today: "aujourd'hui",
    tomorrow: "demain",
    place: "ce lieu",
    noData: (n) => `Aucune donnée marine n'est disponible pour ${n} : le lieu semble être à l'intérieur des terres ou hors couverture. Cherchez un port ou un point sur la côte pour voir vagues, vent et conseils de voyage.`,
    now: (n, sea, h, dir, w, g, label) =>
      `À ${n}, ${sea} : vagues de ${h} mètres, vent de ${dir} à ${w} km/h${g ? ` avec des rafales jusqu'à ${g} km/h` : ""}. Pour qui doit se déplacer par la mer, la situation actuelle est : ${label}.`,
    allCalm: "Mer calme pendant les prochaines 24 heures : toutes les traversées conviennent, en hydroglisseur comme en navire.",
    window: (when, a, b, h, w) =>
      `Dans les prochaines 24 heures, le moment le plus calme pour prendre la mer est ${when} entre ${a} et ${b} : vagues d'environ ${h} mètres${w ? ` et vent autour de ${w} km/h` : ""}.`,
    run: (m, from, to, time) => `${m} ${from}→${to} de ${time}`,
    runs: (list) => ` Traversées conseillées sur ce créneau : ${list}.`,
    stillHard: " Même au meilleur moment, la mer reste difficile : hydroglisseurs menacés, envisagez le navire ou un autre jour.",
    worst: (when, time, h) => ` Les heures les plus difficiles sont ${when} vers ${time} (vagues de ${h} m) : si possible, ne partez pas à ce moment-là.`,
    best: (day, h, w) => `Dans les prochains jours, le meilleur jour pour voyager est ${day}, avec une vague maximale de ${h} mètres${w ? ` et un vent jusqu'à ${w} km/h` : ""}. `,
    risky: (list) => `Jours à risque pour les hydroglisseurs : ${list}. Ces jours-là, le navire est plus fiable, ou mieux vaut décaler le voyage. `,
    rough: (list) => `Mer agitée ${list} : hydroglisseurs probablement en service, mais avec du mouvement à bord. `,
    calm: (list) => `Mer calme aussi ${list}. `,
    close: "N'oubliez pas que ce sont les compagnies qui confirment ou annulent les traversées : consultez toujours les avis avant d'aller au port.",
  },
};

const seaIndex = (h) => (h < 0.3 ? 0 : h < 0.8 ? 1 : h < 1.5 ? 2 : h < 2.5 ? 3 : h < 4 ? 4 : 5);
const hourOf = (t) => Number(String(t).slice(11, 13));
const hh = (n) => `${String(n % 24).padStart(2, "0")}:00`;
const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

function joinList(items, and) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;
}

const dayName = (d) => `${dayFullLabel(d.date)} ${dateLabel(d.date)}`;

// Fascia di 3 ore (tra le 6 e le 22) con il mare più tranquillo.
function calmestWindow(hours) {
  let best = null;
  for (let i = 0; i + 2 < hours.length; i++) {
    const win = hours.slice(i, i + 3);
    if (win.some((x) => x.waveHeight == null)) continue;
    if (win.some((x) => hourOf(x.time) < 6 || hourOf(x.time) > 21)) continue;
    if (win.some((x) => String(x.time).slice(0, 10) !== String(win[0].time).slice(0, 10))) continue;
    const scores = win.map((x) => seaRating({ waveHeight: x.waveHeight, windSpeed: x.windSpeed }).score);
    const score = avg(scores);
    if (!best || score < best.score - 0.001) {
      best = {
        date: String(win[0].time).slice(0, 10),
        startHour: hourOf(win[0].time),
        endHour: hourOf(win[2].time) + 1,
        score,
        waveHeight: avg(win.map((x) => x.waveHeight)),
        windSpeed: avg(win.map((x) => x.windSpeed).filter((v) => v != null)),
      };
    }
  }
  return best;
}

export function buildNarrative(report) {
  const T = P[getLang()] || P.it;
  const current = report?.current;
  const hourly = report?.hourly || [];
  const daily = report?.daily || [];
  const name = report?.place?.name || T.place;
  const h = current?.waveHeight;
  const eolie = isEolieArea(report?.place);

  if (h == null) return T.noData(name);

  const rating = seaRating({ waveHeight: h, windSpeed: current?.windSpeed });
  const p1 = T.now(
    name,
    T.sea[seaIndex(h)],
    fmt(h, 1),
    dirLabel(current?.windDirection),
    fmt(kmh(current?.windSpeed), 0),
    current?.windGusts != null ? fmt(kmh(current.windGusts), 0) : null,
    rating.label.toLowerCase(),
  );

  // Prossime 24 ore a partire dall'ora attuale.
  const nowKey = String(report?.updatedAt || "").slice(0, 13);
  const startIdx = Math.max(0, hourly.findIndex((x) => String(x.time).slice(0, 13) === nowKey));
  const next24 = hourly.slice(startIdx, startIdx + 24);
  const today = String(report?.updatedAt || next24[0]?.time || "").slice(0, 10);
  const nowTime = String(report?.updatedAt || "").slice(11, 16);
  const whenOf = (iso) => (String(iso).slice(0, 10) === today ? T.today : T.tomorrow);

  const window = calmestWindow(next24);
  const levels = next24
    .filter((x) => x.waveHeight != null)
    .map((x) => ({ ...x, level: seaRating({ waveHeight: x.waveHeight, windSpeed: x.windSpeed }).level }));
  let p2 = "";

  if (levels.length && levels.every((x) => x.level === 0)) {
    p2 = T.allCalm;
  } else if (window) {
    const wRating = seaRating({ waveHeight: window.waveHeight, windSpeed: window.windSpeed });
    p2 = T.window(
      whenOf(window.date),
      hh(window.startHour),
      hh(window.endHour),
      fmt(window.waveHeight, 1),
      window.windSpeed != null ? fmt(kmh(window.windSpeed), 0) : null,
    );

    if (eolie) {
      const runs = departuresForDay(hourly, window.date)
        .flatMap((leg) => leg.departures.map((d) => ({ ...d, from: leg.from, to: leg.to })))
        .filter((d) => {
          const hr = Number(d.time.slice(0, 2));
          if (hr < window.startHour || hr >= window.endHour) return false;
          if (window.date === today && nowTime && d.time < nowTime) return false;
          return d.level != null && d.level <= 2;
        })
        .slice(0, 4)
        .map((d) => T.run(meansLabel(d.means, { lower: true }), d.from, d.to, d.time));
      if (runs.length) p2 += T.runs(joinList(runs, T.and));
    }

    if (wRating.level >= 3) p2 += T.stillHard;

    const worst = levels.reduce((a, b) => (b.waveHeight > (a?.waveHeight ?? -1) ? b : a), null);
    if (worst && worst.level >= 2 && worst.level > wRating.level) {
      p2 += T.worst(whenOf(worst.time), String(worst.time).slice(11, 16), fmt(worst.waveHeight, 1));
    }
  }

  // Prossimi giorni.
  const days = daily
    .slice(1)
    .filter((d) => d.waveHeightMax != null)
    .map((d) => ({ ...d, r: seaRating({ waveHeight: d.waveHeightMax, windSpeed: d.windMax }) }));
  let p3 = "";
  if (days.length) {
    const best = days.reduce((a, b) => (b.r.score < a.r.score ? b : a));
    p3 += T.best(dayName(best), fmt(best.waveHeightMax, 1), best.windMax != null ? fmt(kmh(best.windMax), 0) : null);

    const risky = days.filter((d) => d.r.level >= 3);
    const rough = days.filter((d) => d.r.level === 2 && d.date !== best.date);
    const calm = days.filter((d) => d.r.level === 0 && d.date !== best.date);

    if (risky.length) p3 += T.risky(joinList(risky.slice(0, 3).map(dayName), T.and));
    if (rough.length) p3 += T.rough(joinList(rough.slice(0, 3).map(dayName), T.and));
    if (calm.length) p3 += T.calm(joinList(calm.slice(0, 3).map(dayName), T.and));
  }

  p3 += T.close;

  return [p1, p2, p3.trim()].filter(Boolean).join("\n\n");
}
