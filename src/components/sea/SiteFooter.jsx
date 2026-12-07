import { useEffect } from "react";
import { ShieldAlert, ChartNoAxesColumnIncreasing } from "lucide-react";
import { useT } from "@/lib/i18n";

const SOURCES = [
  { label: "Copernicus Marine Service Information", href: "https://doi.org/10.48670/mds-00373" },
  { label: "MET Norway", href: "https://api.met.no/" },
  { label: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/" },
];

export default function SiteFooter() {
  const { t } = useT();

  useEffect(() => {
    if (document.querySelector('script[data-goatcounter="https://ondameteo.goatcounter.com/count"]')) return;
    const script = document.createElement("script");
    script.setAttribute("data-goatcounter", "https://ondameteo.goatcounter.com/count");
    script.async = true;
    script.src = "https://gc.zgo.at/count.js";
    script.onload = () => {
      if (window.goatcounter?.visit_count) {
        window.goatcounter.visit_count({ append: "#ondameteo-visit-count", path: "TOTAL", no_branding: true });
      }
    };
    document.head.appendChild(script);
  }, []);
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-[120rem] px-5 py-10 sm:px-8 lg:px-16">
        <div className="flex items-start gap-3 rounded-[20px] bg-card px-5 py-5">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">{t("ft.title")}</p>
            <p>{t("ft.p1")}</p>
            <p>{t("ft.p2")}</p>
            <p>{t("ft.p3")}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4">
          <div className="flex items-center gap-3">
            <ChartNoAxesColumnIncreasing className="h-5 w-5 text-accent" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-foreground">Visite totali al sito</p>
              <p className="text-xs text-muted-foreground">Conteggio aggiornato da GoatCounter</p>
            </div>
          </div>
          <div id="ondameteo-visit-count" className="min-h-[60px] min-w-[150px] text-sm font-semibold text-foreground" aria-live="polite">
            Conteggio in caricamento…
          </div>
          <a href="https://ondameteo.goatcounter.com/" target="_blank" rel="noreferrer noopener" className="text-xs font-medium text-accent underline-offset-2 hover:underline">Statistiche ↗</a>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>
            {t("ft.data")}{" "}
            {SOURCES.map((s, i) => (
              <span key={s.href}>
                <a href={s.href} target="_blank" rel="noreferrer noopener" className="underline-offset-2 hover:underline">
                  {s.label}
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
