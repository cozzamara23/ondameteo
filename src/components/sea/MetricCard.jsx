export default function MetricCard({ icon: Icon, label, value, unit, hint, highlight }) {
  return (
    <div
      className={`rounded-[24px] p-6 transition ${
        highlight ? "bg-sea-tint" : "bg-card hover:outline hover:outline-1 hover:outline-border"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        {Icon ? <Icon className="h-4 w-4 text-accent" aria-hidden="true" /> : null}
      </div>
      <p className="mt-3 font-display text-4xl font-semibold leading-none tracking-tight text-foreground tnum">
        {value}
        {unit ? <span className="ml-1 font-body text-base font-medium text-muted-foreground">{unit}</span> : null}
      </p>
      {hint ? <p className="mt-2 text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}