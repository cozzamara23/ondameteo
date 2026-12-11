import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";

// Widget Windfinder (Pianoconte, 3 giorni). Lo script scrive la tabella con document.write,
// che in una pagina già caricata non funziona: per questo vive in un iframe tutto suo.
const WIDGET_SRC =
  "https://it.windfinder.com/widget/forecast/js/pianoconte_sicily_italy?unit_wave=m&unit_rain=mm&unit_temperature=c&unit_wind=kmh&unit_pressure=hPa&days=3&show_day=0";

const SRC_DOC = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;padding:0;background:transparent;font-family:system-ui,sans-serif}body{overflow-x:auto}</style>
</head><body>
<script src="${WIDGET_SRC}"></script><noscript><a rel="nofollow" href="https://www.windfinder.com/forecast/pianoconte_sicily_italy?utm_source=forecast&utm_medium=web&utm_campaign=homepageweather&utm_content=noscript-Pianoconte">Wind forecast for Pianoconte</a> provided by <a rel="nofollow" href="https://www.windfinder.com?utm_source=forecast&utm_medium=web&utm_campaign=homepageweather&utm_content=noscript-logo">windfinder.com</a></noscript>
</body></html>`;

export default function WindfinderForecast() {
  const { t } = useT();
  const frame = useRef(null);
  const [height, setHeight] = useState(520);

  useEffect(() => {
    const el = frame.current;
    if (!el) return undefined;
    // L'iframe ha la stessa origine (srcdoc): adatto l'altezza al contenuto del widget.
    const fit = () => {
      try {
        const h = el.contentDocument?.documentElement?.scrollHeight;
        if (h && h > 80) setHeight(h + 8);
      } catch {
        // altezza predefinita
      }
    };
    const timer = setInterval(fit, 700);
    const stop = setTimeout(() => clearInterval(timer), 15000);
    el.addEventListener("load", fit);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
      el.removeEventListener("load", fit);
    };
  }, []);

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-foreground">
          {t("wk.title")}
        </h2>
        <p className="text-xs text-muted-foreground">Pianoconte · Windfinder · 3 giorni</p>
      </div>
      <div className="mt-6 overflow-hidden rounded-[24px] border border-border bg-card p-2 sm:p-4">
        <iframe
          ref={frame}
          title="Previsioni Windfinder per Pianoconte"
          srcDoc={SRC_DOC}
          loading="lazy"
          className="block w-full border-0"
          style={{ height }}
        />
      </div>
    </section>
  );
}
