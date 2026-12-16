import { Cloud, Gauge, Sunset, Thermometer, Waves, Wind } from "lucide-react";
import MetricCard from "@/components/sea/MetricCard";
import HydrofoilSeas from "@/components/sea/HydrofoilSeas";
import { dirLabel, fmt, kmh } from "@/lib/seaFormat";
import { useT } from "@/lib/i18n";

export default function OceanMetrics({ current, sunset, placeId, hourly = [] }) {
  const { t } = useT();
  const gusts = current?.windGusts != null ? ` · ${t("om.gusts", { v: fmt(kmh(current.windGusts), 0) })}` : "";

  return (
    <section>
      <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-tight text-foreground">
        {t("om.title")}
      </h2>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          icon={Thermometer}
          label={t("om.waterTemp")}
          value={fmt(current?.waterTemp, 1)}
          unit="°C"
          hint={t("stat.sea")}
          highlight
        />
        <MetricCard
          icon={Thermometer}
          label={t("om.airTemp")}
          value={fmt(current?.airTemp, 1)}
          unit="°C"
          hint={current?.humidity != null ? t("om.humidity", { v: fmt(current.humidity, 0) }) : t("stat.air")}
        />
        <MetricCard
          icon={Wind}
          label={t("stat.wind")}
          value={fmt(kmh(current?.windSpeed), 0)}
          unit="km/h"
          hint={`${t("om.from", { d: dirLabel(current?.windDirection) })}${gusts}`}
        />
        <MetricCard
          icon={Waves}
          label={t("om.swell")}
          value={fmt(current?.swellHeight, 1)}
          unit="m"
          hint={t("om.swellHint", { p: fmt(current?.swellPeriod, 1), d: dirLabel(current?.swellDirection) })}
        />
        <MetricCard
          icon={Gauge}
          label={t("om.pressure")}
          value={fmt(current?.pressure, 0)}
          unit="hPa"
          hint={t("om.seaLevel")}
        />
        <MetricCard
          icon={Cloud}
          label={t("om.cloud")}
          value={fmt(current?.cloudCover, 0)}
          unit="%"
          hint={current?.precipitation != null ? t("om.rain", { v: fmt(current.precipitation, 1) }) : t("om.coverage")}
        />
      </div>

      {sunset ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-border py-5">
          <div className="flex items-center gap-3">
            <Sunset className="h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{t("om.sunset")}</p>
              <p className="font-display text-4xl font-semibold leading-none text-foreground tnum">{sunset}</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{t("om.waterAt", { v: fmt(current?.waterTemp, 1) })}</p>
        </div>
      ) : null}
      <HydrofoilSeas placeId={placeId} current={current} hourly={hourly} />
    </section>
  );
}
