import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";

// Widget Windfinder (3 giorni). Lo script scrive la tabella con document.write,
// che in una pagina già caricata non funziona: per questo vive in un iframe tutto suo.
const PARAMS = "unit_wave=m&unit_rain=mm&unit_temperature=c&unit_wind=kmh&unit_pressure=hPa&days=3&show_day=0";

// Windfinder ha un sito per ogni lingua: il riquadro segue quella scelta nella pagina.
const HOSTS = { it: "it.windfinder.com", en: "www.windfinder.com", de: "de.windfinder.com", fr: "fr.windfinder.com" };

function srcDoc({ host, spot, name }) {
  const utm = "utm_source=forecast&utm_medium=web&utm_campaign=homepageweather";
  return `<!doctype html><html><head><meta charset="utf-8"><base target="_blank">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;padding:0;background:transparent;font-family:system-ui,sans-serif}body{overflow-x:auto}</style>
</head><body>
<script src="https://${host}/widget/forecast/js/${spot}?${PARAMS}"></script><noscript><a rel="nofollow" href="https://www.windfinder.com/forecast/${spot}?${utm}&utm_content=noscript-${name}">Wind forecast for ${name}</a> provided by <a rel="nofollow" href="https://www.windfinder.com?${utm}&utm_content=noscript-logo">windfinder.com</a></noscript>
</body></html>`;
}

function WidgetFrame({ host, spot, name }) {
  const { lang } = useT();
  const frame = useRef(null);
  const [height, setHeight] = useState(520);

  useEffect(() => {
    const el = frame.current;
    if (!el) return undefined;
    // L'iframe ha la stessa origine (srcdoc): adatto l'altezza al contenuto del widget.
    const fit = () => {
      try {
        // Misuro il fondo del contenuto: scrollHeight non scende mai sotto l'altezza
        // dell'iframe stesso e farebbe crescere lo spazio vuoto a ogni controllo.
        const doc = el.contentDocument;
        const top = doc.body.getBoundingClientRect().top;
        const h = Math.max(...[...doc.body.children].map((c) => c.getBoundingClientRect().bottom - top));
        const root = doc.documentElement;
        const bar = root.scrollWidth > root.clientWidth ? 16 : 0; // barra per scorrere di lato
        if (h > 80) setHeight(Math.ceil(h) + bar);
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
    <iframe
      ref={frame}
      title={tx("wf.frame", { name }, lang)}
      srcDoc={srcDoc({ host, spot, name })}
      className="block w-full border-0"
      style={{ height }}
    />
  );
}

// Sezione a scomparsa, chiusa di default: il widget si carica solo quando la si apre.
export default function WindfinderForecast({ titleKey, name, spot, id, anchorStyle }) {
  const { lang } = useT();
  const [open, setOpen] = useState(false);
  // Dal menu in alto la sezione si apre da sola.
  useEffect(() => {
    if (!id) return undefined;
    const check = () => {
      if (window.location.hash === `#${id}`) setOpen(true);
    };
    const onClick = (e) => {
      if (e.target?.closest?.(`a[href="#${id}"]`)) setOpen(true);
    };
    check();
    window.addEventListener("hashchange", check);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", check);
      document.removeEventListener("click", onClick);
    };
  }, [id]);
  const contentId = `${id || spot}-contenuto`;

  return (
    <section id={id} style={anchorStyle}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={contentId}
        className="flex w-full items-center justify-between gap-4 rounded-[24px] border border-[#0b4f53] bg-[#0e5e63] px-4 py-4 text-left text-white shadow-sm transition-colors hover:bg-[#0b4f53] sm:px-5"
      >
        <span>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-white/75">Windfinder</span>
          <span className="mt-1 block font-display text-[clamp(1.35rem,2.4vw,1.9rem)] font-semibold tracking-tight text-white">{tx(titleKey, null, lang)}</span>
          <span className="mt-1 block text-sm text-white/80">{tx("wf.sub", { name }, lang)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0e5e63]">
          {tx(open ? "ui.hide" : "ui.show", null, lang)}
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </span>
      </button>
      {open ? (
        <div id={contentId} className="mt-3 overflow-hidden rounded-[24px] border border-border bg-card p-2 sm:p-4">
          <WidgetFrame key={lang} host={HOSTS[lang] || HOSTS.en} spot={spot} name={name} />
        </div>
      ) : null}
    </section>
  );
}
