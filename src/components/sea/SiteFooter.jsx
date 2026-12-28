import { useEffect, useState } from "react";
import { ShieldAlert, ChartNoAxesColumnIncreasing, Mail } from "lucide-react";
import { useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";

const SOURCES = [
  { label: "Open-Meteo Marine API", href: "https://open-meteo.com/en/docs/marine-weather-api" },
  { labelKey: "ft.wfLipari", label: "Windfinder (previsioni Lipari - Pianoconte)", href: "https://www.windfinder.com/forecast/pianoconte_sicily_italy" },
  { labelKey: "ft.wfMilazzo", label: "Windfinder (previsioni Milazzo)", href: "https://www.windfinder.com/forecast/milazzo_sicily_italy" },
  { label: "Copernicus Marine Service Information", href: "https://doi.org/10.48670/mds-00373" },
  { label: "MET Norway", href: "https://api.met.no/" },
  { label: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/" },
];

export default function SiteFooter() {
  const { t, lang } = useT();

  const [visits, setVisits] = useState(null);

  useEffect(() => {
    // Registra la visita su GoatCounter.
    if (!document.querySelector('script[data-goatcounter="https://ondameteo.goatcounter.com/count"]')) {
      const script = document.createElement("script");
      script.setAttribute("data-goatcounter", "https://ondameteo.goatcounter.com/count");
      script.async = true;
      script.src = "https://gc.zgo.at/count.js";
      document.head.appendChild(script);
    }
    // Legge il totale direttamente (senza cache) e lo aggiorna ogni minuto.
    let alive = true;
    const load = () =>
      fetch(`https://ondameteo.goatcounter.com/counter/TOTAL.json?t=${Date.now()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (alive && d && d.count != null) setVisits(String(d.count));
        })
        .catch(() => undefined);
    const first = setTimeout(load, 2500);
    const every = setInterval(load, 60000);
    return () => {
      alive = false;
      clearTimeout(first);
      clearInterval(every);
    };
  }, []);
  const [fullNotice, setFullNotice] = useState(false);
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-[120rem] px-5 py-10 sm:px-8 lg:px-16">
        <div className="flex items-start gap-3 rounded-[20px] bg-card px-5 py-5">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">{t("ft.title")}</p>
            <p>{t("ft.p1")}</p>
            {/* Il resto dell'avviso si apre col pulsante, per non allungare la pagina. */}
            {fullNotice ? (
              <div id="avviso-completo" className="space-y-2">
                <p>{t("ft.p2")}</p>
                <p>{t("ft.p3")}</p>
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setFullNotice((v) => !v)}
              aria-expanded={fullNotice}
              aria-controls="avviso-completo"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-4 sm:min-h-0"
            >
              {tx(fullNotice ? "ft.lessNotice" : "ft.fullNotice", null, lang)}
            </button>
          </div>
        </div>

        <section aria-labelledby="ondameteo-contacts" className="mt-6 rounded-[20px] border border-border bg-card px-5 py-5">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <div className="space-y-2">
              <h2 id="ondameteo-contacts" className="font-display text-lg font-semibold text-foreground">{tx("ft.contacts", null, lang)}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {tx("ft.contactsText", null, lang)}
              </p>
              <a href="mailto:ondameteo@gmail.com" className="inline-flex items-center gap-2 text-sm font-semibold text-accent underline-offset-4 hover:underline">
                ondameteo@gmail.com
              </a>
            </div>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4">
          <div className="flex items-center gap-3">
            <ChartNoAxesColumnIncreasing className="h-5 w-5 text-accent" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-foreground">{tx("ft.visits", null, lang)}</p>
              <p className="text-xs text-muted-foreground">{tx("ft.counter", null, lang)}</p>
            </div>
          </div>
          <div id="ondameteo-visit-count" className="min-w-[150px] text-2xl font-semibold tabular-nums text-foreground" aria-live="polite">
            {visits ?? <span className="text-sm font-normal text-muted-foreground">{tx("ft.counting", null, lang)}</span>}
          </div>
          <a href="https://ondameteo.goatcounter.com/" target="_blank" rel="noreferrer noopener" className="text-xs font-medium text-accent underline-offset-2 hover:underline">{tx("ft.stats", null, lang)}</a>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>
            {t("ft.data")}{" "}
            {SOURCES.map((s, i) => (
              <span key={s.href}>
                <a href={s.href} target="_blank" rel="noreferrer noopener" className="underline-offset-2 hover:underline">
                  {s.labelKey ? tx(s.labelKey, null, lang) : s.label}
                </a>
                {i < SOURCES.length - 1 ? " · " : ""}
              </span>
            ))}{" "}
            {t("ft.license")}
          </p>
          <p>
            © {year} OndaMeteo · {t("tagline")}
          </p>
        </div>
      </div>
    </footer>
  );
}
