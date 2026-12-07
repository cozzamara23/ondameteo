import { ArrowRight, Sailboat, Ship } from "lucide-react";
import { seaRating, toneClass } from "@/lib/seaFormat";
import { addDays, departuresForDay, isEolieArea, markBest } from "@/lib/travelAdvice";
import { meansLabel, tr, useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";

// Il giudizio sulle corse arriva con l'etichetta italiana: lo riporto alla lingua scelta.
function outlookText(outlook) {
  for (let i = 0; i <= 4; i++) if (tr(`outlook.${i}`, null, "it") === outlook?.label) return tr(`outlook.${i}`);
  return outlook?.label || "";
}

// Prima corsa consigliata (mare più tranquillo) ancora da fare oggi, altrimenti domani.
function nextRecommended(report) {
  const hourly = report?.hourly || [];
  const nowKey = String(report?.updatedAt || hourly[0]?.time || "");
  const today = nowKey.slice(0, 10);
  const nowTime = nowKey.slice(11, 16);
  if (!today) return null;
  for (const [i, date] of [today, addDays(today, 1)].entries()) {
    const all = departuresForDay(hourly, date).flatMap((leg) =>
      leg.departures.map((d) => ({ ...d, from: leg.from, to: leg.to })),
    );
    const upcoming = i === 0 && nowTime ? all.filter((d) => d.time >= nowTime) : all;
    const best = markBest(upcoming)
      .filter((d) => d.best)
      .sort((a, b) => a.time.localeCompare(b.time))[0];
    if (best) return { ...best, tomorrow: i === 1 };
  }
  return null;
}

export default function TodaySummary({ report }) {
  const { lang } = useT();
  const current = report?.current;
  const rating = seaRating({ waveHeight: current?.waveHeight, windSpeed: current?.windSpeed });
  const eolie = isEolieArea(report?.place) && current?.waveHeight != null;
  const next = eolie ? nextRecommended(report) : null;
  const Icon = next && /nave/i.test(next.means) ? Ship : Sailboat;

  return (
    <section className="rounded-[2rem] bg-card p-5 soft-shadow sm:p-7" aria-labelledby="today-title">
      <p id="today-title" className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {tx("today.kicker", null, lang)}
      </p>

      <div className={`mt-3 grid gap-4 ${eolie ? "md:grid-cols-12" : ""}`}>
        {/* Mare adesso */}
        <div className={eolie ? "md:col-span-3" : ""}>
          <p className="text-xs text-muted-foreground">{tx("today.sea", null, lang)}</p>
          <span
            className={`mt-2 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-display text-lg font-semibold ${toneClass(rating.tone)}`}
          >
            <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
            {rating.label}
          </span>
        </div>

        {/* Prossima corsa consigliata */}
        {eolie ? (
          <div className="md:col-span-5 md:border-l md:border-border md:pl-5">
            <p className="text-xs text-muted-foreground">
              {tx(next?.tomorrow ? "today.nextTomorrow" : "today.next", null, lang)}
            </p>
            {next ? (
              <div className="mt-2">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-xl font-semibold leading-tight text-foreground">
                  <Icon className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                  <span className="tnum">{next.time}</span>
                  <span className="text-base font-medium text-foreground/80">
                    {meansLabel(next.means)} {next.from}
                  </span>
                  <ArrowRight className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span className="text-base font-medium text-foreground/80">{next.to}</span>
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {next.outlook ? (
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${toneClass(next.outlook.tone)}`}>
                      {outlookText(next.outlook)}
                    </span>
                  ) : null}
                  <a href="#corse" className="text-xs font-semibold text-accent underline-offset-2 hover:underline">
                    {tx("today.allTrips", null, lang)}
                  </a>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-foreground/80">{tx("today.none", null, lang)}</p>
            )}
          </div>
        ) : null}


      </div>
    </section>
  );
}
