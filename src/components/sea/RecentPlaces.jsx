import { useEffect, useRef, useState } from "react";
import { History, MapPin, Star, Trash2 } from "lucide-react";
import { isSamePlace } from "@/lib/seaPlaces";
import { useT } from "@/lib/i18n";

export default function RecentPlaces({ recents = [], favorite, onSelect, onToggleFavorite, onClear }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const favoriteLabel = favorite ? [favorite.name, favorite.admin1].filter(Boolean).join(", ") : "";

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t("recent.aria")}
        className={`flex h-11 w-11 items-center justify-center rounded-full border transition ${
          open ? "border-accent/50 bg-sea-tint text-accent" : "border-border bg-card text-foreground hover:bg-secondary"
        }`}
      >
        <History className="h-4 w-4" aria-hidden="true" />
      </button>

      {open ? (
        <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(86vw,340px)] overflow-hidden rounded-[20px] border border-border bg-popover shadow-[0_20px_50px_-20px_rgba(11,34,57,0.25)]">
          <div className="border-b border-border px-5 py-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{t("recent.title")}</p>
            {favorite ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Star className="h-3 w-3 text-primary" aria-hidden="true" fill="currentColor" />
                {t("recent.fav")} <span className="font-semibold text-foreground">{favoriteLabel}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">{t("recent.favHint")}</p>
            )}
          </div>

          {recents.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted-foreground">{t("recent.empty")}</p>
          ) : (
            <ul className="max-h-72 overflow-y-auto py-1">
              {recents.map((place) => {
                const isFav = isSamePlace(place, favorite);
                const action = isFav ? t("recent.remove") : t("recent.set");
                return (
                  <li key={`${place.latitude}-${place.longitude}`} className="flex items-center gap-1 pr-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(place);
                        setOpen(false);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-4 py-2.5 text-left transition hover:bg-secondary/70"
                    >
                      <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">{place.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {[place.admin1, place.country].filter(Boolean).join(", ")}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(place)}
                      aria-pressed={isFav}
                      aria-label={`${action}: ${place.name}`}
                      title={action}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-secondary"
                    >
                      <Star
                        className={`h-4 w-4 ${isFav ? "text-primary" : "text-muted-foreground"}`}
                        fill={isFav ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {recents.length > 0 ? (
            <div className="border-t border-border px-3 py-2">
              <button
                type="button"
                onClick={onClear}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t("recent.clear")}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
