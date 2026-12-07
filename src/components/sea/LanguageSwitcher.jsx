import { useEffect, useRef, useState } from "react";
import { Check, Globe } from "lucide-react";
import { LANGS, useT } from "@/lib/i18n";

const STYLES = {
  // Sopra la foto di testata.
  hero: "inline-flex h-12 items-center gap-2 rounded-full border border-background/25 bg-background/15 px-4 text-xs font-semibold uppercase tracking-[0.1em] text-background backdrop-blur transition hover:bg-background/25",
  // Nella barra in alto.
  bar: "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground transition hover:bg-secondary",
};

// Scelta della lingua dell'app: italiano, inglese, tedesco o francese.
export default function LanguageSwitcher({ variant = "hero" }) {
  const { lang, setLang, t } = useT();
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

  const active = LANGS.find((l) => l.id === lang) || LANGS[0];

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t("lang.aria")}: ${active.label}`}
        className={STYLES[variant] || STYLES.hero}
      >
        <Globe className={variant === "bar" ? "h-3.5 w-3.5 text-accent" : "h-4 w-4"} aria-hidden="true" />
        {active.short}
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label={t("lang.aria")}
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-44 overflow-hidden rounded-[18px] border border-border bg-popover py-1 shadow-[0_20px_50px_-20px_rgba(11,34,57,0.35)]"
        >
          {LANGS.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                role="option"
                aria-selected={l.id === lang}
                onClick={() => {
                  setLang(l.id);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm text-foreground transition hover:bg-secondary/70"
              >
                <span>
                  <span className="mr-2 inline-block w-6 text-[11px] font-semibold text-muted-foreground">{l.short}</span>
                  {l.label}
                </span>
                {l.id === lang ? <Check className="h-4 w-4 text-accent" aria-hidden="true" /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
