// Testi aggiunti con il riquadro "Oggi", la barra delle sezioni e il riepilogo degli avvisi.
// [italiano, inglese, tedesco, francese]
const IDX = { it: 0, en: 1, de: 2, fr: 3 };

const D = {
  "today.kicker": ["Oggi per chi viaggia", "Today for travellers", "Heute für Reisende", "Aujourd'hui pour les voyageurs"],
  "today.sea": ["Mare adesso", "Sea right now", "See gerade", "Mer en ce moment"],
  "today.next": ["Prossima corsa consigliata", "Next recommended sailing", "Nächste empfohlene Verbindung", "Prochaine traversée conseillée"],
  "today.nextTomorrow": ["Corsa consigliata domani", "Recommended sailing tomorrow", "Empfohlene Verbindung morgen", "Traversée conseillée demain"],
  "today.none": [
    "Nessuna corsa con mare favorevole oggi o domani: controlla gli avvisi delle compagnie.",
    "No sailing with favourable sea today or tomorrow: check the companies' notices.",
    "Heute und morgen keine Verbindung mit günstiger See: Prüfe die Hinweise der Reedereien.",
    "Aucune traversée avec une mer favorable aujourd'hui ou demain : consultez les avis des compagnies.",
  ],
  "today.allTrips": ["Tutte le corse", "All sailings", "Alle Verbindungen", "Toutes les traversées"],
  "today.notices": ["Avvisi traghetti di oggi", "Today's ferry notices", "Fährhinweise von heute", "Avis ferries du jour"],
  "today.seeNotices": ["Vedi gli avvisi", "See the notices", "Hinweise ansehen", "Voir les avis"],
  "tg.sumSusp": ["{n} sospese", "{n} cancelled", "{n} ausgefallen", "{n} annulées"],
  "tg.sumSusp1": ["1 sospesa", "1 cancelled", "1 ausgefallen", "1 annulée"],
  "tg.sumRes": ["{n} con riserva", "{n} conditional", "{n} unter Vorbehalt", "{n} sous réserve"],
  "tg.sumOk": [
    "Nessuna sospensione segnalata oggi",
    "No cancellations reported today",
    "Heute keine Ausfälle gemeldet",
    "Aucune annulation signalée aujourd'hui",
  ],
  "tg.sumNone": ["Ancora nessun avviso oggi", "No notices yet today", "Heute noch keine Hinweise", "Pas encore d'avis aujourd'hui"],
  "tg.showOld": [
    "Mostra anche i giorni precedenti ({n})",
    "Show earlier days too ({n})",
    "Auch frühere Tage zeigen ({n})",
    "Afficher aussi les jours précédents ({n})",
  ],
  "tg.hideOld": ["Mostra solo gli avvisi di oggi", "Show today's notices only", "Nur Hinweise von heute zeigen", "Afficher seulement les avis du jour"],
  "tg.noToday": ["Nessun avviso pubblicato oggi.", "No notices published today.", "Heute keine Hinweise veröffentlicht.", "Aucun avis publié aujourd'hui."],
  "nav.aria": ["Sezioni della pagina", "Page sections", "Seitenbereiche", "Sections de la page"],
  "nav.today": ["Oggi", "Today", "Heute", "Aujourd'hui"],
  "nav.forecast": ["Previsioni", "Forecast", "Vorhersage", "Prévisions"],
  "nav.trips": ["Corse", "Sailings", "Verbindungen", "Traversées"],
  "nav.chart": ["Onde", "Waves", "Wellen", "Vagues"],
  "nav.week": ["7 giorni", "7 days", "7 Tage", "7 jours"],
  "nav.ferries": ["Traghetti", "Ferries", "Fähren", "Ferries"],
  "om.show": [
    "Altri dati: temperature, vento, pressione, nuvole",
    "More data: temperatures, wind, pressure, clouds",
    "Weitere Daten: Temperaturen, Wind, Luftdruck, Wolken",
    "Autres données : températures, vent, pression, nuages",
  ],
  "om.hide": ["Nascondi gli altri dati", "Hide the extra data", "Weitere Daten ausblenden", "Masquer les autres données"],
  "chart.risk": ["Rischio per gli aliscafi", "Risk for hydrofoils", "Risiko für Tragflügelboote", "Risque pour les hydroglisseurs"],
  "chart.now": ["Ora", "Now", "Jetzt", "Maintenant"],
  "pdfx.pages": ["{n} pagine", "{n} pages", "{n} Seiten", "{n} pages"],
  "pdfx.pages1": ["1 pagina", "1 page", "1 Seite", "1 page"],
  "pdfx.contains": ["Contiene: {list}", "Contains: {list}", "Enthält: {list}", "Contient : {list}"],
  "pdfx.open": ["Apri tutto il PDF", "Open the full PDF", "Ganzes PDF öffnen", "Ouvrir tout le PDF"],
  "pdfx.phone": [
    "Sul telefono l'anteprima può mostrare solo la prima pagina: apri o scarica il PDF per vederlo tutto.",
    "On a phone the preview may show only the first page: open or download the PDF to see all of it.",
    "Auf dem Handy zeigt die Vorschau evtl. nur die erste Seite: Öffne oder lade das PDF, um alles zu sehen.",
    "Sur téléphone, l'aperçu peut n'afficher que la première page : ouvrez ou téléchargez le PDF pour tout voir.",
  ],
};

export function tx(key, vars, lang = "it") {
  const row = D[key];
  let s = row ? (row[IDX[lang] ?? 0] ?? row[0]) : key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? "" : String(vars[k])));
  return s;
}
