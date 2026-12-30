import { useEffect, useState } from "react";
import { Check, Download, ExternalLink, Loader2, Monitor, Share, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import { canPrompt, chromeIntentUrl, detectInstall } from "@/lib/installApp";

const GUIDES = {
  ios: { icon: Share, title: "iPhone · iPad", steps: ["inst.ios1", "inst.ios2", "inst.ios3"] },
  "ios-other": { icon: Share, title: "iPhone · iPad", steps: ["inst.iosOther1", "inst.ios2", "inst.ios3"] },
  "ios-inapp": { icon: Share, title: "iPhone · iPad", steps: ["inst.iosApp1", "inst.ios1", "inst.ios2"] },
  android: { icon: Smartphone, title: "Android", steps: ["inst.android1", "inst.android2"] },
  "android-other": { icon: Smartphone, title: "Android", steps: ["inst.chrome1", "inst.chrome2"] },
  desktop: { icon: Monitor, title: "Chrome · Edge", steps: ["inst.desk1", "inst.desk2"] },
  "mac-safari": { icon: Monitor, title: "Mac · Safari", steps: ["inst.mac1", "inst.mac2"] },
  "desktop-firefox": { icon: Monitor, title: "Firefox", steps: ["inst.firefox1"] },
};

// Dopo questo tempo senza risposta del browser mostro anche i passaggi a mano.
const WAIT_MS = 35000;

const primary =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:brightness-105";

export default function InstallAppButton({ compact = false }) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [waited, setWaited] = useState(false);
  const [kind, setKind] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
    setInstalled(Boolean(standalone));
    setKind(detectInstall(navigator));

    // L'evento viene raccolto in index.html, anche se arriva prima di questa pagina.
    const sync = () => setReady(Boolean(window.__installPrompt));
    const onInstalled = () => {
      window.__installPrompt = null;
      setReady(false);
      setDone(true);
    };
    sync();
    window.addEventListener("om-install-ready", sync);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("om-install-ready", sync);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!open || ready) return undefined;
    setWaited(false);
    const timer = setTimeout(() => setWaited(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, [open, ready]);

  // Apre la finestra di installazione del browser: va chiamata da un tocco dell'utente.
  const install = async () => {
    const event = window.__installPrompt;
    if (!event) {
      setOpen(true);
      return;
    }
    // Ogni evento vale una volta sola.
    window.__installPrompt = null;
    window.dispatchEvent(new Event("om-install-ready"));
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice?.outcome === "accepted") {
        setDone(true);
        setOpen(true);
      } else setOpen(false);
    } catch {
      setOpen(true);
    }
  };

  const close = (next) => {
    setOpen(next);
    if (!next && done) setInstalled(true);
  };

  if (installed || !kind) return null;
  const guide = GUIDES[kind];
  const GuideIcon = guide.icon;
  const x = (key) => tx(key, null, lang);
  const waiting = canPrompt(kind) && !ready && !waited;

  return (
    <>
      <button
        type="button"
        onClick={install}
        aria-label={t("install.button")}
        className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground transition hover:bg-secondary"
      >
        <Download className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        {compact ? null : <span>{t("install.button")}</span>}
      </button>

      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[32px] border-border bg-card p-6 sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-semibold tracking-tight text-foreground">
              {t("install.title")}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {done ? x("inst.done") : t("install.desc")}
            </DialogDescription>
          </DialogHeader>

          {done ? (
            <button type="button" onClick={() => close(false)} className={`mt-5 ${primary}`}>
              <Check className="h-4 w-4" aria-hidden="true" />
              OK
            </button>
          ) : ready ? (
            <button type="button" onClick={install} className={`mt-5 ${primary}`}>
              <Download className="h-4 w-4" aria-hidden="true" />
              {x("inst.now")}
            </button>
          ) : (
            <>
              {waiting ? (
                <p role="status" className="mt-5 flex items-start gap-3 rounded-[20px] border border-border px-5 py-4 text-sm text-foreground">
                  <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-accent" aria-hidden="true" />
                  <span>{x("inst.wait")}</span>
                </p>
              ) : null}
              {kind === "android-other" ? (
                <a href={chromeIntentUrl(window.location.href)} className={`mt-5 ${primary}`}>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  {x("inst.openChrome")}
                </a>
              ) : null}
              <div className="mt-4 rounded-[20px] bg-secondary/60 px-5 py-4">
                <p className="flex items-center gap-2 font-display text-base font-semibold text-foreground">
                  <GuideIcon className="h-4 w-4 text-accent" aria-hidden="true" />
                  {canPrompt(kind) ? x("inst.manual") : guide.title}
                </p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-foreground">
                  {guide.steps.map((step) => (
                    <li key={step}>{x(step)}</li>
                  ))}
                </ol>
              </div>
              {canPrompt(kind) ? <p className="mt-4 text-xs text-muted-foreground">{x("inst.already")}</p> : null}
              {kind.startsWith("ios") ? <p className="mt-4 text-xs text-muted-foreground">{x("inst.iosWhy")}</p> : null}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
