// Traduzioni dell'app: italiano (predefinito), inglese, tedesco e francese.
// La lingua scelta viene ricordata nel browser.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export const LANGS = [
  { id: "it", short: "IT", label: "Italiano", locale: "it-IT" },
  { id: "en", short: "EN", label: "English", locale: "en-GB" },
  { id: "de", short: "DE", label: "Deutsch", locale: "de-DE" },
  { id: "fr", short: "FR", label: "Français", locale: "fr-FR" },
];

const IDX = { it: 0, en: 1, de: 2, fr: 3 };
const STORAGE_KEY = "ondameteo-lang";

// Lingua corrente per le funzioni fuori da React (formattazione, testi generati, PDF).
let current = "it";
export const getLang = () => current;
export const localeOf = (lang = current) => (LANGS.find((l) => l.id === lang) || LANGS[0]).locale;

// [italiano, inglese, tedesco, francese]
const D = {
  // Intestazione e ricerca
  tagline: [`un progetto di Nicola Celi`, `a project by Nicola Celi`, `ein Projekt von Nicola Celi`, `un projet de Nicola Celi`],
  liveData: [`Dati live`, `Live data`, `Live-Daten`, `Données en direct`],
  topTag: [`Onde · vento · meteo`, `Waves · wind · weather`, `Wellen · Wind · Wetter`, `Vagues · vent · météo`],
  "search.placeholder": [`Cerca una località costiera…`, `Search a coastal place…`, `Küstenort suchen…`, `Rechercher un lieu côtier…`],
  "search.aria": [`Cerca località`, `Search places`, `Orte suchen`, `Rechercher un lieu`],
  "search.submit": [`Cerca`, `Search`, `Suchen`, `Rechercher`],
  "search.results": [`Risultati`, `Results`, `Ergebnisse`, `Résultats`],
  "search.popular": [`Spot popolari`, `Popular spots`, `Beliebte Orte`, `Lieux populaires`],
  "search.none": [
    `Nessuna località trovata. Prova con un altro nome.`,
    `No place found. Try another name.`,
    `Kein Ort gefunden. Versuche einen anderen Namen.`,
    `Aucun lieu trouvé. Essayez un autre nom.`,
  ],
  "recent.aria": [`Ultime località cercate e preferita`, `Recent searches and favourite`, `Letzte Suchen und Favorit`, `Recherches récentes et favori`],
  "recent.title": [`Ultime ricerche`, `Recent searches`, `Letzte Suchen`, `Recherches récentes`],
  "recent.fav": [`Preferita:`, `Favourite:`, `Favorit:`, `Favori :`],
  "recent.favHint": [
    `Tocca la stella per scegliere la preferita.`,
    `Tap the star to pick your favourite.`,
    `Tippe auf den Stern, um einen Favoriten zu wählen.`,
    `Touchez l'étoile pour choisir votre favori.`,
  ],
  "recent.empty": [
    `Nessuna ricerca recente. Cerca una località e la ritroverai qui.`,
    `No recent searches. Search for a place and you'll find it here.`,
    `Keine letzten Suchen. Suche einen Ort, dann findest du ihn hier.`,
    `Aucune recherche récente. Cherchez un lieu et vous le retrouverez ici.`,
  ],
  "recent.remove": [`Rimuovi dalle preferite`, `Remove from favourites`, `Aus Favoriten entfernen`, `Retirer des favoris`],
  "recent.set": [`Imposta come preferita`, `Set as favourite`, `Als Favorit festlegen`, `Définir comme favori`],
  "recent.clear": [`Cancella cronologia`, `Clear history`, `Verlauf löschen`, `Effacer l'historique`],

  // Installazione
  "install.button": [`Installa app`, `Install app`, `App installieren`, `Installer l'app`],
  "install.aria": [`Installa l'app sul telefono`, `Install the app on your phone`, `App auf dem Handy installieren`, `Installer l'app sur le téléphone`],
  "install.title": [`Installa OndaMeteo`, `Install OndaMeteo`, `OndaMeteo installieren`, `Installer OndaMeteo`],
  "install.desc": [
    `Aggiungi l'app alla schermata Home: si apre a tutto schermo, come un'app vera.`,
    `Add the app to your home screen: it opens full screen, like a real app.`,
    `Füge die App zum Home-Bildschirm hinzu: Sie öffnet sich im Vollbild wie eine echte App.`,
    `Ajoutez l'app à l'écran d'accueil : elle s'ouvre en plein écran, comme une vraie app.`,
  ],
  "install.android1": [`Apri il menu ⋮ in alto a destra`, `Open the ⋮ menu at the top right`, `Öffne das Menü ⋮ oben rechts`, `Ouvrez le menu ⋮ en haut à droite`],
  "install.android2": [
    `Tocca “Installa app” o “Aggiungi a schermata Home”`,
    `Tap “Install app” or “Add to Home screen”`,
    `Tippe auf „App installieren“ oder „Zum Startbildschirm hinzufügen“`,
    `Touchez « Installer l'application » ou « Ajouter à l'écran d'accueil »`,
  ],
  "install.iosTitle": [`iPhone e iPad · Safari`, `iPhone and iPad · Safari`, `iPhone und iPad · Safari`, `iPhone et iPad · Safari`],
  "install.ios1": [`Tocca l'icona Condividi in basso`, `Tap the Share icon at the bottom`, `Tippe unten auf das Teilen-Symbol`, `Touchez l'icône Partager en bas`],
  "install.ios2": [
    `Scorri e scegli “Aggiungi a Home”`,
    `Scroll and choose “Add to Home Screen”`,
    `Scrolle und wähle „Zum Home-Bildschirm“`,
    `Faites défiler et choisissez « Sur l'écran d'accueil »`,
  ],
  "install.deskTitle": [`Computer · Chrome`, `Computer · Chrome`, `Computer · Chrome`, `Ordinateur · Chrome`],
  "install.desk1": [
    `Clicca l'icona di installazione nella barra degli indirizzi`,
    `Click the install icon in the address bar`,
    `Klicke auf das Installationssymbol in der Adressleiste`,
    `Cliquez sur l'icône d'installation dans la barre d'adresse`,
  ],
  "install.desk2": [`Conferma con “Installa”`, `Confirm with “Install”`, `Mit „Installieren“ bestätigen`, `Confirmez avec « Installer »`],
  "install.note": [
    `Su Safari l'installazione si fa dal menu Condividi; su Chrome compare anche un avviso automatico.`,
    `On Safari you install from the Share menu; Chrome also shows an automatic prompt.`,
    `In Safari installierst du über das Teilen-Menü; Chrome zeigt zusätzlich einen automatischen Hinweis.`,
    `Sur Safari, l'installation se fait depuis le menu Partager ; sur Chrome, une invite automatique apparaît aussi.`,
  ],

  // Lingua
  "lang.aria": [`Lingua`, `Language`, `Sprache`, `Langue`],

  // Testata della pagina
  "hero.updated": [`Aggiornato alle`, `Updated at`, `Aktualisiert um`, `Mis à jour à`],
  "hero.refresh": [`Aggiorna tutti i dati`, `Refresh all data`, `Alle Daten aktualisieren`, `Actualiser toutes les données`],
  "hero.kicker": [`Mare e traghetti`, `Sea and ferries`, `Meer und Fähren`, `Mer et ferries`],
  "hero.place": [`Località`, `Place`, `Ort`, `Lieu`],
  "hero.air": [`aria`, `air`, `Luft`, `air`],
  "hero.water": [`acqua`, `water`, `Wasser`, `eau`],
  "alert.weather": [
    `I dati meteo di MET Norway non sono disponibili in questo aggiornamento: le informazioni su vento e temperatura potrebbero mancare.`,
    `MET Norway weather data are unavailable in this update: wind and temperature information may be missing.`,
    `MET Norway-Wetterdaten sind bei dieser Aktualisierung nicht verfügbar: Angaben zu Wind und Temperatur können fehlen.`,
    `Les données météo de MET Norway ne sont pas disponibles dans cette mise à jour : les informations sur le vent et la température peuvent manquer.`,
  ],
  "alert.stale": [
    `Il servizio meteo è momentaneamente sovraccarico: mostro l'ultimo aggiornamento disponibile, non i valori appena rilevati.`,
    `The weather service is temporarily overloaded: showing the latest available update, not freshly measured values.`,
    `Der Wetterdienst ist vorübergehend überlastet: Angezeigt wird die letzte verfügbare Aktualisierung, nicht die gerade gemessenen Werte.`,
    `Le service météo est momentanément surchargé : affichage de la dernière mise à jour disponible, et non des valeurs tout juste relevées.`,
  ],
  "alert.outdated": [
    `L'ultimo aggiornamento delle previsioni risale a più di 18 ore fa. Considera i dati non aggiornati e verifica altre fonti prima di partire.`,
    `The forecast data have not been refreshed for more than 18 hours. Treat them as outdated and check other sources before travelling.`,
    `Die Vorhersagedaten wurden seit mehr als 18 Stunden nicht aktualisiert. Betrachte sie als veraltet und prüfe vor der Reise andere Quellen.`,
    `Les prévisions n'ont pas été actualisées depuis plus de 18 heures. Considérez-les comme périmées et vérifiez d'autres sources avant de partir.`,
  ],
  "alert.marineBusy": [
    `I dati marini non sono disponibili in questo momento (servizio sovraccarico). Riprova tra poco con “Aggiorna”.`,
    `Marine data is not available right now (service overloaded). Try again shortly with the refresh button.`,
    `Meeresdaten sind gerade nicht verfügbar (Dienst überlastet). Versuche es gleich noch einmal mit Aktualisieren.`,
    `Les données marines ne sont pas disponibles pour le moment (service surchargé). Réessayez dans un instant avec le bouton d'actualisation.`,
  ],
  "alert.inland": [
    `Per questa località non sono disponibili dati marini: probabilmente è nell'entroterra. Cerca un porto o un punto sulla costa per onde, vento e consigli di viaggio.`,
    `No marine data for this place: it is probably inland. Search for a port or a point on the coast for waves, wind and travel advice.`,
    `Für diesen Ort gibt es keine Meeresdaten: Er liegt wahrscheinlich im Landesinneren. Suche einen Hafen oder einen Küstenort für Wellen, Wind und Reisetipps.`,
    `Pas de données marines pour ce lieu : il est sans doute à l'intérieur des terres. Cherchez un port ou un point sur la côte pour les vagues, le vent et les conseils de voyage.`,
  ],

  // Altezza onda
  "wave.height": [`Altezza onda`, `Wave height`, `Wellenhöhe`, `Hauteur des vagues`],
  "wave.swellLine": [`Swell {h} m a {p} s da {d}`, `Swell {h} m at {p} s from {d}`, `Dünung {h} m bei {p} s aus {d}`, `Houle {h} m à {p} s de {d}`],
  "stat.period": [`Periodo`, `Period`, `Periode`, `Période`],
  "stat.wind": [`Vento`, `Wind`, `Wind`, `Vent`],
  "stat.force": [`Forza`, `Force`, `Stärke`, `Force`],
  "stat.water": [`Acqua`, `Water`, `Wasser`, `Eau`],
  "stat.air": [`Aria`, `Air`, `Luft`, `Air`],
  "stat.sea": [`Mare`, `Sea`, `Meer`, `Mer`],
  "dial.caption": [`Direzione onda`, `Wave direction`, `Wellenrichtung`, `Direction des vagues`],

  // Grafico
  "chart.title": [`Onde`, `Waves`, `Wellen`, `Vagues`],
  "chart.7days": [`7 giorni`, `7 days`, `7 Tage`, `7 jours`],
  "chart.total": [`Onda totale`, `Total wave`, `Gesamtwelle`, `Vague totale`],
  "chart.swell": [`Swell`, `Swell`, `Dünung`, `Houle`],
  "chart.next24": [`Onde nelle prossime 24 ore`, `Waves in the next 24 hours`, `Wellen in den nächsten 24 Stunden`, `Vagues dans les prochaines 24 heures`],
  "chart.metres": [`Altezza in metri`, `Height in metres`, `Höhe in Metern`, `Hauteur en mètres`],

  // Previsioni
  "fc.title": [`Previsioni`, `Forecast`, `Vorhersage`, `Prévisions`],
  "fc.updated": [`Aggiornate alle {t}`, `Updated at {t}`, `Aktualisiert um {t}`, `Mises à jour à {t}`],
  "fc.sub": [
    `meteo-marina per chi viaggia da e per {place}`,
    `marine weather for travel to and from {place}`,
    `Seewetter für Reisen von und nach {place}`,
    `météo marine pour voyager depuis et vers {place}`,
  ],
  "fc.travel": [`Per viaggiare: {label}`, `For travel: {label}`, `Zum Reisen: {label}`, `Pour voyager : {label}`],
  "fc.advice": [`Consiglio per chi viaggia.`, `Travel advice.`, `Reisetipp.`, `Conseil voyage.`],
  "fc.h.now": [`Adesso`, `Right now`, `Jetzt`, `En ce moment`],
  "fc.h.next": [`Prossime 24 ore`, `Next 24 hours`, `Nächste 24 Stunden`, `Prochaines 24 heures`],
  "fc.h.days": [`Prossimi giorni`, `Coming days`, `Nächste Tage`, `Prochains jours`],

  // Condizioni
  "om.title": [`Condizioni`, `Conditions`, `Bedingungen`, `Conditions`],
  "om.waterTemp": [`Temp. acqua`, `Water temp.`, `Wassertemp.`, `Temp. de l'eau`],
  "om.airTemp": [`Temp. aria`, `Air temp.`, `Lufttemp.`, `Temp. de l'air`],
  "om.humidity": [`Umidità {v}%`, `Humidity {v}%`, `Luftfeuchte {v} %`, `Humidité {v} %`],
  "om.humidityLabel": [`Umidità`, `Humidity`, `Luftfeuchte`, `Humidité`],
  "om.from": [`Da {d}`, `From {d}`, `Aus {d}`, `De {d}`],
  "om.gusts": [`raffiche {v} km/h`, `gusts {v} km/h`, `Böen {v} km/h`, `rafales {v} km/h`],
  "om.gustsLabel": [`Raffiche`, `Gusts`, `Böen`, `Rafales`],
  "om.swell": [`Mareggiata`, `Swell`, `Dünung`, `Houle`],
  "om.swellHint": [`{p} s da {d}`, `{p} s from {d}`, `{p} s aus {d}`, `{p} s de {d}`],
  "om.pressure": [`Pressione`, `Pressure`, `Luftdruck`, `Pression`],
  "om.seaLevel": [`Livello del mare`, `Sea level`, `Meeresspiegel`, `Niveau de la mer`],
  "om.cloud": [`Nuvolosità`, `Cloud cover`, `Bewölkung`, `Nébulosité`],
  "om.rain": [`Pioggia {v} mm`, `Rain {v} mm`, `Regen {v} mm`, `Pluie {v} mm`],
  "om.coverage": [`Copertura`, `Coverage`, `Bedeckung`, `Couverture`],
  "om.sunset": [`Tramonto`, `Sunset`, `Sonnenuntergang`, `Coucher du soleil`],
  "om.waterAt": [`Acqua a {v} °C`, `Water at {v} °C`, `Wasser bei {v} °C`, `Eau à {v} °C`],

  // Previsioni marine Copernicus
  "wk.title": [`Previsioni marine`, `Marine forecast`, `Meeresvorhersage`, `Prévisions marines`],
  "wk.sub": [
    `Dati del modello principale`,
    `Primary model data`,
    `Daten des Hauptmodells`,
    `Données du modèle principal`,
  ],
  "wk.travelTitle": [
    `Condizioni per viaggiare in aliscafo o nave`,
    `Conditions for travelling by hydrofoil or ship`,
    `Bedingungen für Reisen mit Tragflügelboot oder Schiff`,
    `Conditions pour voyager en hydroglisseur ou en navire`,
  ],
  "wk.day": [`Giorno`, `Day`, `Tag`, `Jour`],
  "wk.weather": [`Meteo`, `Weather`, `Wetter`, `Météo`],
  "wk.maxWave": [`Onda max`, `Max wave`, `Max. Welle`, `Vague max`],
  "wk.forTravel": [`Per viaggiare`, `For travel`, `Zum Reisen`, `Pour voyager`],

  // Quando partire
  "tp.kicker": [`Per chi viaggia`, `For travellers`, `Für Reisende`, `Pour les voyageurs`],
  "tp.title": [`Quando partire`, `When to leave`, `Wann abfahren`, `Quand partir`],
  "tp.desc": [
    `Scegli data, porto di partenza e di arrivo: vedi le corse con il mare previsto all'ora di partenza. In verde quelle con il mare più tranquillo.`,
    `Choose the date and the departure and arrival ports to see the sailings with the sea forecast at departure time. Those with the calmest sea are in green.`,
    `Wähle Datum, Abfahrts- und Ankunftshafen: Du siehst die Verbindungen mit dem für die Abfahrtszeit vorhergesagten Seegang. Grün markiert sind die mit der ruhigsten See.`,
    `Choisissez la date et les ports de départ et d'arrivée : vous verrez les traversées avec la mer prévue à l'heure du départ. En vert, celles où la mer est la plus calme.`,
  ],
  "tp.recommended": [`Consigliata`, `Recommended`, `Empfohlen`, `Conseillée`],
  "tp.wave": [`onda {v} m`, `wave {v} m`, `Welle {v} m`, `vague {v} m`],
  "tp.wind": [`vento {v} km/h`, `wind {v} km/h`, `Wind {v} km/h`, `vent {v} km/h`],
  "tp.na": [`n.d.`, `n/a`, `k. A.`, `n.d.`],
  "tp.fromTo": [`da {from} a {to}`, `from {from} to {to}`, `von {from} nach {to}`, `de {from} à {to}`],
  "tp.legFromTo": [`Da {from} a {to}`, `From {from} to {to}`, `Von {from} nach {to}`, `De {from} à {to}`],
  "tp.toAll": [`corse verso {to} da tutti i porti`, `sailings to {to} from all ports`, `Verbindungen nach {to} aus allen Häfen`, `traversées vers {to} depuis tous les ports`],
  "tp.onlyHydro": [` · solo aliscafo`, ` · hydrofoil only`, ` · nur Tragflügelboot`, ` · hydroglisseur uniquement`],
  "tp.onlyShip": [` · solo nave`, ` · ship only`, ` · nur Schiff`, ` · navire uniquement`],
  "tp.allRisky": [
    `Mare impegnativo per tutta la giornata: le corse sono a rischio. Se puoi, sposta il viaggio e controlla gli avvisi delle compagnie qui sotto.`,
    `Rough sea all day: sailings are at risk. If you can, postpone the trip and check the companies' notices below.`,
    `Den ganzen Tag schwere See: Die Verbindungen sind gefährdet. Verschiebe die Reise, wenn möglich, und prüfe die Hinweise der Reedereien unten.`,
    `Mer difficile toute la journée : les traversées sont menacées. Si possible, reportez le voyage et consultez les avis des compagnies ci-dessous.`,
  ],
  "tp.noneMeans": [
    `Nessuna corsa di questo mezzo in orario: prova l'altro mezzo o un'altra data.`,
    `No scheduled sailings for this type of vessel: try the other one or another date.`,
    `Keine planmäßige Verbindung mit diesem Verkehrsmittel: Versuche das andere oder ein anderes Datum.`,
    `Aucune traversée prévue avec ce moyen : essayez l'autre ou une autre date.`,
  ],
  "tp.noneToday": [
    `Nessun'altra corsa oggi: prova una data successiva.`,
    `No more sailings today: try a later date.`,
    `Heute keine weitere Verbindung: Versuche ein späteres Datum.`,
    `Plus de traversée aujourd'hui : essayez une date ultérieure.`,
  ],
  "tp.none": [`Nessuna corsa in orario.`, `No scheduled sailings.`, `Keine planmäßige Verbindung.`, `Aucune traversée prévue.`],
  "tp.noneShort": [`Nessun'altra corsa.`, `No more sailings.`, `Keine weiteren Verbindungen.`, `Plus de traversée.`],
  "tp.noneTodayShort": [`Nessun'altra corsa oggi.`, `No more sailings today.`, `Heute keine weiteren Verbindungen.`, `Plus de traversée aujourd'hui.`],
  "tp.noTimes": [
    `Per questa tratta non abbiamo gli orari precisi: ecco il collegamento diretto e la frequenza.`,
    `We don't have exact timetables for this route: here is the direct connection and its frequency.`,
    `Für diese Strecke haben wir keine genauen Fahrzeiten: Hier sind die Direktverbindung und ihre Häufigkeit.`,
    `Nous n'avons pas les horaires précis pour ce trajet : voici la liaison directe et sa fréquence.`,
  ],
  "tp.noDirect": [
    `Nessun collegamento diretto tra questi porti: prova “Cerca per destinazione” per vedere da dove si parte.`,
    `No direct connection between these ports: try “Search by destination” to see where to depart from.`,
    `Keine Direktverbindung zwischen diesen Häfen: Versuche „Nach Ziel suchen“, um zu sehen, von wo es losgeht.`,
    `Aucune liaison directe entre ces ports : essayez « Rechercher par destination » pour voir d'où partir.`,
  ],
  "tp.fromWhere": [`Da dove partire per {to}`, `Where to depart from for {to}`, `Von wo nach {to} abfahren`, `D'où partir pour {to}`],
  "tp.noDirectPort": [
    `Nessun collegamento diretto con questo porto.`,
    `No direct connection with this port.`,
    `Keine Direktverbindung mit diesem Hafen.`,
    `Aucune liaison directe avec ce port.`,
  ],
  "tp.foot": [
    `Stima basata su onda e vento previsti nella località scelta, non lungo tutta la rotta; per le navi la soglia è più tollerante che per gli aliscafi. Non indica se una corsa è confermata: verifica gli avvisi delle compagnie.`,
    `Estimate based on the waves and wind forecast at the chosen place, not along the whole route; the threshold is more tolerant for ships than for hydrofoils. It does not tell you whether a sailing is confirmed: check the companies' notices.`,
    `Schätzung anhand der für den gewählten Ort vorhergesagten Wellen und Winde, nicht entlang der ganzen Route; für Schiffe gilt eine tolerantere Schwelle als für Tragflügelboote. Sie sagt nicht, ob eine Fahrt bestätigt ist: Prüfe die Hinweise der Reedereien.`,
    `Estimation fondée sur les vagues et le vent prévus au lieu choisi, pas sur tout le trajet ; le seuil est plus tolérant pour les navires que pour les hydroglisseurs. Elle n'indique pas si une traversée est confirmée : vérifiez les avis des compagnies.`,
  ],
  "tp.valid": [
    ` Orari in vigore dal {d}, soggetti a variazioni.`,
    ` Timetables valid from {d}, subject to change.`,
    ` Fahrpläne gültig ab {d}, Änderungen vorbehalten.`,
    ` Horaires en vigueur depuis le {d}, susceptibles de changer.`,
  ],
  "tp.subjectToChange": [` Orari soggetti a variazioni.`, ` Timetables subject to change.`, ` Fahrpläne können sich ändern.`, ` Horaires susceptibles de changer.`],
  "ts.from": [`Da dove parti`, `Departure port`, `Abfahrtshafen`, `Port de départ`],
  "ts.to": [`Dove arrivi`, `Arrival port`, `Ankunftshafen`, `Port d'arrivée`],
  "ts.date": [`Data di partenza`, `Departure date`, `Abfahrtsdatum`, `Date de départ`],
  "ts.means": [`Mezzo`, `Vessel`, `Verkehrsmittel`, `Moyen`],
  "ts.byDate": [`Cerca per data`, `Search by date`, `Nach Datum suchen`, `Rechercher par date`],
  "ts.byDest": [`Cerca per destinazione`, `Search by destination`, `Nach Ziel suchen`, `Rechercher par destination`],
  "means.all": [`Aliscafo o nave`, `Hydrofoil or ship`, `Tragflügelboot oder Schiff`, `Hydroglisseur ou navire`],
  "means.onlyHydro": [`Solo aliscafo`, `Hydrofoil only`, `Nur Tragflügelboot`, `Hydroglisseur uniquement`],
  "means.onlyShip": [`Solo nave`, `Ship only`, `Nur Schiff`, `Navire uniquement`],
  "means.hydrofoil": [`Aliscafo`, `Hydrofoil`, `Tragflügelboot`, `Hydroglisseur`],
  "means.ship": [`Nave`, `Ship`, `Schiff`, `Navire`],
  "means.hydrofoilLower": [`aliscafo`, `hydrofoil`, `Tragflügelboot`, `hydroglisseur`],
  "means.shipLower": [`nave`, `ship`, `Schiff`, `navire`],
  "freq.always": [`Più corse al giorno`, `Several sailings a day`, `Mehrere Fahrten täglich`, `Plusieurs traversées par jour`],
  "freq.daily": [`1–3 corse al giorno`, `1–3 sailings a day`, `1–3 Fahrten täglich`, `1 à 3 traversées par jour`],
  "freq.few": [`Alcuni giorni`, `Some days`, `An manchen Tagen`, `Certains jours`],
  "freq.season": [`Stagionale`, `Seasonal`, `Saisonal`, `Saisonnier`],
  "outlook.0": [`Mare calmo`, `Calm sea`, `Ruhige See`, `Mer calme`],
  "outlook.1": [`Regolare`, `Regular`, `Planmäßig`, `Normal`],
  "outlook.2": [`Possibili disagi`, `Possible disruption`, `Mögliche Störungen`, `Perturbations possibles`],
  "outlook.3": [`A rischio`, `At risk`, `Gefährdet`, `Menacée`],
  "outlook.4": [`Probabile sospensione`, `Likely cancelled`, `Wahrscheinlich Ausfall`, `Annulation probable`],

  // Telegram
  "tg.kicker": [`Collegamenti ai canali ufficiali`, `Official channel links`, `Links zu offiziellen Kanälen`, `Liens vers les canaux officiels`],
  "tg.title": [`Traghetti e aliscafi`, `Ferries and hydrofoils`, `Fähren und Tragflügelboote`, `Ferries et hydroglisseurs`],
  "tg.live": [`Aggiornamenti Telegram live`, `Live Telegram updates`, `Live-Updates von Telegram`, `Mises à jour Telegram en direct`],
  "tg.note": [
    `In questa versione gli avvisi non vengono acquisiti automaticamente. Apri i canali delle compagnie e verifica sempre orari e cancellazioni prima di partire.`,
    `Notices are not fetched automatically in this version. Open the operators' channels and always verify timetables and cancellations before travelling.`,
    `In dieser Version werden Hinweise nicht automatisch abgerufen. Öffne die Kanäle der Betreiber und prüfe Fahrpläne und Ausfälle vor der Abfahrt.`,
    `Dans cette version, les avis ne sont pas récupérés automatiquement. Consultez les canaux des compagnies et vérifiez les horaires et annulations avant le départ.`,
  ],
  "tg.original": [
    ``,
    `Messages are shown in their original language (Italian).`,
    `Die Nachrichten werden in der Originalsprache (Italienisch) angezeigt.`,
    `Les messages sont affichés dans leur langue d'origine (italien).`,
  ],
  "tg.updated": [`Ultimo aggiornamento: {t}`, `Last update: {t}`, `Letzte Aktualisierung: {t}`, `Dernière mise à jour : {t}`],
  "tg.lastNotice": [`Ultima notifica: {t}`, `Last notice: {t}`, `Letzte Meldung: {t}`, `Dernier avis : {t}`],
  "tg.lastMsg": [`Ultimo messaggio: {t}`, `Last message: {t}`, `Letzte Nachricht: {t}`, `Dernier message : {t}`],
  "tg.channel": [`Canale Telegram`, `Telegram channel`, `Telegram-Kanal`, `Chaîne Telegram`],
  "tg.eolDesc": [
    `Partenze e disponibilità di aliscafi e navi.`,
    `Departures and availability of hydrofoils and ships.`,
    `Abfahrten und Verfügbarkeit von Tragflügelbooten und Schiffen.`,
    `Départs et disponibilité des hydroglisseurs et des navires.`,
  ],
  "tg.libDesc": [
    `Avvisi in tempo reale dal canale Milazzo.`,
    `Real-time notices from the Milazzo channel.`,
    `Echtzeit-Hinweise aus dem Kanal Milazzo.`,
    `Avis en temps réel de la chaîne de Milazzo.`,
  ],
  "tg.open": [`Apri canale`, `Open channel`, `Kanal öffnen`, `Ouvrir la chaîne`],
  "tg.unavailable": [`Aggiornamenti non disponibili`, `Updates not available`, `Updates nicht verfügbar`, `Mises à jour indisponibles`],
  "tg.libUnavailable": [`Notifiche non disponibili`, `Notices not available`, `Meldungen nicht verfügbar`, `Avis indisponibles`],
  "tg.none24": [
    `Nessuna notizia nelle ultime 24 ore`,
    `No news in the last 24 hours`,
    `Keine Neuigkeiten in den letzten 24 Stunden`,
    `Aucune nouvelle ces dernières 24 heures`,
  ],
  "tg.eolHint": [
    `Apri il canale Telegram Eoltravel per le partenze di aliscafi e navi.`,
    `Open the Eoltravel Telegram channel for hydrofoil and ship departures.`,
    `Öffne den Telegram-Kanal von Eoltravel für die Abfahrten von Tragflügelbooten und Schiffen.`,
    `Ouvrez la chaîne Telegram Eoltravel pour les départs des hydroglisseurs et des navires.`,
  ],
  "tg.libHint": [
    `Apri il canale Telegram Liberty Lines Milazzo per gli avvisi di partenza.`,
    `Open the Liberty Lines Milazzo Telegram channel for departure notices.`,
    `Öffne den Telegram-Kanal Liberty Lines Milazzo für Abfahrtshinweise.`,
    `Ouvrez la chaîne Telegram Liberty Lines Milazzo pour les avis de départ.`,
  ],
  "tg.noneType": [
    `Nessun aggiornamento recente per questo tipo di collegamento.`,
    `No recent updates for this type of connection.`,
    `Keine aktuellen Updates für diese Verbindungsart.`,
    `Aucune mise à jour récente pour ce type de liaison.`,
  ],
  "tg.noFeed": [
    `Nessun aggiornamento disponibile in questo momento.`,
    `No updates available right now.`,
    `Derzeit keine Updates verfügbar.`,
    `Aucune mise à jour disponible pour le moment.`,
  ],
  "filter.all": [`Tutti`, `All`, `Alle`, `Tous`],
  "filter.hydro": [`Aliscafi`, `Hydrofoils`, `Tragflügelboote`, `Hydroglisseurs`],
  "filter.ships": [`Navi`, `Ships`, `Schiffe`, `Navires`],
  "status.sospeso": [`Sospesa`, `Cancelled`, `Ausgefallen`, `Annulée`],
  "status.confermato": [`Confermata`, `Confirmed`, `Bestätigt`, `Confirmée`],
  "status.incerto": [`Con riserva`, `Conditional`, `Unter Vorbehalt`, `Sous réserve`],
  "status.info": [`Avviso`, `Notice`, `Hinweis`, `Avis`],
  "type.aliscafo": [`Aliscafi`, `Hydrofoils`, `Tragflügelboote`, `Hydroglisseurs`],
  "type.nave": [`Navi`, `Ships`, `Schiffe`, `Navires`],
  "type.misto": [`Aliscafi e navi`, `Hydrofoils and ships`, `Tragflügelboote und Schiffe`, `Hydroglisseurs et navires`],
  "type.generale": [`Generale`, `General`, `Allgemein`, `Général`],
  "tg.old": [`Non di oggi`, `Not from today`, `Nicht von heute`, `Pas d'aujourd'hui`],
  "tg.less": [`Riduci`, `Show less`, `Weniger`, `Réduire`],
  "tg.more": [`Espandi`, `Show more`, `Mehr`, `Développer`],
  "tg.openPost": [`Apri su Telegram`, `Open in Telegram`, `In Telegram öffnen`, `Ouvrir dans Telegram`],
  "pager.prev": [`Precedenti`, `Previous`, `Zurück`, `Précédents`],
  "pager.next": [`Successive`, `Next`, `Weiter`, `Suivants`],
  "pager.page": [`Pagina {p} di {n}`, `Page {p} of {n}`, `Seite {p} von {n}`, `Page {p} sur {n}`],

  // Piè di pagina
  "ft.title": [`Avviso di responsabilità`, `Disclaimer`, `Haftungsausschluss`, `Avertissement`],
  "ft.p1": [
    `Le previsioni e le informazioni di OndaMeteo sono indicative: vengono elaborate automaticamente da modelli meteorologici e possono essere imprecise o non aggiornate. Non sostituiscono i bollettini meteo-marini ufficiali né le indicazioni delle autorità marittime.`,
    `OndaMeteo's forecasts and information are indicative: they are generated automatically from weather models and may be inaccurate or out of date. They do not replace official marine weather bulletins or the instructions of maritime authorities.`,
    `Die Vorhersagen und Informationen von OndaMeteo sind unverbindlich: Sie werden automatisch aus Wettermodellen erstellt und können ungenau oder veraltet sein. Sie ersetzen weder die offiziellen Seewetterberichte noch die Anweisungen der Seebehörden.`,
    `Les prévisions et informations d'OndaMeteo sont indicatives : elles sont générées automatiquement à partir de modèles météorologiques et peuvent être inexactes ou dépassées. Elles ne remplacent ni les bulletins météo marine officiels ni les consignes des autorités maritimes.`,
  ],
  "ft.p2": [
    `Gli avvisi dei canali pubblici di Eoltravel e Liberty Lines vengono letti automaticamente e riportati così come pubblicati, a solo scopo informativo: possono arrivare in ritardo, essere incompleti o non aggiornati. OndaMeteo non è affiliata ai canali né alle compagnie; verifica sempre le comunicazioni ufficiali. Le previsioni per Lipari (Pianoconte) e Milazzo sono widget di Windfinder (windfinder.com), mostrato così come fornito: OndaMeteo non ne controlla i dati e non è affiliata a Windfinder.`,
    `Notices from the public Eoltravel and Liberty Lines channels are read automatically and shown as published, for information only: they may arrive late, be incomplete or out of date. OndaMeteo is not affiliated with the channels or operators; always verify official communications. The Lipari (Pianoconte) and Milazzo forecasts are Windfinder widgets (windfinder.com), shown as provided: OndaMeteo does not control its data and is not affiliated with Windfinder.`,
    `Die Hinweise der öffentlichen Kanäle von Eoltravel und Liberty Lines werden automatisch übernommen und so angezeigt, wie sie veröffentlicht wurden, nur zur Information: Sie können verspätet, unvollständig oder veraltet sein. OndaMeteo ist weder mit den Kanälen noch den Betreibern verbunden; prüfe immer die offiziellen Mitteilungen. Die Vorhersagen für Lipari (Pianoconte) und Milazzo sind Widgets von Windfinder (windfinder.com) und werden unverändert angezeigt: OndaMeteo kontrolliert diese Daten nicht und ist nicht mit Windfinder verbunden.`,
    `Les avis des canaux publics d'Eoltravel et de Liberty Lines sont récupérés automatiquement et affichés tels que publiés, à titre informatif uniquement : ils peuvent arriver en retard, être incomplets ou ne plus être à jour. OndaMeteo n'est affilié ni aux canaux ni aux compagnies ; vérifiez toujours les communications officielles. Les prévisions pour Lipari (Pianoconte) et Milazzo sont des widgets de Windfinder (windfinder.com), affichés tel quel : OndaMeteo n'en contrôle pas les données et n'est pas affilié à Windfinder.`,
  ],
  "ft.p3": [
    `Prima di uscire in mare o di mettersi in viaggio verifica sempre le fonti ufficiali. Chi usa queste informazioni lo fa sotto la propria responsabilità.`,
    `Before going to sea or setting off, always check official sources. Anyone using this information does so at their own risk.`,
    `Prüfe vor jeder Ausfahrt oder Reise immer die offiziellen Quellen. Die Nutzung dieser Informationen erfolgt auf eigene Verantwortung.`,
    `Avant de prendre la mer ou de partir, vérifiez toujours les sources officielles. Toute utilisation de ces informations se fait sous votre propre responsabilité.`,
  ],
  "ft.data": [`Dati meteo e mare:`, `Weather and sea data:`, `Wetter- und Meeresdaten:`, `Données météo et mer :`],
  "ft.license": [
    `(Open-Meteo · Windfinder · Copernicus Marine DOI: 10.48670/mds-00373 · dati MET Norway CC BY 4.0)`,
    `(Open-Meteo · Windfinder · Copernicus Marine DOI: 10.48670/mds-00373 · MET Norway data CC BY 4.0)`,
    `(Open-Meteo · Windfinder · Copernicus Marine DOI: 10.48670/mds-00373 · MET Norway-Daten CC BY 4.0)`,
    `(Open-Meteo · Windfinder · Copernicus Marine DOI : 10.48670/mds-00373 · données MET Norway CC BY 4.0)`,
  ],

  // PDF
  "pdf.aria": [`Condividi la pagina in PDF`, `Share the page as PDF`, `Seite als PDF teilen`, `Partager la page en PDF`],
  "pdf.desc": [
    `Prima pagina: altezza onda, grafico, previsioni e 7 giorni. Poi le corse consigliate e, in fondo, gli avvisi Telegram dei traghetti.`,
    `First page: wave height, chart, forecast and 7 days. Then the recommended sailings and, at the end, the ferry notices from Telegram.`,
    `Erste Seite: Wellenhöhe, Diagramm, Vorhersage und 7 Tage. Danach die empfohlenen Verbindungen und am Ende die Telegram-Hinweise der Fähren.`,
    `Première page : hauteur des vagues, graphique, prévisions et 7 jours. Ensuite les traversées conseillées et, à la fin, les avis Telegram des ferries.`,
  ],
  "pdf.sections": [`Sezioni`, `Sections`, `Abschnitte`, `Sections`],
  "pdf.generate": [`Genera PDF`, `Create PDF`, `PDF erstellen`, `Créer le PDF`],
  "pdf.busy": [`Preparo…`, `Preparing…`, `Wird erstellt…`, `Préparation…`],
  "pdf.error": [
    `Non riesco a creare il PDF. Riprova tra poco.`,
    `Couldn't create the PDF. Try again shortly.`,
    `Das PDF konnte nicht erstellt werden. Versuche es gleich noch einmal.`,
    `Impossible de créer le PDF. Réessayez dans un instant.`,
  ],
  "pdf.note": [
    `Il PDF riporta in fondo a ogni pagina l'avviso che le previsioni sono indicative e non ufficiali.`,
    `At the bottom of every page the PDF states that forecasts are indicative and unofficial.`,
    `Am Fuß jeder Seite weist das PDF darauf hin, dass die Vorhersagen unverbindlich und nicht amtlich sind.`,
    `En bas de chaque page, le PDF rappelle que les prévisions sont indicatives et non officielles.`,
  ],
  "pdf.previewTitle": [`Anteprima del PDF`, `PDF preview`, `PDF-Vorschau`, `Aperçu du PDF`],
  "pdf.previewEmpty": [
    `L'anteprima compare qui dopo aver generato il PDF.`,
    `The preview appears here after you create the PDF.`,
    `Die Vorschau erscheint hier, nachdem du das PDF erstellt hast.`,
    `L'aperçu apparaît ici après la création du PDF.`,
  ],
  "pdf.download": [`Scarica`, `Download`, `Herunterladen`, `Télécharger`],
  "pdf.share": [`Condividi`, `Share`, `Teilen`, `Partager`],
  "pdf.report": [`report marino`, `marine report`, `Seebericht`, `rapport marin`],
  "pdf.today": [`Oggi`, `Today`, `Heute`, `Aujourd'hui`],
  "pdf.tomorrow": [`Domani`, `Tomorrow`, `Morgen`, `Demain`],
  "pdf.depSub": [
    `Corse Milazzo - Lipari con il mare previsto all'ora di partenza`,
    `Milazzo - Lipari sailings with the sea forecast at departure time`,
    `Verbindungen Milazzo - Lipari mit dem Seegang zur Abfahrtszeit`,
    `Traversées Milazzo - Lipari avec la mer prévue à l'heure du départ`,
  ],
  "pdf.depIntro": [
    `Evidenziate in verde le corse consigliate, con il mare più tranquillo. Aliscafi Liberty Lines, navi Siremar.`,
    `Recommended sailings, with the calmest sea, are highlighted in green. Hydrofoils: Liberty Lines; ships: Siremar.`,
    `Empfohlene Verbindungen mit der ruhigsten See sind grün markiert. Tragflügelboote: Liberty Lines, Schiffe: Siremar.`,
    `Les traversées conseillées, avec la mer la plus calme, sont surlignées en vert. Hydroglisseurs : Liberty Lines ; navires : Siremar.`,
  ],
  "pdf.notices": [`Avvisi traghetti`, `Ferry notices`, `Fährhinweise`, `Avis ferries`],
  "pdf.noticesIntro": [
    `Messaggi ripresi dai canali Telegram pubblici di Eoltravel e Liberty Lines Milazzo, così come pubblicati e senza verifiche: per orari e cancellazioni fanno fede le comunicazioni ufficiali delle compagnie.`,
    `Messages taken from the public Telegram channels of Eoltravel and Liberty Lines Milazzo, as published, unverified and in their original language (Italian): for timetables and cancellations, the companies' official communications prevail.`,
    `Nachrichten aus den öffentlichen Telegram-Kanälen von Eoltravel und Liberty Lines Milazzo, so wie veröffentlicht, ungeprüft und in Originalsprache (Italienisch): Für Fahrpläne und Ausfälle gelten die offiziellen Mitteilungen der Reedereien.`,
    `Messages repris des chaînes Telegram publiques d'Eoltravel et de Liberty Lines Milazzo, tels que publiés, sans vérification et dans leur langue d'origine (italien) : pour les horaires et les annulations, seules les communications officielles des compagnies font foi.`,
  ],
  "pdf.disclaimer": [
    `Previsioni indicative e non ufficiali, elaborate automaticamente da Open-Meteo, Copernicus Marine, MET Norway e Windfinder. Non sostituiscono i bollettini ufficiali né le comunicazioni delle compagnie di navigazione: verifica sempre le fonti ufficiali prima di uscire in mare o di partire.`,
    `Indicative, unofficial forecasts generated automatically from Open-Meteo, Copernicus Marine, MET Norway and Windfinder data. They do not replace official bulletins or the shipping companies' communications: always check official sources before going to sea or setting off.`,
    `Unverbindliche, nicht amtliche Vorhersagen, automatisch aus Daten von Open-Meteo, Copernicus Marine, MET Norway und Windfinder erstellt. Sie ersetzen weder amtliche Berichte noch die Mitteilungen der Reedereien: Prüfe vor jeder Ausfahrt oder Abreise immer die offiziellen Quellen.`,
    `Prévisions indicatives et non officielles, générées automatiquement à partir des données d'Open-Meteo, de Copernicus Marine, de MET Norway et de Windfinder. Elles ne remplacent ni les bulletins officiels ni les communications des compagnies maritimes : vérifiez toujours les sources officielles avant de prendre la mer ou de partir.`,
  ],
  "blk.onde": [`Altezza onda`, `Wave height`, `Wellenhöhe`, `Hauteur des vagues`],
  "blk.grafico": [`Grafico onde 24 ore`, `24-hour wave chart`, `Wellendiagramm 24 Stunden`, `Graphique des vagues sur 24 h`],
  "blk.previsione": [`Previsioni`, `Forecast`, `Vorhersage`, `Prévisions`],
  "blk.giorni": [`Previsioni 7 giorni`, `7-day forecast`, `7-Tage-Vorhersage`, `Prévisions sur 7 jours`],
  "blk.partenze": [
    `Quando partire (corse consigliate)`,
    `When to leave (recommended sailings)`,
    `Wann abfahren (empfohlene Verbindungen)`,
    `Quand partir (traversées conseillées)`,
  ],
  "blk.dati": [`Condizioni attuali`, `Current conditions`, `Aktuelle Bedingungen`, `Conditions actuelles`],
  "blk.aliscafi": [`Ultimi 3 avvisi Eoltravel (Telegram)`, `Latest 3 Eoltravel notices (Telegram)`, `Letzte 3 Eoltravel-Hinweise (Telegram)`, `3 derniers avis Eoltravel (Telegram)`],
  "blk.tabella": [`Vento e onde ogni 3 ore (Lipari, Milazzo)`, `Wind and waves every 3 hours (Lipari, Milazzo)`, `Wind und Wellen alle 3 Stunden (Lipari, Milazzo)`, `Vent et vagues toutes les 3 h (Lipari, Milazzo)`],
  "blk.liberty": [
    `Avvisi Liberty Lines (Telegram)`,
    `Liberty Lines notices (Telegram)`,
    `Liberty-Lines-Hinweise (Telegram)`,
    `Avis Liberty Lines (Telegram)`,
  ],
};

