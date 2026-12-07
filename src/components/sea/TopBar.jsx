import { Link } from "@tanstack/react-router";
import SearchBar from "@/components/sea/SearchBar";
import RecentPlaces from "@/components/sea/RecentPlaces";
import LanguageSwitcher from "@/components/sea/LanguageSwitcher";
import InstallAppButton from "@/components/InstallAppButton";
import { useT } from "@/lib/i18n";

// Logo dell'app: onda bianca su cerchio verde petrolio.
const LOGO_URL = `${import.meta.env.BASE_URL}images/logo.svg`;

function LiveBadge({ className = "" }) {
  const { lang } = useT();
  const label = { it: "Previsioni periodiche", en: "Periodic forecasts", de: "Regelmäßige Vorhersagen", fr: "Prévisions périodiques" }[lang] || "Previsioni periodiche";
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#DDEEE4] px-3 py-1.5 text-[11px] font-semibold text-[#2E7D5B] ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export default function TopBar({
  query,
  onQueryChange,
  suggestions,
  onSelect,
  loading,
  recents,
  favorite,
  onToggleFavorite,
  onClearRecents,
}) {
  const { t } = useT();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[120rem] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3 sm:px-8 lg:px-16">
        <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src={LOGO_URL}
              alt="Logo OndaMeteo"
              width="48"
              height="48"
              loading="eager"
              className="h-11 w-11 shrink-0 rounded-full object-cover sm:h-12 sm:w-12"
            />
            <span className="flex min-w-0 flex-col">
              <span className="font-display text-2xl font-semibold leading-none tracking-tight text-foreground">OndaMeteo</span>
              <span className="mt-1 truncate text-[11px] leading-tight text-muted-foreground">{t("tagline")}</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:hidden">
            <LanguageSwitcher variant="bar" />
            <InstallAppButton compact />
          </div>
        </div>

        <div className="flex w-full min-w-0 items-center gap-2 sm:max-w-[480px] sm:flex-1">
          <div className="min-w-0 flex-1">
            <SearchBar
              query={query}
              onQueryChange={onQueryChange}
              suggestions={suggestions}
              onSelect={onSelect}
              loading={loading}
            />
          </div>
          <RecentPlaces
            recents={recents}
            favorite={favorite}
            onSelect={onSelect}
            onToggleFavorite={onToggleFavorite}
            onClear={onClearRecents}
          />
        </div>

        <div className="ml-auto hidden items-center gap-3 sm:flex">
          <LanguageSwitcher variant="bar" />
          <InstallAppButton />
          <LiveBadge />
        </div>
      </div>
    </header>
  );
}
