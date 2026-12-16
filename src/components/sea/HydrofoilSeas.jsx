import { Ship } from "lucide-react";
import WaveArrow from "@/components/sea/WaveArrow";
import { dirLabel, fmt } from "@/lib/seaFormat";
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
export default function HydrofoilSeas({ placeId, current }) {
  const { lang } = useT();
  const routes = hydrofoilRoutes(placeId);
  const waveFrom = current?.waveDirection;
  if (!routes.length || waveFrom == null) return null;
  const here = routes[0].from.name;

  return (
    <div className="mt-4 rounded-[24px] border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Ship className="h-4 w-4 text-accent" aria-hidden="true" />
          {tx("hs.title", null, lang)}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <WaveArrow direction={waveFrom} size={14} />
          {tx("hs.now", { d: dirLabel(waveFrom), h: fmt(current?.waveHeight, 1) }, lang)}
        </p>
      </div>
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
