import { ArrowRight, Sailboat, Ship } from "lucide-react";
import { toneClass } from "@/lib/seaFormat";
import { formatDuration, portById } from "@/lib/tripPlanner";
import { freqLabel, tr, useT } from "@/lib/i18n";

// Il giudizio arriva con l'etichetta italiana: lo riporto alla lingua scelta.
function outlookText(outlook, t) {
  if (outlook?.level != null && outlook.level >= 0 && outlook.level <= 4) return t(`outlook.${outlook.level}`);
  for (let i = 0; i <= 4; i++) if (tr(`outlook.${i}`, null, "it") === outlook?.label) return t(`outlook.${i}`);
  return outlook?.label;
}

export default function DestinationRow({ route, outlook }) {
  const { t } = useT();
  const Icon = /nave/i.test(route.means) ? Ship : Sailboat;

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <span className="truncate">{portById(route.from)?.name}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
          <span className="truncate">{portById(route.to)?.name}</span>
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Icon className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
          {route.operator} · {route.means === "nave" ? t("means.ship") : t("means.hydrofoil")} ·{" "}
          {formatDuration(route.minutes)} · {freqLabel(route.frequency)}
        </span>
      </span>
      {outlook ? (
        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${toneClass(outlook.tone)}`}>
          {outlookText(outlook, t)}
        </span>
      ) : null}
    </li>
  );
}