export function tr(key, vars, lang = current) {
  const row = D[key];
  let s = row ? row[IDX[lang] ?? 0] ?? row[0] : key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? "" : String(vars[k])));
  return s;
}

export const LangContext = createContext({ lang: "it", setLang: () => {}, t: (k, v) => tr(k, v, "it") });

export function LangProvider({ children }) {
  const [lang, setLangState] = useState("it");

  // La lingua salvata si applica dopo il primo caricamento, così server e browser partono uguali.
  useEffect(() => {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      saved = null;
    }
    if (saved && IDX[saved] != null && saved !== "it") {
      current = saved;
      setLangState(saved);
    }
    if (typeof document !== "undefined") document.documentElement.lang = saved && IDX[saved] != null ? saved : "it";
  }, []);

  const setLang = useCallback((next) => {
    if (IDX[next] == null) return;
    current = next;
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (e) {
      /* memoria del browser non disponibile */
    }
    if (typeof document !== "undefined") document.documentElement.lang = next;
  }, []);

  const value = useMemo(() => ({ lang, setLang, t: (k, v) => tr(k, v, lang) }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useT = () => useContext(LangContext);

// Frequenze di tripRoutes.js (scritte in italiano) nella lingua corrente.
const FREQ_KEYS = {
  "Più corse al giorno": "freq.always",
  "1–3 corse al giorno": "freq.daily",
  "Alcuni giorni": "freq.few",
  Stagionale: "freq.season",
};
export const freqLabel = (text, lang = current) => (FREQ_KEYS[text] ? tr(FREQ_KEYS[text], null, lang) : text);

// "Aliscafo" / "Nave" (o "aliscafo" / "nave") nella lingua corrente.
export const meansLabel = (means, { lower = false } = {}, lang = current) => {
  const ship = /nave/i.test(String(means));
  return tr(ship ? (lower ? "means.shipLower" : "means.ship") : lower ? "means.hydrofoilLower" : "means.hydrofoil", null, lang);
};

// Data e ora di un messaggio (es. "28 nov, 16:45") nella lingua corrente.
export function stampLabel(iso, fallback = "", lang = current) {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  return new Intl.DateTimeFormat(localeOf(lang), {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Rome",
  }).format(d);
}

// "1 novembre 2026" (scritto in italiano negli orari) nella lingua corrente.
const IT_MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
export function localizeItDate(text, lang = current) {
  const m = String(text || "").match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/i);
  if (!m) return text;
  const month = IT_MONTHS.indexOf(m[2].toLowerCase());
  if (month < 0) return text;
  const d = new Date(Date.UTC(Number(m[3]), month, Number(m[1]), 12));
  return new Intl.DateTimeFormat(localeOf(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}
