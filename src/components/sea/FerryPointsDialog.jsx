import { Anchor } from "lucide-react";

export default function FerryPointsDialog() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-background/25 bg-background/15 px-4 py-3 text-xs text-background/80" title="La ricerca dinamica degli imbarcaderi non è disponibile nella versione statica">
      <Anchor className="h-4 w-4" aria-hidden="true" />
      <span>Imbarcaderi: funzione in aggiornamento</span>
    </span>
  );
}
