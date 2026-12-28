import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ChevronDown, MapPin, RefreshCw } from "lucide-react";
import TopBar from "@/components/sea/TopBar";
import TodaySummary from "@/components/sea/TodaySummary";
import HeroWave from "@/components/sea/HeroWave";
import WaveChart from "@/components/sea/WaveChart";
import ForecastNarrative from "@/components/sea/ForecastNarrative";
import OceanMetrics from "@/components/sea/OceanMetrics";
import WindfinderForecast from "@/components/sea/WindfinderForecast";
import OpenMeteoComparison from "@/components/sea/OpenMeteoComparison";
import PdfExport from "@/components/sea/PdfExport";
import { fetchOpenMeteoLive, withOpenMeteoWaves } from "@/lib/openMeteoPrimary";
import TravelPlanner from "@/components/sea/TravelPlanner";
import { useIsMobile } from "@/hooks/use-mobile";
import HydrofoilSeas from "@/components/sea/HydrofoilSeas";
import SiteFooter from "@/components/sea/SiteFooter";
import { POPULAR_SPOTS } from "@/lib/seaDefaults";
import {
  addRecentPlace,
  clearRecentPlaces,
  isSamePlace,
  placeToSearch,
  readFavorite,
  readRecentPlaces,
  writeFavorite,
} from "@/lib/seaPlaces";
import { buildNarrative } from "@/lib/seaNarrative";
import { weatherInfo } from "@/lib/seaFormat";
import { isEolieArea } from "@/lib/travelAdvice";
import { LangProvider, localeOf, useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";

// Sezioni del PDF, nell'ordine in cui compaiono nel documento.
const PDF_BLOCKS = [
  { id: "onde", labelKey: "blk.onde" },
  { id: "grafico", labelKey: "blk.grafico" },
  { id: "previsione", labelKey: "blk.previsione" },
  { id: "giorni", labelKey: "blk.giorni" },
  { id: "partenze", labelKey: "blk.partenze" },
  { id: "dati", labelKey: "blk.dati", defaultOn: false },
  { id: "aliscafi", labelKey: "blk.aliscafi" },
];

const toNum = (v) => {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

export const Route = createFileRoute("/")({
  validateSearch: (search) => ({
    lat: toNum(search.lat),
    lon: toNum(search.lon),
    nome: search.nome ? String(search.nome) : undefined,
    regione: search.regione ? String(search.regione) : undefined,
    paese: search.paese ? String(search.paese) : undefined,
  }),
  loaderDeps: ({ search }) => ({
    lat: search.lat,
    lon: search.lon,
    nome: search.nome,
  }),
  loader: async ({ deps }) => {
    const spot = POPULAR_SPOTS.find((item) =>
      (deps.nome && item.name.toLowerCase() === deps.nome.toLowerCase()) ||
      (deps.lat != null && deps.lon != null && Math.abs(item.latitude - deps.lat) < 0.02 && Math.abs(item.longitude - deps.lon) < 0.02),
    ) || POPULAR_SPOTS[0];
    const url = `${import.meta.env.BASE_URL}forecasts/${spot.id}.json`;
    let report;
    let openMeteo = null;
    try {
      const alternativeResponse = await fetch(import.meta.env.BASE_URL + 'forecasts/open-meteo/' + spot.id + '.json', { cache: 'no-cache' });
      if (alternativeResponse.ok) openMeteo = await alternativeResponse.json();
    } catch {
      // La fonte alternativa è facoltativa: Copernicus resta sempre disponibile.
    }
    try {
      const response = await fetch(url, { cache: "no-cache" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      report = await response.json();
    } catch {
      report = createPendingReport(spot);
    }
    const readTelegram = async (key, channelUrl) => {
      try {
        const response = await fetch(import.meta.env.BASE_URL + "telegram/" + key + ".json", { cache: "no-cache" });
        if (!response.ok) throw new Error("Telegram feed unavailable");
        return await response.json();
      } catch {
        return { items: [], channelUrl, failed: true };
      }
    };
    const eoltravel = await readTelegram("eoltravel", "https://t.me/eoltravel");
    return { report, openMeteo, eoltravel };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.report?.place?.name ? `${loaderData.report.place.name} — Mare e traghetti | OndaMeteo` : "OndaMeteo — Mare e traghetti" },
      { name: "description", content: "Onde, vento e condizioni del mare per le isole Eolie e Milazzo, con previsioni marine e meteo." },
    ],
  }),
  component: HomePage,
});

function createPendingReport(place) {
  return {
    place,
    fetchedAt: null,
    updatedAt: null,
    current: {},
    hourly: [],
    daily: [],
    partial: { marine: true, weather: true, weatherStale: false, marineStale: false, pending: true },
    marineInfo: { source: "in attesa", point: place.id || null },
  };
}

function HomePage() {
  return (
    <LangProvider>
      <HomeContent />
    </LangProvider>
  );
}

// Altezza della barra in alto, per agganciare sotto di lei la barra delle sezioni.
function useHeaderHeight() {
  const [height, setHeight] = useState(72);
  useEffect(() => {
    const el = document.querySelector("header");
    if (!el) return undefined;
    const update = () => setHeight(el.offsetHeight);
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return height;
}

// Scorciatoie alle sezioni: resta in vista mentre si scorre la pagina.
function SectionNav({ items, top, lang }) {
  return (
    <nav
      data-pdf-ignore="true"
      aria-label={tx("nav.aria", null, lang)}
      className="sticky z-30 -mx-5 mt-8 border-b border-[#0B4F4C] px-5 py-2 sm:-mx-8 sm:px-8 lg:-mx-16 lg:px-16"
      style={{ top, backgroundColor: "#0B4F4C" }}
    >
      <ul className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <a
              href={`#${item.id}`}
              className="inline-flex h-11 items-center rounded-full border border-white/25 px-4 text-xs font-semibold sm:h-9 sm:text-[11px] uppercase tracking-[0.1em] text-white transition hover:bg-white hover:text-[#0B4F4C]"
              style={{ backgroundColor: "rgba(255,255,255,0.10)" }}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function HomeContent() {
  const { t, lang } = useT();
  const { report: loadedReport, openMeteo: loadedOpenMeteo, eoltravel } = Route.useLoaderData();
  const [forecastData, setForecastData] = useState({ report: loadedReport, openMeteo: loadedOpenMeteo });
  const copernicusReport = forecastData.report;
  const openMeteo = forecastData.openMeteo;
  // Altezza onde principale da Open-Meteo (come su Base44), Copernicus come riserva e confronto.
  const report = useMemo(() => withOpenMeteoWaves(copernicusReport, openMeteo), [copernicusReport, openMeteo]);
  const navigate = useNavigate();
  const [showMore, setShowMore] = useState(false);
  const [noticeData, setNoticeData] = useState({ eoltravel });
  const [expandedTelegramPosts, setExpandedTelegramPosts] = useState({});
  const isMobile = useIsMobile();
  const [refreshingNotices, setRefreshingNotices] = useState(false);
  const [noticeRefreshTime, setNoticeRefreshTime] = useState(null);
  const [noticeRefreshOutcome, setNoticeRefreshOutcome] = useState(null);
  const [noticeRefreshError, setNoticeRefreshError] = useState(false);
  const headerHeight = useHeaderHeight();

  useEffect(() => {
    setNoticeData({ eoltravel });
  }, [eoltravel]);

  useEffect(() => {
    setForecastData({ report: loadedReport, openMeteo: loadedOpenMeteo });
  }, [loadedReport, loadedOpenMeteo]);

  // Dati Open-Meteo freschi direttamente dal browser, all'apertura e ogni 30 minuti.
  const livePlace = loadedReport?.place;
  useEffect(() => {
    if (!livePlace?.latitude) return undefined;
    let stop = false;
    const ctrl = new AbortController();
    const load = async () => {
      try {
        const live = await fetchOpenMeteoLive({ ...livePlace, placeId: livePlace.id }, loadedOpenMeteo, ctrl.signal);
        if (!stop) setForecastData((prev) => ({ ...prev, openMeteo: live }));
      } catch {
        // Restano i dati pubblicati da GitHub.
      }
    };
    load();
    const timer = setInterval(load, 30 * 60 * 1000);
    return () => {
      stop = true;
      ctrl.abort();
      clearInterval(timer);
    };
  }, [livePlace?.id, livePlace?.latitude, livePlace?.longitude]);

  const refreshNotices = async () => {
    if (refreshingNotices) return;
    setRefreshingNotices(true);
    setNoticeRefreshError(false);
    setNoticeRefreshOutcome(null);
    const previousCopernicusAt = forecastData.report?.fetchedAt || null;
    const previousOpenMeteoAt = forecastData.openMeteo?.fetchedAt || null;
    try {
      const readFeed = async (key) => {
        const response = await fetch(
          `${import.meta.env.BASE_URL}telegram/${key}.json?refresh=${Date.now()}`,
          { cache: "no-store" },
        );
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      };
      const placeId = report?.place?.id || "lipari";
      const readJson = async (path) => {
        const response = await fetch(`${import.meta.env.BASE_URL}${path}?refresh=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      };
      const [nextEoltravel, nextReport, nextOpenMeteo] = await Promise.all([
        readFeed("eoltravel"),
        readJson(`forecasts/${placeId}.json`),
        fetchOpenMeteoLive({ ...(report?.place || {}), placeId }, openMeteo)
          .catch(() => readJson(`forecasts/open-meteo/${placeId}.json`))
          .catch(() => openMeteo),
      ]);
      setNoticeData({ eoltravel: nextEoltravel });
      setForecastData({ report: nextReport, openMeteo: nextOpenMeteo });
      const copernicusNew = Boolean(nextReport?.fetchedAt && nextReport.fetchedAt !== previousCopernicusAt);
      const openMeteoNew = Boolean(nextOpenMeteo?.fetchedAt && nextOpenMeteo.fetchedAt !== previousOpenMeteoAt);
      setNoticeRefreshOutcome({ copernicusNew, openMeteoNew });
      setNoticeRefreshTime(new Date());
    } catch {
      setNoticeRefreshError(true);
    } finally {
      setRefreshingNotices(false);
    }
  };

  const currentLabel = [report?.place?.name, report?.place?.admin1].filter(Boolean).join(", ");
  const [query, setQuery] = useState(currentLabel);
  const [results, setResults] = useState(POPULAR_SPOTS);
  const [searching, setSearching] = useState(false);
  const search = Route.useSearch();
  const [recents, setRecents] = useState([]);
  const [favorite, setFavorite] = useState(null);
  const printRef = useRef(null);

  useEffect(() => {
    setRecents(readRecentPlaces());
    setFavorite(readFavorite());
  }, []);

  // Senza località nell'URL apre la preferita scelta dall'utente.
  useEffect(() => {
    if (search.lat != null || search.lon != null) return;
    if (!favorite) return;
    navigate({ to: "/", search: placeToSearch(favorite), replace: true });
  }, [favorite, search.lat, search.lon, navigate]);

  const toggleFavorite = (spot) => {
    const next = isSamePlace(spot, favorite) ? null : spot;
    writeFavorite(next);
    setFavorite(next);
  };

  const clearRecents = () => setRecents(clearRecentPlaces());

  useEffect(() => {
    setQuery(currentLabel);
  }, [currentLabel]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(POPULAR_SPOTS);
      setSearching(false);
      return;
    }
    const timer = setTimeout(() => {
      const normalized = q.toLocaleLowerCase("it");
      setResults(POPULAR_SPOTS.filter((spot) =>
        `${spot.name} ${spot.admin1} ${spot.country}`.toLocaleLowerCase("it").includes(normalized),
      ));
      setSearching(false);
    }, 120);
    return () => clearTimeout(timer);
  }, [query]);

  const selectSpot = (spot) => {
    if (!spot) return;
    setRecents(addRecentPlace(spot));
    navigate({
      to: "/",
      search: {
        lat: spot.latitude,
        lon: spot.longitude,
        nome: spot.name,
        regione: spot.admin1 || undefined,
        paese: spot.country || undefined,
      },
    });
  };

  const fetchedLabel = useMemo(() => {
    if (!report?.fetchedAt) return null;
    const d = new Date(report.fetchedAt);
    if (Number.isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat(localeOf(lang), {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Rome",
    }).format(d);
  }, [report?.fetchedAt, lang]);
  const fetchedAtMs = report?.fetchedAt ? new Date(report.fetchedAt).getTime() : NaN;
  const dataIsOld = !report?.partial?.pending && (!Number.isFinite(fetchedAtMs) || Date.now() - fetchedAtMs > 18 * 60 * 60 * 1000);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const narrative = useMemo(() => buildNarrative(report), [report, lang]);
  const current = report?.current;
  const info = weatherInfo(current?.weatherCode);
  const noMarine = current?.waveHeight == null;
  const showTravel = !noMarine && isEolieArea(report?.place);

  const startIndex = useMemo(() => {
    const hours = report?.hourly || [];
    const key = String(report?.updatedAt || "").slice(0, 13);
    const i = hours.findIndex((h) => h.time.slice(0, 13) === key);
    return i > 0 ? i : 0;
  }, [report]);

  // Sezione settimana Open-Meteo: chiusa finché non la si apre (anche dal menu in alto).
  const [weekOpen, setWeekOpen] = useState(false);
  useEffect(() => {
    const check = () => {
      if (window.location.hash === "#meteo-11-giorni") setWeekOpen(true);
    };
    const onClick = (e) => {
      if (e.target?.closest?.('a[href="#meteo-11-giorni"]')) setWeekOpen(true);
    };
    check();
    window.addEventListener("hashchange", check);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", check);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const navItems = [
    { id: "oggi", label: tx("nav.today", null, lang) },
    { id: "previsioni", label: tx("nav.forecast", null, lang) },
    ...(showTravel ? [{ id: "corse", label: tx("nav.trips", null, lang) }] : []),
    { id: "onde", label: tx("nav.chart", null, lang) },
    { id: "windfinder-lipari", label: "LIPARI" },
    { id: "windfinder-milazzo", label: "MILAZZO" },
    { id: "meteo-11-giorni", label: "OPEN-METEO" },
    { id: "traghetti", label: tx("nav.ferries", null, lang) },
  ];
  // Quando si salta a una sezione, il titolo non finisce sotto le barre fisse.
  const anchor = { scrollMarginTop: headerHeight + 64 };

  return (
    <div className="min-h-screen bg-background">
      <TopBar
        query={query}
        onQueryChange={setQuery}
        suggestions={results}
        onSelect={selectSpot}
        loading={searching}
        recents={recents}
        favorite={favorite}
        onToggleFavorite={toggleFavorite}
        onClearRecents={clearRecents}
      />

      <main ref={printRef}>
        <section className="relative">
          <div className="relative h-[410px] w-full overflow-hidden sm:h-[440px] lg:h-[480px]">
            <img
              src="https://commons.wikimedia.org/wiki/Special:FilePath/Isole_Eolie_dall%27alto.jpg?width=1920"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover object-center"
              loading="eager"
              fetchPriority="high"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-foreground/35 via-foreground/45 to-foreground/80" />

            <div className="relative mx-auto flex h-full max-w-[120rem] flex-col justify-between px-5 py-5 sm:px-8 lg:px-16">
              <div data-pdf-ignore="true" className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 rounded-full bg-foreground/30 py-1.5 pl-1.5 pr-4 text-background backdrop-blur-md">
                  <img src={import.meta.env.BASE_URL + "images/logo.svg"} alt="Logo OndaMeteo" width="48" height="48" className="h-12 w-12 rounded-full object-cover" />
                  <span className="font-display text-sm font-semibold tracking-wide">OndaMeteo</span>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {fetchedLabel ? (
                    <span className="rounded-full bg-foreground/35 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.1em] text-background backdrop-blur">
                      {t("hero.updated")} <span className="font-semibold tnum">{fetchedLabel}</span>
                    </span>
                  ) : null}
                  <PdfExport
                    place={currentLabel}
                    blocks={PDF_BLOCKS}
                    data={{ report, narrative, eoltravel: noticeData.eoltravel }}
                  />
                </div>
              </div>

              <div className="pb-16 sm:pb-20">
                <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-background/85">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("hero.kicker")}
                </p>
                <h1 className="mt-2 font-display text-[clamp(2.25rem,6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.03em] text-background">
                  {currentLabel || t("hero.place")}
                </h1>
                <p className="mt-2 text-sm font-medium text-background/90 sm:text-base">
                  {info.label}
                  {current?.airTemp != null ? ` · ${t("hero.air")} ${Math.round(current.airTemp)}°C` : ""}
                  {current?.waterTemp != null ? ` · ${t("hero.water")} ${Math.round(current.waterTemp)}°C` : ""}
                </p>
                {/* Aggiorna dati: fermo sotto il titolo, così non copre i dati scorrendo. */}
                <div data-pdf-ignore="true" className="mt-3 flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={refreshNotices}
                    disabled={refreshingNotices}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-white/50 bg-[#0B4F4C] px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-[#083D3A] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                    aria-live="polite"
                  >
                    <RefreshCw className={`h-4 w-4 ${refreshingNotices ? "animate-spin" : ""}`} aria-hidden="true" />
                    {tx(refreshingNotices ? "hero.checking" : "hero.check", null, lang)}
                  </button>
                  {noticeRefreshError || noticeRefreshTime ? (
                    <span className="block w-full rounded-xl border border-white/25 bg-black/55 px-3 py-2 text-xs leading-snug text-white shadow-sm sm:w-auto sm:max-w-[32rem]" aria-live="polite">
                      {noticeRefreshError
                        ? tx("hero.checkFail", null, lang)
                        : `${tx("hero.checkDone", { t: new Intl.DateTimeFormat(localeOf(lang), { hour: "2-digit", minute: "2-digit" }).format(noticeRefreshTime) }, lang)} ${tx(noticeRefreshOutcome?.copernicusNew || noticeRefreshOutcome?.openMeteoNew ? "hero.newData" : "hero.noNew", null, lang)}`}
                    </span>
                  ) : null}
                  <span className="block w-full rounded-xl bg-black/35 px-3 py-2 text-[11px] leading-snug text-white sm:w-auto">
                    Copernicus: {report?.fetchedAt ? new Intl.DateTimeFormat(localeOf(lang), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(report.fetchedAt)) : tx("hero.nd", null, lang)}
                    {" · "}Open-Meteo: {openMeteo?.fetchedAt ? new Intl.DateTimeFormat(localeOf(lang), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(openMeteo.fetchedAt)) : tx("hero.nd", null, lang)}
                  </span>
                </div>
                <p className="mt-2 text-[10px] text-background/75">
                  {tx("hero.photo", null, lang)}: <a href="https://commons.wikimedia.org/wiki/File:Isole_Eolie_dall%27alto.jpg" target="_blank" rel="noreferrer" className="underline underline-offset-2">Mariom990 · CC BY-SA 4.0</a>
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[120rem] px-5 pb-24 sm:px-8 lg:px-16">
          {/* La risposta per chi deve partire, subito in cima */}
          <div id="oggi" style={anchor} className="relative z-10 -mt-12 sm:-mt-14">
            <TodaySummary report={report} />
          </div>

          {/* Sul telefono l'ultimo avviso Telegram sta subito qui, senza scorrere fino in fondo. */}
          {isMobile && noticeData.eoltravel?.items?.[0] ? (() => {
            const post = noticeData.eoltravel.items[0];
            const body = post.text?.split(/\r?\n/).slice(1).join(" ").trim() || "";
            return (
              <div data-pdf-ignore="true" className="mt-4 rounded-[24px] border border-border bg-card px-5 py-4">
                <p className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  <span>{tx("m.lastNotice", null, lang)} · Eoltravel</span>
                  <span>{post.publishedAt ? new Intl.DateTimeFormat(localeOf(lang), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" }).format(new Date(post.publishedAt)) : ""}</span>
                </p>
                <p className="mt-1.5 text-sm font-semibold text-foreground">{post.headline}</p>
                {body ? <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{body}</p> : null}
                <a href="#traghetti" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-4">
                  {tx("m.allNotices", null, lang)}
                </a>
              </div>
            );
          })() : null}

          <div data-pdf-block="onde" className="mt-6">
            <HeroWave current={current} />
          </div>

          {dataIsOld ? (
            <div className="mt-6 flex items-start gap-3 rounded-[20px] bg-[#F6E8C9] px-5 py-4 text-sm text-[#8A5A16]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{t("alert.outdated")}</p>
            </div>
          ) : null}

          {report?.partial?.pending ? (
            <div className="mt-6 flex items-start gap-3 rounded-[20px] bg-secondary/70 px-5 py-4 text-sm text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <p>{tx("hero.pending", null, lang)}</p>
            </div>
          ) : null}

          {report?.partial?.weather ? (
            <div className="mt-6 flex items-start gap-3 rounded-[20px] bg-[#F6E8C9] px-5 py-4 text-sm text-[#B7791F]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{t("alert.weather")}</p>
            </div>
          ) : null}

          {report?.partial?.weatherStale || report?.partial?.marineStale ? (
            <div className="mt-6 flex items-start gap-3 rounded-[20px] bg-secondary/60 px-5 py-4 text-sm text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <p>{t("alert.stale")}</p>
            </div>
          ) : null}

          {noMarine ? (
            <div className="mt-6 flex items-start gap-3 rounded-[20px] bg-sea-tint px-5 py-4 text-sm text-foreground">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <p>{report?.partial?.marine ? t("alert.marineBusy") : t("alert.inland")}</p>
            </div>
          ) : null}

          <SectionNav items={navItems} top={headerHeight} lang={lang} />

          <div className="mt-12 space-y-16 sm:mt-16 sm:space-y-24">
            <div id="previsioni" style={anchor} data-pdf-block="previsione">
              <ForecastNarrative
                current={current}
                narrative={narrative}
                loading={false}
                updatedAt={report?.updatedAt}
                place={currentLabel}
              />
            </div>

            {showTravel ? (
              <div id="corse" style={anchor} data-pdf-block="partenze">
                <TravelPlanner report={report} />
              </div>
            ) : null}

            {/* Onde di prua o di poppa sulle rotte degli aliscafi, subito sotto "Quando partire". */}
            <HydrofoilSeas placeId={report?.place?.id} current={current} hourly={(report?.hourly || []).slice(startIndex, startIndex + 48)} />

            <div id="onde" style={anchor} data-pdf-block="grafico">
              <WaveChart hourly={report?.hourly || []} from={startIndex} />
            </div>

            {/* I tre menu a scomparsa, con la stessa distanza tra uno e l'altro. */}
            <div id="settimana" data-pdf-block="giorni" className="space-y-4">
              <WindfinderForecast
                anchorStyle={anchor}
                id="windfinder-lipari"
                titleKey="wf.liparTitle"
                name="Pianoconte"
                spot="pianoconte_sicily_italy"
                host="it.windfinder.com"
              />
              <WindfinderForecast
                anchorStyle={anchor}
                id="windfinder-milazzo"
                titleKey="wf.milazzoTitle"
                name="Milazzo"
                spot="milazzo_sicily_italy"
              />

            {openMeteo?.hourly?.time?.length ? (
              <section id="meteo-11-giorni" style={anchor} className="scroll-mt-8">
                {/* Chiusa di default per non appesantire la pagina: si apre col tasto o dal menu OPEN-METEO. */}
                <button
                  type="button"
                  onClick={() => setWeekOpen((v) => !v)}
                  aria-expanded={weekOpen}
                  aria-controls="meteo-7-giorni-contenuto"
                  className="flex w-full items-center justify-between gap-4 rounded-[24px] border border-[#0b4f53] bg-[#0e5e63] px-4 py-4 text-left text-white shadow-sm transition-colors hover:bg-[#0b4f53] sm:px-5"
                >
                  <span>
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-white/75">Open-Meteo</span>
                    <span className="mt-1 block font-display text-[clamp(1.35rem,2.4vw,1.9rem)] font-semibold tracking-tight text-white">{tx("week.title", null, lang)}</span>
                    <span className="mt-1 block text-sm text-white/80">{tx("week.sub", null, lang)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0e5e63]">
                    {tx(weekOpen ? "ui.hide" : "ui.show", null, lang)}
                    <ChevronDown className={`h-4 w-4 transition-transform ${weekOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                  </span>
                </button>
                {weekOpen ? (
                  <div id="meteo-7-giorni-contenuto" className="mt-3 rounded-[24px] border border-border bg-card p-3 sm:p-5">
                    <OpenMeteoComparison data={openMeteo} report={copernicusReport} />
                  </div>
                ) : null}
              </section>
            ) : null}
            </div>

            <section id="traghetti" style={anchor}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-foreground">
                    {t("tg.title")}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">{tx("tg.channelsSub", null, lang)}</p>
                </div>
              </div>

              <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  {t("tg.note")}
                  {lang !== "it" ? ` ${t("tg.original")}` : ""}
                </span>
              </p>

              <div className="mt-6 grid gap-5">
                {[
                  { key: "eoltravel", title: "Eoltravel", data: noticeData.eoltravel, description: tx("tg.eolDesc", null, lang) },
                ].map((channel) => (
                  <div key={channel.key} className="overflow-hidden rounded-[24px] border border-border bg-card">
                    <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                      <div>
                        <p className="font-display text-xl font-semibold text-foreground">{channel.title}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{channel.description}</p>
                      </div>
                      <a href={channel.data.channelUrl || "https://t.me/eoltravel"} target="_blank" rel="noreferrer noopener" className="shrink-0 text-xs font-semibold text-accent underline underline-offset-4">Canale ↗</a>
                    </div>
                    <div className="divide-y divide-border">
                      {channel.data.items?.length ? channel.data.items.slice(0, 6).map((post, index) => {
                        const postKey = post.id || post.url || `${channel.key}-${index}`;
                        const body = post.text?.split(/\r?\n/).slice(1).join("\n").trim() || "";
                        const expandable = body.length > 420 || body.split("\n").length > 5;
                        const expanded = Boolean(expandedTelegramPosts[postKey]);
                        return (
                          <article key={postKey} className="px-5 py-4">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                              {post.publishedAt ? new Intl.DateTimeFormat(localeOf(lang), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" }).format(new Date(post.publishedAt)) : ""}
                            </p>
                            <p className="mt-1 text-sm font-semibold text-foreground">{post.headline}</p>
                            {body ? (
                              <>
                                <p className={`mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground ${expandable && !expanded ? "line-clamp-5" : ""}`}>{body}</p>
                                {expandable ? (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedTelegramPosts((current) => ({ ...current, [postKey]: !current[postKey] }))}
                                    aria-expanded={expanded}
                                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent underline underline-offset-4"
                                  >
                                    {tx(expanded ? "m.reduce" : "m.readAll", null, lang)}
                                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                                  </button>
                                ) : null}
                              </>
                            ) : null}
                            {post.url ? <a href={post.url} target="_blank" rel="noreferrer noopener" className="mt-3 inline-block text-xs font-semibold text-accent underline underline-offset-4">{tx("tg.readOn", null, lang)}</a> : null}
                          </article>
                        );
                      }) : (
                        <p className="px-5 py-5 text-sm text-muted-foreground">
                          {tx(channel.data.failed ? "tg.failed" : "tg.empty", null, lang)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{tx("tg.foot", null, lang)}</p>

            </section>

            {/* Dati di dettaglio, chiusi di base: interessano a pochi */}
            <div data-pdf-block="dati">
              <button
                type="button"
                onClick={() => setShowMore((v) => !v)}
                aria-expanded={showMore}
                className="flex w-full items-center justify-between gap-3 rounded-[20px] border border-border bg-card px-5 py-4 text-left text-sm font-semibold text-foreground transition hover:bg-secondary/60"
              >
                {showMore ? tx("om.hide", null, lang) : tx("om.show", null, lang)}
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-accent transition-transform ${showMore ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
              {showMore ? (
                <div className="mt-8">
                  <OceanMetrics current={current} sunset={report?.daily?.[0]?.sunset} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
