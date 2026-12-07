# OndaMeteo — migrazione statica

Questa è la copia di migrazione per `cozzamara23/ondameteo`. Il frontend è stato separato dal runtime Base44 e predisposto per GitHub Pages.

## Stato della migrazione

- Frontend React/Vite con TanStack Router in modalità client-side.
- Base path configurabile: `/ondameteo/` per il sottopercorso GitHub Pages, `/` quando sarà collegato il dominio personalizzato.
- Otto località fisse: Lipari, Vulcano, Salina, Panarea, Stromboli, Filicudi, Alicudi e Milazzo.
- Le pagine leggono file JSON statici da `public/forecasts/`.
- I file JSON attuali sono segnaposto senza misurazioni: **non sono previsioni**.
- Autenticazione Base44, funzioni server, ricerca geocodifica, scraping avvisi traghetti e ricerca dinamica degli imbarcaderi sono stati esclusi dalla versione GitHub Pages.
- Il logo è stato sostituito con un SVG locale. L'immagine hero Base44 è stata sostituita da uno sfondo grafico locale per non dipendere da asset ospitati su Base44.

## Avvio locale

```bash
npm ci
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

Per testare esattamente il percorso GitHub Pages, usare `SITE_BASE_PATH=/ondameteo/`. Quando si collega `ondameteo.com`, impostare `SITE_BASE_PATH=/` nei due workflow di build.

## Formato dati statici

Ogni località ha un file `public/forecasts/<id>.json`. Il formato deve mantenere la struttura attesa dai componenti (`place`, `fetchedAt`, `updatedAt`, `current`, `hourly`, `daily`, `partial`, `marineInfo`). I valori non disponibili devono restare `null` o essere omessi: non inserire dati inventati.

## Stato tecnico e passaggi ancora necessari

1. Prodotto Copernicus Marine selezionato e identificato; copertura e variabili sono state confrontate con il manuale del prodotto.
2. Acquisizione MET Norway configurata con User-Agent identificativo, cache `Expires` e `If-Modified-Since` e fallback all'ultimo dato valido.
3. Script di acquisizione/normalizzazione e validazione creato. Non è stato possibile provarlo contro i servizi reali perché servono le credenziali Copernicus e un contatto MET Norway.
4. Workflow `update-and-deploy.yml` predisposto per due aggiornamenti al giorno, dopo le finestre di rilascio del prodotto.
5. Da fare: inserire i tre GitHub Actions Secrets, eseguire un primo test reale, verificare la qualità dei punti marini e completare il collaudo visivo.
6. Da fare: abilitare GitHub Pages, verificare il sito pubblicato e solo dopo collegare `ondameteo.com`.

## Dati e credenziali

Il workflow pianificato richiede questi **GitHub Actions Secrets** (mai inserirli nei file del repository o in chat):

- `COPERNICUSMARINE_SERVICE_USERNAME`: username o email dell'account Copernicus Marine.
- `COPERNICUSMARINE_SERVICE_PASSWORD`: password Copernicus Marine.
- `METNO_CONTACT`: email di contatto oppure URL di una pagina pubblica che contenga informazioni di contatto, da usare per identificare l'app a MET Norway.

L'account Copernicus Marine è gratuito. MET Norway richiede che l'app si identifichi con un User-Agent riconoscibile e un contatto valido. Il workflow rispetta `Expires` e `If-Modified-Since` quando disponibili. L'aggiornamento delle onde usa il dataset orario `cmems_mod_med_wav_anfc_4.2km_PT1H-i` del prodotto `MEDSEA_ANALYSISFORECAST_WAV_006_017` (DOI `10.48670/mds-00373`).

## Deploy GitHub Pages

Il workflow `.github/workflows/deploy.yml` pubblica il sito a ogni push su `main`. Il workflow `.github/workflows/update-and-deploy.yml` aggiorna i JSON, li salva nel repository e pubblica il sito due volte al giorno. Nel repository, impostare **Settings → Pages → Build and deployment → Source: GitHub Actions**.

GitHub può disattivare i workflow pianificati nei repository pubblici dopo 60 giorni senza attività nel repository: in quel caso occorre riattivarli con un nuovo commit o un'esecuzione manuale. Gli orari pianificati possono inoltre subire ritardi; non sono un servizio meteorologico con SLA.

Il dominio personalizzato `ondameteo.com` non è ancora configurato. Non modificare i DNS finché la pubblicazione su GitHub Pages non è stata collaudata.
