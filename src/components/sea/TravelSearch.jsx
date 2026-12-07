import { PORTS } from "@/lib/tripRoutes";
import { useT } from "@/lib/i18n";

const field =
  "h-10 w-full rounded-full border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-accent";
const label = "text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground";

const tab = (active) =>
  `h-10 rounded-full px-4 text-[11px] font-semibold uppercase tracking-[0.1em] transition ${
    active ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"
  }`;

const MEANS = [
  { id: "tutti", key: "means.all" },
  { id: "aliscafo", key: "means.onlyHydro" },
  { id: "nave", key: "means.onlyShip" },
];

export default function TravelSearch({ mode, onMode, fromId, onFrom, toId, onTo, date, onDate, means, onMeans }) {
  const { t, lang } = useT();
  return (
    <div className="mt-5 rounded-[24px] border border-border bg-secondary/40 p-4" data-pdf-ignore="true">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {mode === "data" ? (
          <label className="flex flex-col gap-1">
            <span className={label}>{t("ts.from")}</span>
            <select className={field} value={fromId} onChange={(e) => onFrom(e.target.value)}>
              {PORTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="flex flex-col gap-1">
          <span className={label}>{t("ts.to")}</span>
          <select className={field} value={toId} onChange={(e) => onTo(e.target.value)}>
            {PORTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>{t("ts.date")}</span>
          <input type="date" lang={lang} className={field} value={date} onChange={(e) => onDate(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>{t("ts.means")}</span>
          <select className={field} value={means} onChange={(e) => onMeans(e.target.value)}>
            {MEANS.map((m) => (
              <option key={m.id} value={m.id}>
                {t(m.key)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => onMode("data")} aria-pressed={mode === "data"} className={tab(mode === "data")}>
          {t("ts.byDate")}
        </button>
        <button
          type="button"
          onClick={() => onMode("destinazione")}
          aria-pressed={mode === "destinazione"}
          className={tab(mode === "destinazione")}
        >
          {t("ts.byDest")}
        </button>
      </div>
    </div>
  );
}
