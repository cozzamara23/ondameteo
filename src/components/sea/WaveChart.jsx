import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { hourLabel, dateLabel, fmt } from "@/lib/seaFormat";
import { useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";

// Da questa altezza d'onda gli aliscafi sono a rischio (vedi travelLevel in seaFormat).
const RISK_WAVE = 2;

const num = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  return fmt(n, Number.isInteger(n) ? 0 : 1);
};

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[14px] bg-foreground px-3.5 py-2.5 text-xs shadow-xl">
      <p className="mb-1 font-medium text-background/70">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-background">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color }} />
          {p.name}
          <span className="ml-auto font-display font-semibold tnum">{fmt(p.value, 1)} m</span>
        </p>
      ))}
    </div>
  );
}

export default function WaveChart({ hourly = [], from = 0 }) {
  const { t, lang } = useT();
  const [range, setRange] = useState("24h");
  const ranges = [
    { id: "24h", label: "24 h" },
    { id: "7g", label: t("chart.7days") },
  ];

  const data = useMemo(() => {
    const start = Math.max(0, Math.min(from, Math.max(0, hourly.length - 1)));
    const slice = range === "24h" ? hourly.slice(start, start + 24) : hourly.slice(start, start + 168);
    return slice.map((h) => ({
      label: range === "24h" ? hourLabel(h.time) : `${dateLabel(h.time)} ${hourLabel(h.time)}`,
      wave: h.waveHeight,
      swell: h.swellHeight,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hourly, range, from, lang]);

  // La fascia di rischio compare solo quando le onde si avvicinano alla soglia,
  // altrimenti schiaccerebbe il grafico nei giorni di mare calmo.
  const peak = Math.max(0, ...data.map((d) => Number(d.wave) || 0));
  const showRisk = peak >= RISK_WAVE * 0.6;
  const top = Math.max(peak, RISK_WAVE) + 0.5;
  const nowLabel = data[0]?.label;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-foreground">
          {t("chart.title")}
        </h2>
        <div className="flex rounded-full bg-secondary p-1">
          {ranges.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`h-9 rounded-full px-4 text-xs font-semibold transition ${
                range === r.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 h-[240px] w-full sm:h-[360px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="waveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.16} />
                <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
            {showRisk ? (
              <ReferenceArea y1={RISK_WAVE} y2={top} fill="hsl(var(--destructive))" fillOpacity={0.07} ifOverflow="extendDomain" />
            ) : null}
            {showRisk ? (
              <ReferenceLine y={RISK_WAVE} stroke="hsl(var(--destructive))" strokeOpacity={0.45} strokeDasharray="4 4" />
            ) : null}
            {nowLabel ? (
              <ReferenceLine
                x={nowLabel}
                stroke="hsl(var(--foreground))"
                strokeOpacity={0.35}
                strokeDasharray="3 3"
                label={{
                  value: tx("chart.now", null, lang),
                  position: "insideTopLeft",
                  fill: "hsl(var(--muted-foreground))",
                  fontSize: 11,
                }}
              />
            ) : null}
            <XAxis
              dataKey="label"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              minTickGap={26}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={60}
              tickFormatter={(v) => `${num(v)} m`}
            />
            <Tooltip content={<ChartTip />} cursor={{ stroke: "hsl(var(--accent))", strokeOpacity: 0.3 }} />
            <Area
              type="monotone"
              dataKey="wave"
              name={t("chart.total")}
              stroke="hsl(var(--chart-1))"
              strokeWidth={3}
              fill="url(#waveFill)"
              dot={false}
            />
            {/* In un AreaChart Recharts non disegna <Line>: lo swell va come Area senza riempimento. */}
            <Area
              type="monotone"
              dataKey="swell"
              name={t("chart.swell")}
              stroke="hsl(var(--chart-2))"
              strokeWidth={2}
              strokeDasharray="6 6"
              fill="none"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex flex-wrap gap-5 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-6 rounded-full bg-[hsl(var(--chart-1))]" aria-hidden="true" />
          {t("chart.total")}
        </span>
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-6 rounded-full bg-[hsl(var(--chart-2))]" aria-hidden="true" />
          {t("chart.swell")}
        </span>
        {showRisk ? (
          <span className="flex items-center gap-2">
            <span className="h-3 w-6 rounded-sm bg-destructive/15" aria-hidden="true" />
            {tx("chart.risk", null, lang)} ({num(RISK_WAVE)} m+)
          </span>
        ) : null}
      </div>
    </section>
  );
}
