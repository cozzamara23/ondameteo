# OndaMeteo — migrazione statica

Questa è la copia di migrazione per `cozzamara23/ondameteo`. Il frontend è stato separato dal runtime Base44 e predisposto per GitHub Pages.

## Stato della migrazione

- Frontend React/Vite con TanStack Router in modalità client-side.
- Base path configurabile: `/ondameteo/` per il sottopercorso GitHub Pages, `/` quando sarà collegato il dominio personalizzato.
- Otto località fisse: Lipari, Vulcano, Salina, Panarea, Stromboli, Filicudi, Alicudi e Milazzo.
- Le pagine leggono file JSON statici da `public/forecasts/`.
- I file JSON attuali sono segnaposto senza misurazioni: **non sono previsioni** finché il primo aggiornamento reale non termina correttamente.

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

Per testare esattamente il percorso GitHub Pages, usare `SITE_BASE_PATH=/ondameteo/`. Quando si collega `ondameteo.com`, impostare `SITE_BASE_PATH=/` nei workflow di build.

## Aggiornamento dati

Lo script `scripts/update_forecasts.py` acquisisce dati Copernicus Marine e MET Norway, li normalizza e valida le otto località prima di scrivere i JSON in `public/forecasts/`. Il workflow `.github/workflows/update-and-deploy.yml` esegue l'aggiornamento e, solo se riesce, costruisce e pubblica il sito.

Richiede questi **GitHub Actions Repository secrets** (non inserirli nei file o in chat):

- `COPERNICUSMARINE_SERVICE_USERNAME`
- `COPERNICUSMARINE_SERVICE_PASSWORD`
- `METNO_CONTACT`

Il prodotto onde usa il dataset orario `cmems_mod_med_wav_anfc_4.2km_PT1H-i`, prodotto `MEDSEA_ANALYSISFORECAST_WAV_006_017` (DOI `10.48670/mds-00373`).

## Pubblicazione e dominio

In **Settings → Pages → Build and deployment**, impostare **Source: GitHub Actions**. Prima di collegare `ondameteo.com`, verificare che il primo aggiornamento dei dati e la pubblicazione siano riusciti. **Non modificare i DNS prima del collaudo.**


Verifica automatica credenziali e deploy avviata il 7 dicembre 2026.
