import { useState } from "react";
import { Ship } from "lucide-react";
import WaveArrow from "@/components/sea/WaveArrow";
import { dateLabel, dayLabel, dirLabel, fmt, hourLabel } from "@/lib/seaFormat";
import { useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import { hydrofoilRoutes, seaSide } from "@/lib/hydrofoilSeas";

const TONE = {
  bow: "bg-destructive/12 text-destructive",
  bowQuarter: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  beam: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  sternQuarter: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  stern: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
};

function Badge({ res, lang }) {
  if (!res) return <span className="text-muted-foreground">—</span>;
  const side = res.side ? ` ${tx(`hs.side.${res.side}`, null, lang)}` : "";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[res.key]}`}>
      {tx(`hs.${res.key}`, null, lang)}
      {side}
    </span>
  );
}

// Sotto le indicazioni del vento: per ogni rotta dell'aliscafo, le onde arrivano di prua o di poppa?
export default function HydrofoilSeas({ placeId, current, hourly = [] }) {
  const { lang } = useT();
  // Orario della corsa: "adesso" oppure una delle prossime 48 ore.
  const [when, setWhen] = useState("now");
  const hours = hourly.filter((h) => h?.time && h.waveDirection != null);
  const row = when === "now" ? current : hours.find((h) => h.time === when) || current;
  const routes = hydrofoilRoutes(placeId);
  const waveFrom = row?.waveDirection;
  if (!routes.length || waveFrom == null) return null;
  const here = routes[0].from.name;

  return (
    <div className="mt-4 rounded-[24px] border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Ship className="h-4 w-4 text-accent" aria-hidden="true" />
          {tx("hs.title", null, lang)}
        </p>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          {tx("hs.when", null, lang)}
          <select
            value={when}
            onChange={(e) => setWhen(e.target.value)}
            className="h-9 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground"
          >
            <option value="now">{tx("hs.nowOpt", null, lang)}</option>
            {hours.map((h) => (
              <option key={h.time} value={h.time}>
                {`${dayLabel(h.time)} ${dateLabel(h.time)} · ${hourLabel(h.time)}`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <WaveArrow direction={waveFrom} size={14} />
        {tx(when === "now" ? "hs.now" : "hs.at", { d: dirLabel(waveFrom), h: fmt(row?.waveHeight, 1) }, lang)}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[20rem] text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
              <th className="py-1.5 pr-3 font-medium">{tx("hs.route", null, lang)}</th>
              <th className="py-1.5 pr-3 font-medium">{tx("hs.go", { a: here }, lang)}</th>
              <th className="py-1.5 font-medium">{tx("hs.back", { a: here }, lang)}</th>
            </tr>
          </thead>
          <tbody>
            {routes.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="py-2 pr-3 font-medium text-foreground">{r.to.name}</td>
                <td className="py-2 pr-3"><Badge res={seaSide(waveFrom, r.course)} lang={lang} /></td>
                <td className="py-2"><Badge res={seaSide(waveFrom, (r.course + 180) % 360)} lang={lang} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{tx("hs.note", null, lang)}</p>
    </div>
  );
}
