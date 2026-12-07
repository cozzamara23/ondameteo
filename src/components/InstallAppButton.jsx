import { useEffect, useState } from "react";
import { Download, Monitor, Share, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n";

const GUIDES = {
  ios: { icon: Share, titleKey: "install.iosTitle", steps: ["install.ios1", "install.ios2"] },
  android: { icon: Smartphone, fixedTitle: "Android", steps: ["install.android1", "install.android2"] },
  desktop: { icon: Monitor, titleKey: "install.deskTitle", steps: ["install.desk1", "install.desk2"] },
};

function detectDevice() {
  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

export default function InstallAppButton({ compact = false }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [promptEvent, setPromptEvent] = useState(null);
  const [device, setDevice] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
    setInstalled(Boolean(standalone));
    setDevice(detectDevice());

    const handlePrompt = (event) => {
      event.preventDefault();
      setPromptEvent(event);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      setOpen(false);
    };
    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const install = async () => {
    if (promptEvent) {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice.catch(() => null);
      if (choice?.outcome === "accepted") setInstalled(true);
      setPromptEvent(null);
      return;
    }
    setOpen(true);
  };

  if (installed || !device) return null;
  const guide = GUIDES[device];
  const GuideIcon = guide.icon;
  const title = guide.titleKey ? t(guide.titleKey) : guide.fixedTitle;

  return (
    <>
      <button
        type="button"
        onClick={install}
        aria-label={t("install.aria")}
        className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground transition hover:bg-secondary"
      >
        <Download className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        {compact ? null : <span>{t("install.button")}</span>}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[32px] border-border bg-card p-6 sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-semibold tracking-tight text-foreground">
              {t("install.title")}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">{t("install.desc")}</DialogDescription>
          </DialogHeader>
          <div className="mt-5 rounded-[20px] bg-secondary/60 px-5 py-4">
            <p className="flex items-center gap-2 font-display text-base font-semibold text-foreground">
              <GuideIcon className="h-4 w-4 text-accent" aria-hidden="true" />
              {title}
            </p>
            <ol className="mt-2 space-y-1 text-sm text-muted-foreground">
              {guide.steps.map((step) => <li key={step}>{t(step)}</li>)}
            </ol>
          </div>
          <p className="mt-4 text-[11px] text-muted-foreground">{t("install.note")}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
