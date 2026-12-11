import { useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { useT } from "@/lib/i18n";
import { tx } from "@/lib/i18n-extra";

// Lettore PDF (pdf.js, licenza Apache 2.0) caricato solo quando serve.
const PDFJS_VERSION = "4.10.38";
const PDFJS_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`;
const PDFJS_WORKER = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
let pdfjsPromise = null;

function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import(/* @vite-ignore */ PDFJS_URL)
      .then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        return lib;
      })
      .catch((err) => {
        pdfjsPromise = null;
        throw err;
      });
  }
  return pdfjsPromise;
}

// Chrome su Android (e pochi altri) non mostra i PDF dentro la pagina.
export function needsRenderedPages() {
  if (typeof navigator === "undefined") return false;
  return navigator.pdfViewerEnabled === false || /Android/i.test(navigator.userAgent || "");
}

// Anteprima del PDF: dove il browser sa mostrarlo usa il suo lettore,
// altrimenti disegna le pagine come immagini una sotto l'altra.
export function PdfPreview({ blob, url, className = "" }) {
  const [mode] = useState(() => (needsRenderedPages() ? "pages" : "frame"));
  const { lang } = useT();
  const [state, setState] = useState("loading"); // loading | ready | error
  const boxRef = useRef(null);

  useEffect(() => {
    if (mode !== "pages" || !blob) return;
    let cancelled = false;
    let doc = null;
    const box = boxRef.current;
    setState("loading");
    (async () => {
      try {
        const pdfjs = await loadPdfjs();
        const data = new Uint8Array(await blob.arrayBuffer());
        doc = await pdfjs.getDocument({ data }).promise;
        if (cancelled || !box) return;
        box.innerHTML = "";
        const width = Math.max(280, box.clientWidth - 16);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (width / base.width) * dpr });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = "100%";
          canvas.style.height = "auto";
          canvas.className = "mb-3 block rounded-sm bg-white shadow";
          canvas.setAttribute("aria-label", `Pagina ${n} di ${doc.numPages}`);
          box.appendChild(canvas);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
          if (n === 1 && !cancelled) setState("ready");
        }
        if (!cancelled) setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
      void doc?.destroy?.();
    };
  }, [mode, blob]);

  if (mode === "frame") {
    return <iframe title={tx("pdfv.title", null, lang)} src={url} className={className} />;
  }

  return (
    <div className={`relative overflow-y-auto p-2 ${className}`}>
      <div ref={boxRef} />
      {state === "loading" && (
        <div className="flex h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {tx("pdfv.loading", null, lang)}
        </div>
      )}
      {state === "error" && (
        <div className="flex h-40 flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
          <p>{tx("pdfv.none", null, lang)}</p>
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-2 hover:underline">
            <ExternalLink className="h-4 w-4" /> {tx("pdfv.open", null, lang)}
          </a>
        </div>
      )}
    </div>
  );
}
