import { useEffect, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import WaveArrow from "@/components/sea/WaveArrow";
import { useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import { POPULAR_SPOTS } from "@/lib/seaDefaults";
import { dateLabel, dayFullLabel, dayLabel, dirLabel, fmt, kmh } from "@/lib/seaFormat";
import { loadSpotTable, waveTone, windTone } from "@/lib/spotTable";

const CELL = {
  emerald: "bg-[#DDEEE4] text-[#246B4C]",
  cyan: "bg-[#DCEBF2] text-[#0F5E82]",
  amber: "bg-[#F6E8C9] text-[#8A5A10]",
  rose: "bg-[#F7DDD6] text-[#B43228]",
};

const has = (v) => v != null && !Number.isNaN(Number(v));
const number = (v, digits) => (has(v) ? fmt(v, digits) : "-");

function Table({ slots }) {
  const { t, lang } = useT();
  const days = [];
  slots.forEach((s) => {
    const date = String(s.time).slice(0, 10);
    if (days.at(-1)?.date === date) days.at(-1).n += 1;
    else days.push({ date, n: 1 });
  });
  // A giorni alterni cambia lo sfondo delle colonne, così il passaggio si vede subito.
  const dayOf = slots.map((s) => days.findIndex((d) => d.date === String(s.time).slice(0, 10)));
  const shade = (i) => (dayOf[i] % 2 ? "bg-[#E6EDEC]" : "");
  const firstOfDay = (i) => i > 0 && String(slots[i].time).slice(0, 10) !== String(slots[i - 1].time).slice(0, 10);

  const rows = [
    { id: "windDir", label: tx("tab.windDir", null, lang), arrow: (s) => s.windDirection, color: "text-foreground" },
    { id: "wind", label: t("stat.wind"), unit: "km/h", value: (s) => number(kmh(s.windSpeed), 0), tone: (s) => has(s.windSpeed) && windTone(s.windSpeed) },
    { id: "gusts", label: t("om.gustsLabel"), unit: "km/h", value: (s) => number(kmh(s.windGusts), 0), tone: (s) => has(s.windGusts) && windTone(s.windGusts) },
    { id: "waveDir", label: tx("tab.waveDir", null, lang), arrow: (s) => s.waveDirection, color: "text-accent" },
    { id: "wave", label: tx("tab.wave", null, lang), unit: "m", value: (s) => number(s.waveHeight, 1), tone: (s) => has(s.waveHeight) && waveTone(s.waveHeight), bold: true },
    { id: "period", label: t("stat.period"), unit: "s", value: (s) => number(s.wavePeriod, 0) },
    { id: "rain", label: tx("om.rain", null, lang), unit: "mm", value: (s) => (s.rain > 0 ? number(s.rain, 1) : has(s.rain) ? "0" : "-") },
    { id: "air", label: t("stat.air"), unit: "°C", value: (s) => number(s.airTemp, 0) },
  ].filter((row) => row.arrow || slots.some((s) => row.value(s) !== "-"));

  const head = "sticky left-0 z-10 bg-card pr-3 text-left text-xs font-medium text-muted-foreground";
  const rule = "border-b border-b-border";
  const edge = (i) => `${rule} ${firstOfDay(i) ? "border-l-[3px] border-l-[#0e5e63]" : ""}`;

  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={tx("tab.title", null, lang)}>
      <table className="w-full min-w-[960px] border-separate border-spacing-0 text-center text-[13px] tnum">
        <thead>
          <tr>
            <td className={`${head} w-[124px] min-w-[124px]`} />
            {days.map(({ date, n }, i) => (
              <th
                key={date}
                scope="colgroup"
                colSpan={n}
                className={`h-9 whitespace-nowrap px-2 text-left text-sm font-semibold text-white ${i % 2 ? "bg-[#3b7f84]" : "bg-[#0e5e63]"} ${i ? "border-l-[3px] border-l-card" : ""}`}
              >
                <span className="sticky left-[130px] inline-block">
                  {n > 3 ? dayFullLabel(date) : dayLabel(date)} {n > 1 ? dateLabel(date) : ""}
                </span>
              </th>
            ))}
          </tr>
          <tr>
            <th scope="row" className={`${head} ${rule}`}>{tx("tab.hour", null, lang)}</th>
            {slots.map((s, i) => (
              <th key={s.time} scope="col" className={`h-8 font-semibold text-foreground ${shade(i)} ${edge(i)}`}>
                {String(s.time).slice(11, 13)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className={`${head} ${rule}`}>
                {row.label}
                {row.unit ? <span className="opacity-75"> ({row.unit})</span> : null}
              </th>
              {slots.map((s, i) => {
                if (row.arrow) {
                  const from = row.arrow(s);
                  return (
                    <td key={s.time} className={`h-8 ${shade(i)} ${edge(i)}`} title={has(from) ? dirLabel(from) : undefined}>
                      <WaveArrow direction={from} size={17} className={`mx-auto ${row.color}`} />
                      <span className="sr-only">{dirLabel(from)}</span>
                    </td>
                  );
                }
                const tone = row.tone?.(s);
                return (
                  <td key={s.time} className={`h-8 ${edge(i)} ${tone ? CELL[tone] : `text-foreground ${shade(i)}`} ${row.bold ? "font-semibold" : ""}`}>
                    {row.value(s)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Riquadro a scomparsa: i dati si scaricano solo quando lo si apre.
// La località scelta sta nella pagina, così la usa anche il PDF.
export default function SpotTable({ id, anchorStyle, spotId, onSpotChange }) {
  const { lang } = useT();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setData(null);
    loadSpotTable(spotId).then((next) => {
      if (active) setData(next);
    });
    return () => {
      active = false;
    };
  }, [open, spotId]);

  // Dal menu in alto la sezione si apre da sola.
  useEffect(() => {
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

  const contentId = `${id}-contenuto`;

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
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-white/75">{tx("tab.kicker", null, lang)}</span>
          <span className="mt-1 block font-display text-[clamp(1.35rem,2.4vw,1.9rem)] font-semibold tracking-tight text-white">{tx("tab.title", null, lang)}</span>
          <span className="mt-1 block text-sm text-white/80">{tx("tab.sub", null, lang)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0e5e63]">
          {tx(open ? "ui.hide" : "ui.show", null, lang)}
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </span>
      </button>
      {open ? (
        <div id={contentId} className="mt-3 rounded-[24px] border border-border bg-card p-4 sm:p-5">
          <label className="mb-4 flex flex-wrap items-center gap-3 text-sm font-medium text-foreground">
            {tx("tab.place", null, lang)}
            <select
              value={spotId}
              onChange={(e) => onSpotChange(e.target.value)}
              className="h-11 min-w-[180px] rounded-full border border-border bg-background px-4 text-base font-semibold text-foreground"
            >
              {POPULAR_SPOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <div aria-live="polite" aria-busy={!data}>
            {!data ? (
              <p className="flex min-h-[320px] items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {tx("tab.loading", null, lang)}
              </p>
            ) : data.slots.length ? (
              <>
                <Table slots={data.slots} />
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {tx("tab.legend", null, lang)} {tx("tab.source", { s: data.source }, lang)}
                </p>
              </>
            ) : (
              <p className="py-6 text-sm text-muted-foreground">{tx("tab.none", null, lang)}</p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
