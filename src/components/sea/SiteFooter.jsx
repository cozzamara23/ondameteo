import { ShieldAlert } from "lucide-react";
import { useT } from "@/lib/i18n";

const SOURCES = [
  { label: "Copernicus Marine Service Information", href: "https://doi.org/10.48670/mds-00373" },
  { label: "MET Norway", href: "https://api.met.no/" },
  { label: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/" },
];

export default function SiteFooter() {
  const { t } = useT();
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-[120rem] px-5 py-10 sm:px-8 lg:px-16">
        <div className="flex items-start gap-3 rounded-[20px] bg-card px-5 py-5">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">{t("ft.title")}</p>
            <p>{t("ft.p1")}</p>
            <p>{t("ft.p2")}</p>
            <p>{t("ft.p3")}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>
            {t("ft.data")}{" "}
            {SOURCES.map((s, i) => (
              <span key={s.href}>
                <a href={s.href} target="_blank" rel="noreferrer noopener" className="underline-offset-2 hover:underline">
                  {s.label}
                </a>
                {i < SOURCES.length - 1 ? " · " : ""}
              </span>
            ))}{" "}
            {t("ft.license")}
          </p>
          <p>
            © {year} OndaMeteo · {t("tagline")}
          </p>
        </div>
      </div>
    </footer>
  );
}
