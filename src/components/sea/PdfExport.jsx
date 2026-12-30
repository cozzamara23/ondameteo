import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, FileDown, Loader2, Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buildReportPdf } from "@/lib/pdfReport";
import { useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";
import { PdfPreview, needsRenderedPages } from "@/components/sea/PdfPreview";

const fileBase = (place) =>
  (place || "report-marino")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "report-marino";

// Il PDF viene disegnato dai dati (testo vero, a tutta pagina), non fotografando la pagina.
export default function PdfExport({ place, blocks = [], data = {} }) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(() => blocks.filter((b) => b.defaultOn !== false).map((b) => b.id));
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState(null);
  const [file, setFile] = useState(null);
  const [blob, setBlob] = useState(null);
  // Su Android un PDF aperto in una nuova scheda resta nero: lo apro scaricandolo.
  const [android] = useState(() => needsRenderedPages());
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(false);
  const urlRef = useRef(null);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const reset = () => {
    setUrl(null);
    setBlob(null);
    setFile(null);
    setInfo(null);
  };

  // Cambiando lingua o località della tabella l'anteprima già pronta non è più valida.
  useEffect(() => {
    reset();
  }, [lang, data.tableSpotId]);

  const fileName = `${fileBase(place)}-ondameteo${lang === "it" ? "" : `-${lang}`}.pdf`;
  const labelOf = (b) => (b.labelKey ? t(b.labelKey, b.labelVars) : b.label);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    reset();
  };

  const createPdf = async () => {
    if (busy || !selected.length) return;
    setBusy(true);
    setError(false);
    try {
      const pdf = await buildReportPdf({ ...data, place, selected });
      const blob = pdf.output("blob");
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const next = URL.createObjectURL(blob);
      urlRef.current = next;
      setUrl(next);
      setBlob(blob);
      setFile(new File([blob], fileName, { type: "application/pdf" }));
      setInfo({
        pages: pdf.getNumberOfPages(),
        labels: blocks.filter((b) => selected.includes(b.id)).map(labelOf),
      });
    } catch (e) {
      console.error("PDF", e);
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!file) return;
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `OndaMeteo — ${place || t("pdf.report")}` });
        return;
      } catch (e) {
        /* condivisione annullata */
      }
    }
    if (!url) return;
    if (android) {
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
    } else window.open(url, "_blank", "noopener");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("pdf.aria")}
        className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold uppercase tracking-[0.1em] text-primary-foreground transition hover:brightness-105"
      >
        <FileDown className="h-4 w-4" aria-hidden="true" />
        PDF
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[32px] border-border bg-card p-6 sm:max-w-[880px]">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-semibold tracking-tight text-foreground">
              PDF — {place || t("pdf.report")}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">{t("pdf.desc")}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{t("pdf.sections")}</p>
              <div className="mt-2 divide-y divide-border">
                {blocks.map((b) => {
                  const active = selected.includes(b.id);
                  return (
                    <label key={b.id} className="flex h-[48px] cursor-pointer items-center gap-3 text-sm text-foreground">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggle(b.id)}
                        className="h-4 w-4 accent-[hsl(var(--foreground))]"
                      />
                      <span className={active ? "text-foreground" : "text-muted-foreground"}>{labelOf(b)}</span>
                    </label>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={createPdf}
                disabled={busy || !selected.length}
                className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold uppercase tracking-[0.1em] text-primary-foreground transition hover:brightness-105 disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                )}
                {busy ? t("pdf.busy") : t("pdf.generate")}
              </button>

              {error ? <p className="mt-3 text-xs text-destructive">{t("pdf.error")}</p> : null}

              <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">{t("pdf.note")}</p>
            </div>

            <div className="sm:col-span-7">
              {info ? (
                <div className="mb-3 rounded-2xl border border-border bg-secondary/60 px-4 py-3 text-xs leading-relaxed text-foreground">
                  <p className="font-semibold">
                    {info.pages === 1 ? tx("pdfx.pages1", null, lang) : tx("pdfx.pages", { n: info.pages }, lang)}
                  </p>
                  <p className="mt-1 text-muted-foreground">{tx("pdfx.contains", { list: info.labels.join(", ") }, lang)}</p>
                  <p className="mt-1 text-muted-foreground sm:hidden">{tx("pdfx.phone", null, lang)}</p>
                </div>
              ) : null}

              {url ? (
                <PdfPreview
                  key={url}
                  blob={blob}
                  url={url}
                  className="h-[52vh] w-full rounded-[20px] border border-border bg-background"
                />
              ) : (
                <div className="flex h-[52vh] w-full items-center justify-center rounded-[20px] border border-border bg-secondary/60 px-6 text-center text-sm text-muted-foreground">
                  {t("pdf.previewEmpty")}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {url ? (
                  <>
                    <a
                      href={url}
                      {...(android ? { download: fileName } : { target: "_blank", rel: "noopener" })}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold uppercase tracking-[0.1em] text-primary-foreground transition hover:brightness-105"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      {tx("pdfx.open", null, lang)}
                    </a>
                    <a
                      href={url}
                      download={fileName}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-xs font-semibold uppercase tracking-[0.1em] text-background transition hover:opacity-90"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {t("pdf.download")}
                    </a>
                    <button
                      type="button"
                      onClick={share}
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-xs font-semibold uppercase tracking-[0.1em] text-foreground transition hover:bg-secondary"
                    >
                      <Share2 className="h-4 w-4 text-accent" aria-hidden="true" />
                      {t("pdf.share")}
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
