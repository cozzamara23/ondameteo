import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, MessageCircle, Sailboat, Ship, ThumbsUp } from "lucide-react";
import { dateLabel, dayLabel, fmt, kmh, seaRating, toneClass } from "@/lib/seaFormat";
import { departuresForDay, effectiveLevel, markBest, OUTLOOK } from "@/lib/travelAdvice";
import { ROUTES } from "@/lib/tripRoutes";
import { portById } from "@/lib/tripPlanner";
import { localizeItDate, meansLabel, tr, useT } from "@/lib/i18n";
import TravelSearch from "@/components/sea/TravelSearch";
import DestinationRow from "@/components/sea/DestinationRow";
import { tx } from "@/lib/i18n-extra";
import { useIsMobile } from "@/hooks/use-mobile";

// Il giudizio arriva con l'etichetta italiana: lo riporto alla lingua scelta.
function outlookText(outlook, t) {
  for (let i = 0; i <= 4; i++) if (tr(`outlook.${i}`, null, "it") === outlook?.label) return t(`outlook.${i}`);
  return outlook?.label;
}

function OutlookChip({ d, className = "" }) {
  const { t } = useT();
  return d.outlook ? (
    <span
      className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${toneClass(d.outlook.tone)} ${className}`}
    >
      {outlookText(d.outlook, t)}
    </span>
  ) : (
    <span className={`shrink-0 text-[10px] text-muted-foreground ${className}`}>{t("tp.na")}</span>
  );
}

function DepartureRow({ d }) {
  const { t } = useT();
  const Icon = /nave/i.test(d.means) ? Ship : Sailboat;
  return (
    <li
      className={`flex items-start gap-3 py-2.5 sm:items-center ${d.best ? "-mx-3 rounded-[14px] bg-[#DDEEE4]/60 px-3 ring-1 ring-[#2E7D5B]/25" : ""}`}
    >
      <span className="w-12 shrink-0 font-display text-base font-semibold text-foreground tnum">{d.time}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-medium text-foreground">
          <Icon className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
          <span>{meansLabel(d.means)}</span>
          {d.best ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2E7D5B] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
              <ThumbsUp className="h-2.5 w-2.5" aria-hidden="true" />
              {t("tp.recommended")}
            </span>
          ) : null}
        </span>
        <span className="block text-[11px] text-muted-foreground tnum">
          {d.operator}
          {d.waveHeight != null ? ` · ${t("tp.wave", { v: fmt(d.waveHeight, 1) })}` : ""}
          {d.windSpeed != null ? ` · ${t("tp.wind", { v: fmt(kmh(d.windSpeed), 0) })}` : ""}
        </span>
        {/* Da telefono il giudizio va sotto, così niente esce dal riquadro. */}
        <OutlookChip d={d} className="mt-1.5 sm:hidden" />
      </span>
      <OutlookChip d={d} className="hidden sm:inline-flex" />
    </li>
  );
}

const routeKey = (r) => `${r.from}-${r.to}-${r.operator}-${r.means}`;

export default function TravelPlanner({ report }) {
  const { t, lang } = useT();
  const hourly = report?.hourly || [];
  const nowKey = String(report?.updatedAt || hourly[0]?.time || "");
  const today = nowKey.slice(0, 10);
  const nowTime = nowKey.slice(11, 16);

  const [mode, setMode] = useState("data");
  const [fromId, setFromId] = useState("milazzo");
  const [toId, setToId] = useState("lipari");
  const [date, setDate] = useState(today);
  const [means, setMeans] = useState("tutti");
  // Sul telefono: solo le prossime 3 corse per tratta, le altre con "Mostra tutte".
  const isMobile = useIsMobile();
  const [allTrips, setAllTrips] = useState(false);

  const keepsMeans = (label) => means === "tutti" || (means === "nave" ? /nave/i.test(label) : !/nave/i.test(label));

  const legs = useMemo(() => {
    if (mode !== "data" || !date) return [];
    return departuresForDay(hourly, date, [[fromId, toId]]).map((leg) => {
      const list = date === today && nowTime ? leg.departures.filter((d) => d.time >= nowTime) : leg.departures;
      return { ...leg, departures: markBest(list.filter((d) => keepsMeans(d.means))) };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hourly, date, mode, fromId, toId, today, nowTime, means]);

  const noon = hourly.find((h) => String(h.time).slice(0, 13) === `${date}T12`) || null;
  const base = seaRating({ waveHeight: noon?.waveHeight, windSpeed: noon?.windSpeed });
  const outlookFor = (route) => {
    const level = effectiveLevel(base.level, route.means);
    return level == null ? null : OUTLOOK[level];
  };

  const direct = useMemo(
    () => ROUTES.filter((r) => r.from === fromId && r.to === toId && keepsMeans(r.means)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fromId, toId, means],
  );
  const inbound = useMemo(
    () => ROUTES.filter((r) => r.to === toId && keepsMeans(r.means)).sort((a, b) => a.minutes - b.minutes),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toId, means],
  );

  const all = legs.flatMap((leg) => leg.departures);
  const allRisky = all.length > 0 && all.every((d) => d.level != null && d.level >= 3);
  const validFrom = legs[0]?.validFrom;
  const fromName = portById(fromId)?.name;
  const toName = portById(toId)?.name;

  return (
    <section className="rounded-[2rem] bg-card p-6 sm:p-8" lang={lang}>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{t("tp.kicker")}</p>
        <h2 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-foreground">
          {t("tp.title")}
        </h2>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">{t("tp.desc")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href="https://wa.me/393280318861"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#168A58] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#116F46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168A58] focus-visible:ring-offset-2"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {tx("book.ticket", null, lang)}
          </a>
          <a
            href="https://t.me/PrenotazioniLibertyLines"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0B4F4C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#083D3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F4C] focus-visible:ring-offset-2"
          >
            {tx("book.telegram", null, lang)}
          </a>
        </div>
      </div>

      <TravelSearch
        mode={mode}
        onMode={setMode}
        fromId={fromId}
        onFrom={setFromId}
        toId={toId}
        onTo={setToId}
        date={date}
        onDate={setDate}
        means={means}
        onMeans={setMeans}
      />

      <p
        data-pdf-show
        className="mt-4 hidden text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground"
      >
        {dayLabel(date)} {dateLabel(date)} ·{" "}
        {mode === "data" ? t("tp.fromTo", { from: fromName, to: toName }) : t("tp.toAll", { to: toName })}
        {means === "aliscafo" ? t("tp.onlyHydro") : means === "nave" ? t("tp.onlyShip") : ""}
      </p>

      {mode === "data" ? (
        <>
          {allRisky ? (
            <div className="mt-5 flex items-start gap-3 rounded-[18px] bg-[#F7DDD6] px-4 py-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{t("tp.allRisky")}</p>
            </div>
          ) : null}

          {legs.length ? (
            <div className={`mt-6 grid gap-4 ${legs.length > 1 ? "lg:grid-cols-2" : ""}`}>
              {legs.map((leg) => (
                <div key={`${leg.from}-${leg.to}`} className="rounded-[24px] border border-border bg-background px-5 py-4">
                  <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
                    {leg.from}
                    <ArrowRight className="h-4 w-4 text-accent" aria-hidden="true" />
                    {leg.to}
                  </h3>
                  {leg.departures.length ? (
                    <>
                      <ul className="mt-2 divide-y divide-border/70">
                        {(isMobile && !allTrips ? leg.departures.slice(0, 3) : leg.departures).map((d) => (
                          <DepartureRow key={d.key} d={d} />
                        ))}
                      </ul>
                      {isMobile && leg.departures.length > 3 ? (
                        <button
                          type="button"
                          onClick={() => setAllTrips((v) => !v)}
                          aria-expanded={allTrips}
                          className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-4"
                        >
                          {allTrips ? tx("m.fewerTrips", null, lang) : tx("m.allTrips", { n: leg.departures.length }, lang)}
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <p className="mt-3 rounded-[16px] bg-secondary/60 px-4 py-3 text-sm text-muted-foreground">
                      {means !== "tutti" ? t("tp.noneMeans") : date === today ? t("tp.noneToday") : t("tp.none")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-[24px] border border-border bg-background px-5 py-4">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
                {fromName}
                <ArrowRight className="h-4 w-4 text-accent" aria-hidden="true" />
                {toName}
              </h3>
              {direct.length ? (
                <>
                  <p className="mt-1 text-xs text-muted-foreground">{t("tp.noTimes")}</p>
                  <ul className="mt-2 divide-y divide-border/70">
                    {direct.map((r) => (
                      <DestinationRow key={routeKey(r)} route={r} outlook={outlookFor(r)} />
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mt-3 rounded-[16px] bg-secondary/60 px-4 py-3 text-sm text-muted-foreground">
                  {t("tp.noDirect")}
                </p>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="mt-6 rounded-[24px] border border-border bg-background px-5 py-4">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            {t("tp.fromWhere", { to: toName })}
          </h3>
          {inbound.length ? (
            <ul className="mt-2 divide-y divide-border/70">
              {inbound.map((r) => (
                <DestinationRow key={routeKey(r)} route={r} outlook={outlookFor(r)} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-[16px] bg-secondary/60 px-4 py-3 text-sm text-muted-foreground">
              {t("tp.noDirectPort")}
            </p>
          )}
        </div>
      )}

      <p className="mt-5 text-[11px] leading-relaxed text-muted-foreground">
        {t("tp.foot")}
        {validFrom ? t("tp.valid", { d: localizeItDate(validFrom) }) : ""}
      </p>
    </section>
  );
}
