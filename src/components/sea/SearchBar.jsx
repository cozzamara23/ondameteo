import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, MapPin, Search } from "lucide-react";
import { useT } from "@/lib/i18n";

export default function SearchBar({ query, onQueryChange, suggestions, onSelect, loading, label }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (suggestions?.length) {
      onSelect(suggestions[0]);
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className="relative w-full">
      <form onSubmit={submit} className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setOpen(true);
          }}
          onFocus={(e) => {
            setOpen(true);
            e.target.select();
          }}
          placeholder={label || t("search.placeholder")}
          aria-label={t("search.aria")}
          className="h-11 w-full rounded-full border border-border bg-card pl-11 pr-12 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/15"
        />
        {loading ? (
          <Loader2
            className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-accent"
            aria-hidden="true"
          />
        ) : (
          <button
            type="submit"
            aria-label={t("search.submit")}
            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-foreground text-background transition hover:opacity-85"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </form>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-50 overflow-hidden rounded-[20px] border border-border bg-popover shadow-[0_20px_50px_-20px_rgba(11,34,57,0.25)]">
          <p className="px-5 pt-4 pb-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {query ? t("search.results") : t("search.popular")}
          </p>
          {!suggestions?.length && !loading ? (
            <p className="px-5 py-4 text-sm text-muted-foreground">{t("search.none")}</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto pb-2">
              {(suggestions || []).map((s) => (
                <li key={`${s.name}-${s.latitude}-${s.longitude}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(s);
                      setOpen(false);
                    }}
                    className="flex h-[52px] w-full items-center gap-3 px-5 text-left transition hover:bg-secondary/70"
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-foreground">{s.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {[s.admin1, s.country].filter(Boolean).join(", ")}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
