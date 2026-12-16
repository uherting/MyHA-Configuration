/**
 * HA MoviesDB – Lovelace-Karte
 *
 * Reines Vanilla-Web-Component (keine Build-Schritte, kein lit-Import nötig),
 * damit die Karte einfach als statische Datei von der Integration ausgeliefert
 * werden kann. Kommuniziert ausschließlich über die WebSocket-Befehle des
 * "ha_moviesdb"-Custom-Components.
 */

// Der komplette Inhalt läuft in einer eigenen, isolierten Funktion (IIFE).
// Grund: const/class-Deklarationen auf oberster Ebene eines klassischen
// <script>-Tags teilen sich den globalen Gültigkeitsbereich der gesamten
// Seite. Würde diese Datei aus irgendeinem Grund zweimal geladen (z.B. durch
// eine noch nicht bereinigte alte Registrierung nach einem Update), würde
// die zweite Ausführung sonst mit einem fatalen "Identifier 'DOMAIN' has
// already been declared" abstürzen, bevor überhaupt eine interne Prüfung
// greifen könnte. Innerhalb der Funktion ist das kein Problem mehr, und die
// customElements.get()-Prüfung unten sorgt dafür, dass eine zweite
// Ausführung einfach folgenlos bleibt statt abzustürzen.
(function () {
  "use strict";

const DOMAIN = "ha_moviesdb";

// Spaltenzahl der Listen: "auto" richtet sich nach poster_size, 1 ist eine
// Listenansicht mit Beschreibung. Die Wahl am Gerät wird im Browser gemerkt.
const COLUMN_CHOICES = ["auto", "1", "2", "3"];
const COLUMNS_STORAGE_KEY = "ha_moviesdb_columns";

// Kachelgröße der Poster in Watchlist/Archiv (Kartenoption `poster_size`).
const POSTER_SIZES = {
  small: { min: 120, height: 168 },
  medium: { min: 160, height: 224 },
  large: { min: 200, height: 280 },
};

// --- Mehrsprachigkeit -------------------------------------------------------
// Die Kartensprache folgt der Sprache des angemeldeten Home-Assistant-Benutzers
// (hass.locale.language). Deutsch und Englisch sind fest eingebaut. Für weitere
// Sprachen lädt die Karte optional www/translations/<sprache>.json (z.B.
// fr.json) - fehlt die Datei oder ein Schlüssel, wird Englisch verwendet.
const TRANSLATIONS = {
  de: {
    tab_watchlist: "Watchlist",
    tab_archive: "Archiv",
    tab_search: "Film hinzufügen",
    tab_nowplaying: "Neu",
    source_cinema: "Kino",
    provider_hint: "Neueste Filme bei {provider} in {region} · Datenquelle: themoviedb.org (kostenlose API)",
    provider_hint_generic: "Neueste Filme bei {provider} · Datenquelle: themoviedb.org (kostenlose API)",
    loading_provider: "Lade Filme …",
    empty_provider: "Aktuell wurden keine Filme bei diesem Streamingdienst gefunden.",
    err_provider: "Filme des Streamingdienstes konnten nicht geladen werden.",
    nowplaying_hint: "Aktuell im Kino in {region} · Datenquelle: themoviedb.org (kostenlose API)",
    nowplaying_hint_generic: "Aktuell im Kino · Datenquelle: themoviedb.org (kostenlose API)",
    loading_nowplaying: "Lade Kinofilme …",
    empty_nowplaying: "Aktuell wurden keine Kinofilme gefunden.",
    err_nowplaying: "Kinofilme konnten nicht geladen werden.",
    mode_nowplaying: "Derzeit",
    mode_upcoming: "Demnächst",
    upcoming_hint: "Demnächst im Kino in {region} · Datenquelle: themoviedb.org (kostenlose API)",
    upcoming_hint_generic: "Demnächst im Kino · Datenquelle: themoviedb.org (kostenlose API)",
    loading_upcoming: "Lade kommende Kinofilme …",
    empty_upcoming: "Aktuell wurden keine kommenden Kinofilme gefunden.",
    err_upcoming: "Kommende Kinofilme konnten nicht geladen werden.",
    trailer_link: "▶ Trailer auf YouTube ansehen",
    loading_trailer: "Suche Trailer …",
    no_overview: "Keine Beschreibung verfügbar.",
    rating_tooltip: "TMDB-Nutzerbewertung ({votes} Stimmen)",
    overview_more: "Mehr",
    overview_less: "Weniger",
    empty_watchlist: "Noch keine Filme in der Watchlist. Wechsle oben zu „Film hinzufügen“ oder „Im Kino“, um loszulegen.",
    empty_archive: "Noch keine archivierten Filme. Markiere einen Film in der Detailansicht als gesehen, um ihn ins Archiv zu verschieben.",
    available: "Verfügbar: {list}",
    search_placeholder: "Filmtitel eingeben …",
    filter_placeholder: "Liste durchsuchen …",
    no_filter_results: "Keine Filme in dieser Liste gefunden.",
    persons_for: "Vorgemerkt für",
    poster_size_label: "Postergröße",
    poster_size_small: "Klein",
    poster_size_medium: "Mittel",
    poster_size_large: "Groß",
    poster_enlarge: "Poster vergrößern",
    columns_label: "Spalten",
    show_header_label: "Titelzeile (Logo und Name) anzeigen",
    clear_input: "Eingabe löschen",
    columns_auto: "Auto",
    err_persons: "Die Personen konnten nicht gespeichert werden.",
    data_source: "Datenquelle: themoviedb.org (kostenlose API)",
    searching: "Suche läuft …",
    no_results: "Keine Treffer.",
    added: "Hinzugefügt",
    add: "Hinzufügen",
    back: "‹ Zurück zur Übersicht",
    loading_movie: "Lade Film …",
    mark_unwatched: "Als ungesehen markieren",
    mark_watched: "Als gesehen markieren",
    watched_badge: "Gesehen",
    unarchive: "Aus Archiv zurückholen",
    archive: "Ins Archiv verschieben",
    remove: "Aus Watchlist entfernen",
    confirm_remove: "„{title}“ wirklich aus der Watchlist entfernen?",
    confirm_remove_yes: "Entfernen",
    cancel: "Abbrechen",
    available_on_title: "Verfügbar auf",
    loading_availability: "Lade Verfügbarkeit …",
    cat_flatrate: "Streaming (Abo)",
    cat_free: "Kostenlos",
    cat_ads: "Kostenlos mit Werbung",
    cat_rent: "Leihen",
    cat_buy: "Kaufen",
    no_availability_region: "Aktuell keine bekannte Streaming-Verfügbarkeit in {region}.",
    no_availability: "Aktuell keine bekannte Streaming-Verfügbarkeit.",
    hint_providers: "Tipp: Trage deine Streamingdienste unter Einstellungen → Geräte & Dienste → HA MoviesDB → Konfigurieren ein, damit sie hier hervorgehoben werden.",
    all_options_link: "Alle Optionen auf TMDB ansehen",
    attribution_suffix: " · Daten von JustWatch, bereitgestellt über TMDB.",
    attribution_only: "Verfügbarkeitsdaten von JustWatch, bereitgestellt über TMDB.",
    movie_fallback: "Film",
    added_toast: "„{title}“ wurde zur Watchlist hinzugefügt.",
    err_load_list: "Konnte Watchlist nicht laden. Ist die Integration eingerichtet?",
    err_search: "Suche fehlgeschlagen.",
    err_add: "Film konnte nicht hinzugefügt werden.",
    err_remove: "Film konnte nicht entfernt werden.",
    err_load_movie: "Film konnte nicht geladen werden.",
    err_watched: "Konnte Sehstatus nicht ändern.",
    err_archived: "Konnte Archivstatus nicht ändern.",
    err_not_configured: "Die Integration ist nicht eingerichtet.",
    err_not_found: "Der Film wird nicht verfolgt.",
    err_tmdb: "Fehler bei der Kommunikation mit themoviedb.org. Details stehen im Home-Assistant-Log.",
    editor_text: "Breite und Höhe lassen sich über den Reiter „Layout“ einstellen. Region und eigene Streamingdienste werden unter Einstellungen → Geräte & Dienste → HA MoviesDB → Konfigurieren eingestellt.",
    card_description: "Film-Watchlist mit themoviedb.org als Datenquelle – inkl. Streaming-Verfügbarkeit.",
  },
  en: {
    tab_watchlist: "Watchlist",
    tab_archive: "Archive",
    tab_search: "Add movie",
    tab_nowplaying: "New",
    source_cinema: "Cinema",
    provider_hint: "Latest movies on {provider} in {region} · Data source: themoviedb.org (free API)",
    provider_hint_generic: "Latest movies on {provider} · Data source: themoviedb.org (free API)",
    loading_provider: "Loading movies …",
    empty_provider: "No movies found for this streaming service right now.",
    err_provider: "Could not load the movies of this streaming service.",
    nowplaying_hint: "Currently in theaters in {region} · Data source: themoviedb.org (free API)",
    nowplaying_hint_generic: "Currently in theaters · Data source: themoviedb.org (free API)",
    loading_nowplaying: "Loading movies in theaters …",
    empty_nowplaying: "No movies in theaters found right now.",
    err_nowplaying: "Could not load the movies in theaters.",
    mode_nowplaying: "Now playing",
    mode_upcoming: "Coming soon",
    upcoming_hint: "Coming soon to theaters in {region} · Data source: themoviedb.org (free API)",
    upcoming_hint_generic: "Coming soon to theaters · Data source: themoviedb.org (free API)",
    loading_upcoming: "Loading upcoming movies …",
    empty_upcoming: "No upcoming movies found right now.",
    err_upcoming: "Could not load the upcoming movies.",
    trailer_link: "▶ Watch trailer on YouTube",
    loading_trailer: "Looking for a trailer …",
    no_overview: "No description available.",
    rating_tooltip: "TMDB user score ({votes} votes)",
    overview_more: "More",
    overview_less: "Less",
    empty_watchlist: "No movies on your watchlist yet. Switch to “Add movie” or “In theaters” above to get started.",
    empty_archive: "No archived movies yet. Mark a movie as watched in its detail view to move it to the archive.",
    available: "Available: {list}",
    search_placeholder: "Enter movie title …",
    filter_placeholder: "Search this list …",
    no_filter_results: "No movies found in this list.",
    persons_for: "Tagged for",
    poster_size_label: "Poster size",
    poster_size_small: "Small",
    poster_size_medium: "Medium",
    poster_size_large: "Large",
    poster_enlarge: "Enlarge poster",
    columns_label: "Columns",
    show_header_label: "Show title bar (logo and name)",
    clear_input: "Clear input",
    columns_auto: "Auto",
    err_persons: "Could not save the people.",
    data_source: "Data source: themoviedb.org (free API)",
    searching: "Searching …",
    no_results: "No results.",
    added: "Added",
    add: "Add",
    back: "‹ Back to overview",
    loading_movie: "Loading movie …",
    mark_unwatched: "Mark as unwatched",
    mark_watched: "Mark as watched",
    watched_badge: "Watched",
    unarchive: "Restore from archive",
    archive: "Move to archive",
    remove: "Remove from watchlist",
    confirm_remove: "Really remove “{title}” from the watchlist?",
    confirm_remove_yes: "Remove",
    cancel: "Cancel",
    available_on_title: "Available on",
    loading_availability: "Loading availability …",
    cat_flatrate: "Streaming (subscription)",
    cat_free: "Free",
    cat_ads: "Free with ads",
    cat_rent: "Rent",
    cat_buy: "Buy",
    no_availability_region: "No known streaming availability in {region} right now.",
    no_availability: "No known streaming availability right now.",
    hint_providers: "Tip: Enter your streaming services under Settings → Devices & Services → HA MoviesDB → Configure to have them highlighted here.",
    all_options_link: "See all options on TMDB",
    attribution_suffix: " · Data from JustWatch, provided via TMDB.",
    attribution_only: "Availability data from JustWatch, provided via TMDB.",
    movie_fallback: "Movie",
    added_toast: "“{title}” was added to the watchlist.",
    err_load_list: "Could not load the watchlist. Is the integration set up?",
    err_search: "Search failed.",
    err_add: "Could not add the movie.",
    err_remove: "Could not remove the movie.",
    err_load_movie: "Could not load the movie.",
    err_watched: "Could not change the watched status.",
    err_archived: "Could not change the archive status.",
    err_not_configured: "The integration is not set up.",
    err_not_found: "This movie is not on your watchlist.",
    err_tmdb: "Error communicating with themoviedb.org. See the Home Assistant log for details.",
    editor_text: "Width and height can be set on the “Layout” tab. Region and your own streaming services are set under Settings → Devices & Services → HA MoviesDB → Configure.",
    card_description: "Movie watchlist using themoviedb.org as data source – including streaming availability.",
  },
  fr: {
    tab_watchlist: "Favoris",
    tab_archive: "Archive",
    tab_search: "Ajouter un film",
    tab_nowplaying: "Nouveautés",
    source_cinema: "Cinéma",
    provider_hint: "Derniers films sur {provider} en {region} · Source: themoviedb.org (API gratuite)",
    provider_hint_generic: "Derniers films sur {provider} · Source: themoviedb.org (API gratuite)",
    loading_provider: "Chargement des films …",
    empty_provider: "Aucun film trouvé pour ce service de streaming pour le moment.",
    err_provider: "Impossible de charger les films de ce service de streaming.",
    nowplaying_hint: "Actuellement au cinéma en {region} · Source: themoviedb.org (API gratuite)",
    nowplaying_hint_generic: "Actuellement au cinéma · Source: themoviedb.org (API gratuite)",
    loading_nowplaying: "Chargement des films au cinéma …",
    empty_nowplaying: "Aucun film au cinéma trouvé pour le moment.",
    err_nowplaying: "Impossible de charger les films au cinéma.",
    mode_nowplaying: "Disponible actuellement",
    mode_upcoming: "Prochainement disponible",
    upcoming_hint: "Prochainement disponible au cinéma en {region} · Source: themoviedb.org (API gratuite)",
    upcoming_hint_generic: "Prochainement disponible au cinéma · Source: themoviedb.org (API gratuite)",
    loading_upcoming: "Chargement des films à venir …",
    empty_upcoming: "Aucun film à venir pour le moment.",
    err_upcoming: "Impossible de charger les films à venir.",
    trailer_link: "▶ Regarder la bande-annonce sur YouTube",
    loading_trailer: "Recherche d'une bande-annonce …",
    no_overview: "Pas de description disponible.",
    rating_tooltip: "Note des utilisateurs TMDB ({votes} votes)",
    overview_more: "Plus",
    overview_less: "Moins",
    empty_watchlist: "Aucun film en favori pour le moment. Allez dans l'onglet “Ajouter un film” ou “Au cinéma” pour commencer.",
    empty_archive: "Aucun film archivé pour le moment. Marquez comme vu dans la vue détaillée pour le déplacer dans l'archive.",
    available: "Disponible sur : {list}",
    search_placeholder: "Entrez le titre du film …",
    filter_placeholder: "Cherchez dans cette liste …",
    no_filter_results: "Aucun film trouvé dans cette liste.",
    persons_for: "Taggé pour",
    poster_size_label: "Taille de l'affiche",
    poster_size_small: "Petite",
    poster_size_medium: "Moyenne",
    poster_size_large: "Grande",
    poster_enlarge: "Agrandir l'affiche",
    columns_label: "Colonnes",
    show_header_label: "Afficher la barre de titre (logo et nom)",
    clear_input: "Effacer la saisie",
    columns_auto: "Auto",
    err_persons: "Impossible d'enregistrer les personnes.",
    data_source: "Source: themoviedb.org (API gratuite)",
    searching: "Recherche …",
    no_results: "Aucun résultat.",
    added: "Ajouté",
    add: "Ajouter",
    back: "‹ Retour à la liste",
    loading_movie: "Chargement du film …",
    mark_unwatched: "Marquer comme non vu",
    mark_watched: "Marquer comme vu",
    watched_badge: "Vu",
    unarchive: "Sortir de l'archive",
    archive: "Archiver",
    remove: "Retirer des favoris",
    confirm_remove: "Vraiment retirer « {title} » des favoris ?",
    confirm_remove_yes: "Retirer",
    cancel: "Annuler",
    available_on_title: "Disponible sur",
    loading_availability: "Recherche de disponibilités …",
    cat_flatrate: "Streaming (abonnement)",
    cat_free: "Gratuit",
    cat_ads: "Gratuit avec publicité",
    cat_rent: "Louer",
    cat_buy: "Acheter",
    no_availability_region: "Pas de disponibilité en streaming en {region} pour le moment.",
    no_availability: "Pas de disponibilité en streaming pour le moment.",
    hint_providers: "Astuce: Renseignez vos services de streaming depuis les paramètres de l'intégration.",
    all_options_link: "Voir toutes les options sur TMDB",
    attribution_suffix: " · Données de JustWatch, via TMDB.",
    attribution_only: "Info de disponibilité depuis JustWatch, via TMDB.",
    movie_fallback: "Film",
    added_toast: "“{title}” a été ajouté à vos favoris.",
    err_load_list: "Impossible de charger les favoris. Est-ce que l'intégration a été configurée ?",
    err_search: "Échec de la recherche.",
    err_add: "Impossible d'ajouter le film.",
    err_remove: "Impossible de supprimer le film.",
    err_load_movie: "Impossible de charger le film.",
    err_watched: "Impossible de changer le statut de visionnage.",
    err_archived: "Impossible de changer le statut d'archive.",
    err_not_configured: "L'intégration n'est pas configurée.",
    err_not_found: "Ce film n'est pas dans vos favoris.",
    err_tmdb: "Erreur de communication avec themoviedb.org. Consulter les journaux de Home Assistant pour plus de détails.",
    editor_text: "La largeur et la hauteur peuvent être configurées dans l'onglet “Mise en page”. La région et vos services de streaming se règlent sous Paramètres → Appareils et services → HA MoviesDB → Configurer.",
    card_description: "Films favoris utilisant themoviedb.org comme source de données – incluant la disponibilité sur les plateformes de streaming.",
  },
};

const EXTRA_TABLES = {};

function detectLang(hass) {
  const raw =
    (hass && ((hass.locale && hass.locale.language) || hass.language)) ||
    (typeof navigator !== "undefined" ? navigator.language : "") ||
    "en";
  const lang = String(raw).toLowerCase().split(/[-_]/)[0];
  return /^[a-z]{2,3}$/.test(lang) ? lang : "en";
}

function loadExtraTable(lang, onLoaded) {
  if (TRANSLATIONS[lang] || lang in EXTRA_TABLES) return;
  EXTRA_TABLES[lang] = null;
  fetch(`/${DOMAIN}/translations/${lang}.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((table) => {
      if (table && typeof table === "object") {
        EXTRA_TABLES[lang] = table;
        onLoaded();
      }
    })
    .catch(() => {
      // Keine Übersetzungsdatei für diese Sprache - Englisch bleibt aktiv.
    });
}

function translate(lang, key, vars) {
  const table = TRANSLATIONS[lang] || EXTRA_TABLES[lang] || {};
  let text = table[key] !== undefined ? table[key] : TRANSLATIONS.en[key];
  if (text === undefined) return key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.split(`{${name}}`).join(String(value));
    }
  }
  return text;
}

// Hinweis: Es wird bewusst KEIN Google-Fonts-Import genutzt (das würde bei
// jedem Kartenaufruf die IP-Adresse an Google übertragen, was in
// Deutschland ohne Einwilligung als DSGVO-Verstoß gilt, vgl. LG München I,
// Urt. v. 20.01.2022 - 3 O 17493/20). Stattdessen kommen robuste
// System-Font-Stacks zum Einsatz, die auf jedem Gerät ohne Netzwerkzugriff
// vorhanden sind.
const HEADLINE_FONT =
  "'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif";
const BODY_FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";

// Filterfeld erst ab dieser Listengröße anzeigen
const LIST_FILTER_MIN_ITEMS = 20;
const PROVIDER_CATEGORY_ORDER = ["flatrate", "free", "ads", "rent", "buy"];

const STYLES = `
  :host {
    --tmdb-bg: #12141c;
    --tmdb-surface: #1b1e29;
    --tmdb-surface-alt: #232738;
    --tmdb-border: #2a2f42;
    --tmdb-accent: #e8b34d;
    --tmdb-accent-soft: rgba(232, 179, 77, 0.16);
    --tmdb-watched: #4fb286;
    --tmdb-text: #eef0f5;
    --tmdb-text-muted: #8b93a7;
    display: flex;
    flex-direction: column;
    /* In einer Sections-Ansicht mit fester Zeilenzahl gibt die Rasterzelle
       eine echte Pixelhöhe vor - height:100% füllt sie dann komplett aus.
       Ohne eine solche Zelle (Masonry, "auto" Zeilen) hat der Elternknoten
       keine definierte Höhe, wodurch height:100% laut CSS-Spezifikation zu
       "auto" wird - die Karte wächst dann ganz normal mit ihrem Inhalt. */
    height: 100%;
    font-family: ${BODY_FONT};
    color: var(--tmdb-text);
  }

  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    background: var(--tmdb-bg);
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid var(--tmdb-border);
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 18px 20px 14px 20px;
    background: linear-gradient(180deg, var(--tmdb-surface) 0%, var(--tmdb-bg) 100%);
  }

  .header-title {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .header-title img {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    flex-shrink: 0;
  }

  .header h1 {
    font-family: ${HEADLINE_FONT};
    font-weight: 700;
    font-size: 24px;
    letter-spacing: 0.2px;
    margin: 0;
  }

  .tabs {
    display: flex;
    gap: 4px;
    padding: 0 20px;
    background: var(--tmdb-surface);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .tab {
    flex: none;
    white-space: nowrap;
    padding: 10px 4px;
    margin-right: 20px;
    font-size: 14px;
    font-weight: 600;
    color: var(--tmdb-text-muted);
    border-bottom: 2px solid transparent;
    cursor: pointer;
    user-select: none;
  }

  .tab.active {
    color: var(--tmdb-accent);
    border-bottom-color: var(--tmdb-accent);
  }

  .body {
    position: relative;
    flex: 1 1 auto;
    min-height: 120px;
    max-height: var(--body-max, max(520px, calc(100dvh - 280px)));
    /* Die Obergrenze gilt inklusive Innenabstand, sonst wird sie um dessen
       Höhe überschritten. */
    box-sizing: border-box;
    overflow-y: auto;
    padding: 16px 20px 20px 20px;
  }

  .search-row {
    display: flex;
    gap: 8px;
    margin-bottom: 14px;
  }

  input[type="text"] {
    flex: 1;
    background: var(--tmdb-surface-alt);
    border: 1px solid var(--tmdb-border);
    border-radius: 8px;
    color: var(--tmdb-text);
    padding: 10px 12px;
    font-size: 14px;
    font-family: inherit;
  }

  input[type="text"]:focus {
    outline: none;
    border-color: var(--tmdb-accent);
  }

  .hint {
    color: var(--tmdb-text-muted);
    font-size: 13px;
    padding: 4px 2px 10px 2px;
  }

  .hint a { color: var(--tmdb-text-muted); }

  .error {
    color: #e88b8b;
    font-size: 13px;
    padding: 8px 0;
  }

  .toast {
    position: absolute;
    left: 50%;
    top: 8px;
    transform: translateX(-50%) translateY(0);
    background: var(--tmdb-surface-alt);
    border: 1px solid var(--tmdb-watched);
    color: var(--tmdb-text);
    font-size: 13px;
    font-weight: 600;
    padding: 10px 18px;
    border-radius: 999px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    opacity: 1;
    max-width: calc(100% - 32px);
    text-align: center;
    pointer-events: none;
    z-index: 20;
    transition: opacity 0.25s ease, transform 0.25s ease;
    animation: toast-in 0.2s ease;
  }
  .toast.toast-hide {
    opacity: 0;
    transform: translateX(-50%) translateY(-6px);
  }
  @keyframes toast-in {
    from { opacity: 0; transform: translateX(-50%) translateY(-6px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }

  .result-list { display: flex; flex-direction: column; gap: 8px; padding-right: 4px; }

  .result-row {
    display: flex;
    align-items: center;
    gap: 12px;
    background: var(--tmdb-surface);
    border: 1px solid var(--tmdb-border);
    border-radius: 10px;
    padding: 8px 10px;
    cursor: pointer;
  }
  .result-row:hover { border-color: var(--tmdb-accent); }

  .poster-missing {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border: 1px dashed var(--tmdb-border);
    color: var(--tmdb-text-muted);
  }
  .poster-missing svg { width: 40%; max-width: 48px; height: auto; opacity: 0.6; }

  .input-wrap { position: relative; flex: 1; display: flex; }
  .input-wrap input[type="text"] { padding-right: 34px; }
  .input-clear {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--tmdb-text-muted);
    font-size: 18px;
    line-height: 24px;
    cursor: pointer;
  }
  .input-clear[hidden] { display: none; }
  .input-clear:hover { color: var(--tmdb-text); background: var(--tmdb-border); }

  .poster {
    width: 42px;
    height: 60px;
    border-radius: 6px;
    object-fit: cover;
    background: var(--tmdb-surface-alt);
    flex-shrink: 0;
  }

  .result-info { flex: 1; min-width: 0; }
  .result-title { font-weight: 600; font-size: 14px; }
  .result-meta { color: var(--tmdb-text-muted); font-size: 12px; margin-top: 2px; }

  button.pill,
  a.pill {
    background: var(--tmdb-accent-soft);
    color: var(--tmdb-accent);
    border: 1px solid transparent;
    border-radius: 999px;
    padding: 6px 14px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    text-decoration: none;
  }
  button.pill:hover,
  a.pill:hover { border-color: var(--tmdb-accent); }
  .button-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .mode-switch { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  button.pill.active { background: var(--tmdb-accent); color: var(--tmdb-bg); }
  button.pill:disabled { opacity: 0.5; cursor: default; }
  button.pill.danger { background: transparent; color: var(--tmdb-text-muted); }
  button.pill.danger:hover { color: #e88b8b; border-color: #e88b8b; }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--poster-min, 120px), 1fr));
    gap: 14px;
    padding-right: 4px;
  }

  .movie-card {
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .movie-card .poster { width: 100%; height: var(--poster-height, 168px); border-radius: 8px; }

  .poster-wrap { position: relative; }
  .movie-info { display: flex; flex-direction: column; gap: 6px; min-width: 0; }

  .list-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
  }
  .list-toolbar .persons-filter { margin-bottom: 0; }
  .columns-switch { display: flex; gap: 4px; margin-left: auto; }
  .columns-switch button {
    background: var(--tmdb-surface-alt);
    color: var(--tmdb-text-muted);
    border: 1px solid var(--tmdb-border);
    border-radius: 6px;
    min-width: 28px;
    height: 28px;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .columns-switch button:hover { border-color: var(--tmdb-accent); }
  .columns-switch button.active { background: var(--tmdb-accent); color: var(--tmdb-bg); border-color: var(--tmdb-accent); }

  /* feste Spaltenzahl: Poster im Seitenverhältnis 2:3 statt fester Höhe */
  .grid.fixed .movie-card .poster { height: auto; aspect-ratio: 2 / 3; }
  /* 1 Spalte: Listenansicht, Poster links, Text rechts */
  .grid.single .movie-card { flex-direction: row; gap: 12px; }
  .grid.single .poster-wrap { width: 110px; flex-shrink: 0; }
  .grid.single .poster { cursor: zoom-in; }
  .movie-overview {
    font-size: 12px;
    color: var(--tmdb-text-muted);
    display: -webkit-box;
    -webkit-line-clamp: 5;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* Personen: grau = nicht gewählt, farbig = gewählt */
  .persons { display: flex; gap: 4px; }
  .poster-wrap .persons { position: absolute; top: 6px; left: 6px; }
  .persons-filter { margin-bottom: 10px; align-items: center; gap: 8px; }
  .persons-label { font-size: 12px; color: var(--tmdb-text-muted); }
  .person {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    box-sizing: border-box;
    border: 2px solid #fff;
    background: var(--tmdb-surface-alt);
    color: var(--tmdb-text);
    font-size: 12px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    padding: 0;
    cursor: pointer;
    filter: grayscale(1);
    opacity: 0.75;
  }
  .person img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .person.on { filter: none; opacity: 1; border-color: var(--tmdb-accent); }
  .persons-filter .person, .detail-persons .person { width: 34px; height: 34px; }
  .detail-persons { margin-top: 10px; align-items: center; gap: 8px; }

  .movie-card .title { font-size: 13px; font-weight: 600; line-height: 1.25; }

  .status-badge {
    display: inline-block;
    align-self: flex-start;
    font-size: 10.5px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 999px;
    white-space: nowrap;
    background: rgba(79, 178, 134, 0.18);
    color: var(--tmdb-watched);
  }

  .badge-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }

  .watched-badge {
    display: inline-block;
    align-self: flex-start;
    font-size: 10.5px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 999px;
    white-space: nowrap;
    background: rgba(255, 255, 255, 0.08);
    color: var(--tmdb-text-muted);
  }

  .available-badge {
    font-size: 10.5px;
    color: var(--tmdb-accent);
  }

  .empty {
    color: var(--tmdb-text-muted);
    font-size: 14px;
    padding: 20px 4px;
    text-align: center;
  }

  /* Detailansicht */
  .detail-header { display: flex; gap: 14px; margin-bottom: 14px; }
  .detail-header .poster { width: 120px; height: 180px; border-radius: 8px; cursor: zoom-in; }
  .poster-overlay {
    position: absolute;
    inset: 0;
    z-index: 10;
    background: rgba(0, 0, 0, 0.88);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    cursor: zoom-out;
  }
  .poster-overlay img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    border-radius: 8px;
  }
  .detail-header .meta { flex: 1; min-width: 0; }
  .detail-header h2 {
    font-family: ${HEADLINE_FONT};
    font-size: 22px;
    font-weight: 700;
    margin: 0 0 4px 0;
  }
  .overview {
    font-size: 13.5px;
    color: var(--tmdb-text-muted);
    line-height: 1.4;
    margin-top: 8px;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
    margin-top: 6px;
    font-size: 12px;
    color: var(--tmdb-text-muted);
  }
  .facts .rating { color: var(--tmdb-accent); font-weight: 600; }
  .genres { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .genre-chip {
    background: var(--tmdb-surface-alt);
    border: 1px solid var(--tmdb-border);
    border-radius: 999px;
    padding: 2px 9px;
    font-size: 11px;
    color: var(--tmdb-text-muted);
  }
  .detail-overview {
    font-size: 13.5px;
    line-height: 1.5;
    margin: 0 0 14px 0;
    overflow-wrap: anywhere;
  }
  .detail-overview.clamped {
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .overview-toggle {
    display: block;
    background: none;
    border: none;
    padding: 0;
    margin: -8px 0 14px 0;
    color: var(--tmdb-accent);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .back-link {
    margin-bottom: 12px;
    display: block;
  }
  button.pill.neutral {
    background: transparent;
    color: var(--tmdb-text-muted);
    border-color: var(--tmdb-border);
  }
  button.pill.neutral:hover { color: var(--tmdb-accent); border-color: var(--tmdb-accent); }

  .confirm-overlay {
    position: absolute;
    inset: 0;
    z-index: 20;
    background: rgba(0, 0, 0, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .confirm-dialog {
    background: var(--tmdb-surface);
    border: 1px solid var(--tmdb-border);
    border-radius: 12px;
    padding: 20px;
    max-width: 340px;
    width: 100%;
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.5);
  }
  .confirm-text {
    font-size: 15px;
    line-height: 1.4;
    margin-bottom: 18px;
    overflow-wrap: anywhere;
  }
  .confirm-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  button.pill.danger-solid {
    background: #c0504d;
    color: #fff;
  }
  button.pill.danger-solid:hover { border-color: #e88b8b; }

  .section-title {
    font-family: ${HEADLINE_FONT};
    font-size: 16px;
    font-weight: 700;
    margin: 18px 0 8px 0;
  }

  /* Kategorie-Name und Logos stehen in einer Zeile (bricht bei vielen Logos um) */
  .provider-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    margin-bottom: 8px;
  }
  .provider-group .label {
    font-size: 12px;
    font-weight: 600;
    color: var(--tmdb-text-muted);
    min-width: 92px;
  }
  .provider-row { display: flex; flex-wrap: wrap; gap: 8px; }
  .provider-logo {
    width: 40px;
    height: 40px;
    border-radius: 8px;
    object-fit: cover;
    background: var(--tmdb-surface-alt);
    opacity: 0.45;
    border: 2px solid transparent;
  }
  .provider-logo.mine {
    opacity: 1;
    border-color: var(--tmdb-accent);
  }

  .loading { color: var(--tmdb-text-muted); font-size: 14px; padding: 20px 4px; }

  .tmdb-attribution {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    border-top: 1px solid var(--tmdb-border);
    background: var(--tmdb-surface);
  }
  .tmdb-attribution img {
    height: 14px;
    width: auto;
    opacity: 0.85;
    flex-shrink: 0;
  }
  .tmdb-attribution span {
    color: var(--tmdb-text-muted);
    font-size: 10.5px;
    line-height: 1.4;
  }
  .tmdb-attribution a { color: var(--tmdb-text-muted); }

  .provider-attribution {
    font-size: 10.5px;
    color: var(--tmdb-text-muted);
    margin-top: 4px;
  }
  .provider-attribution a { color: var(--tmdb-text-muted); }
`;

// Die Vorschau im Dialog "Karte hinzufügen" erzeugt die Karte direkt in
// <hui-card-picker> und setzt dabei NICHT die Eigenschaft "preview" (die ist im
// Dashboard-Bearbeitungsmodus dagegen für echte Karten true). Deshalb erkennen
// wir den Dialog über die Elternkette.
function inCardPicker(el) {
  let n = el;
  for (let i = 0; i < 60 && n; i++) {
    if (n.tagName === "HUI-CARD-PICKER") return true;
    const root = n.getRootNode && n.getRootNode();
    n = n.parentElement || (root && root.host) || null;
  }
  return false;
}

class HaMoviesDbCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._activeTab = "watchlist";
    this._tracked = [];
    this._searchQuery = "";
    this._searchResults = null;
    this._searching = false;
    this._listFilter = "";
    this._cinemaMode = "nowplaying";
    this._newSource = "cinema"; // "cinema" oder die TMDB-ID eines Streamingdienstes
    this._cinema = {
      nowplaying: { items: null, region: "", loading: false, loadedAt: 0 },
      upcoming: { items: null, region: "", loading: false, loadedAt: 0 },
    };
    this._preview = null;
    this._trailers = {};
    this._trailerLoading = new Set();
    this._listScroll = 0;
    this._scrollOverride = null;
    this._selectedMovieId = null;
    this._detail = null;
    this._settings = { region: "", providers: [], persons: [] };
    this._personFilter = [];
    this._posterOverlay = false;
    this._confirmRemove = null;
    this._overviewExpanded = false;
    this._columns = null;
    this._error = null;
    this._successMessage = null;
    this._successTimeout = null;
    this._successFadeTimeout = null;
    this._initialized = false;
    this._searchDebounce = null;
  }

  setConfig(config) {
    this._config = config || {};
  }

  set hass(hass) {
    this._hass = hass;
    loadExtraTable(detectLang(hass), () => this._render());
    if (!this._initialized) {
      this._initialized = true;
      this._render();
      this._loadTracked();
      this._loadSettings();
    }
  }

  connectedCallback() {
    // Erste Darstellung lief evtl. vor dem Einhängen - im Karten-Dialog neu zeichnen.
    if (this._initialized && inCardPicker(this)) this._render();
    this._onWindowResize = () => this._scheduleFitHeight();
    window.addEventListener("resize", this._onWindowResize);
    // Die Position der Karte steht erst fest, wenn Home Assistant das Dashboard
    // fertig aufgebaut hat - deshalb nach dem Anhängen mehrfach nachmessen.
    this._fitTimers = [200, 800, 2000].map((ms) =>
      setTimeout(() => this._scheduleFitHeight(), ms)
    );
    if (typeof ResizeObserver !== "undefined") {
      this._fitObserver = new ResizeObserver(() => this._scheduleFitHeight());
      this._fitObserver.observe(document.documentElement);
    }
    this._scheduleFitHeight();
  }

  disconnectedCallback() {
    if (this._onWindowResize) {
      window.removeEventListener("resize", this._onWindowResize);
      this._onWindowResize = null;
    }
    (this._fitTimers || []).forEach(clearTimeout);
    this._fitTimers = null;
    if (this._fitObserver) {
      this._fitObserver.disconnect();
      this._fitObserver = null;
    }
  }

  _scheduleFitHeight() {
    if (this._fitFrame) return;
    this._fitFrame = requestAnimationFrame(() => {
      this._fitFrame = null;
      this._fitHeight();
    });
  }

  // Die Karte soll bis zum unteren Fensterrand reichen, ohne dass die Seite
  // dadurch scrollt. Dafür wird die Obergrenze des Inhaltsbereichs aus der
  // tatsächlichen Position der Karte im Fenster berechnet, statt einen festen
  // Wert zu schätzen (Kopfzeile, Tabs und Dashboard-Ränder sind je nach
  // Ansicht unterschiedlich hoch). Das gilt auch in der Panel-Ansicht: Home
  // Assistant gibt der Karte dort keine feste Höhe vor.
  _fitHeight() {
    const root = this.shadowRoot;
    const card = root && root.querySelector(".card");
    const body = root && root.querySelector(".body");
    if (!card || !body || !this.isConnected) return;

    // Oberkante des Inhaltsbereichs relativ zum Anfang der Seite: gescrollte
    // Container werden zurückgerechnet, sonst würde das Ergebnis vom
    // aktuellen Scrollstand abhängen. Das Dokument selbst zählt nur einmal.
    let top = body.getBoundingClientRect().top;
    for (let node = body; node; ) {
      node = node.assignedSlot || node.parentNode || node.host;
      if (node && node.scrollTop && node !== document.documentElement) top += node.scrollTop;
    }
    top += window.scrollY;
    // Alles unterhalb des Inhaltsbereichs (Fußzeile, Rahmen) gehört zur Karte.
    // Gemessen wird bis zur Fußzeile, nicht bis zum Kartenrand: Füllt die Karte
    // eine vorgegebene Fläche (Panel-Ansicht), wäre darunter sonst Leerraum
    // mitgezählt.
    const bodyBottom = body.getBoundingClientRect().bottom;
    const footer = root.querySelector(".tmdb-attribution");
    const below = footer
      ? footer.getBoundingClientRect().bottom - bodyBottom + 2 // + Kartenrahmen
      : card.getBoundingClientRect().bottom - bodyBottom;
    // Rand unter der Karte: Reicht die Karte bis zum Fensterrand, füllt sie die
    // Fläche selbst aus (Panel-Ansicht) und braucht keinen Rand. Sonst lässt
    // Home Assistant unter den Karten Abstand.
    const fillsWindow = Math.abs(this.getBoundingClientRect().bottom - window.innerHeight) < 2;
    const reserve = fillsWindow ? 0 : 32;
    const available = Math.floor(window.innerHeight - top - below - reserve);
    const value = Math.max(520, available);
    if (this._lastBodyMax !== value) {
      this._lastBodyMax = value;
      this.style.setProperty("--body-max", `${value}px`);
    }
    // Messwerte zur Fehlersuche (im Browser unter Elemente am Kartenknoten sichtbar).
    this.dataset.fit = JSON.stringify({
      top: Math.round(top),
      below: Math.round(below),
      reserve,
      inner: window.innerHeight,
      max: value,
      fillsWindow,
    });
  }

  // Home Assistant setzt isPanel auf true, wenn die Karte in einem Dashboard
  // mit Panel-Ansicht (eine einzelne Karte, volle Fläche) angezeigt wird.
  set isPanel(value) {
    this._isPanel = !!value;
    this.toggleAttribute("panel", this._isPanel);
  }

  get isPanel() {
    return !!this._isPanel;
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    // Erlaubt in der "Sections"-Ansicht das Anpassen von Breite UND Höhe per
    // Ziehen am Rand im Dashboard-Editor. Standard: volle Breite (12 Spalten),
    // 8 Zeilen.
    return {
      columns: 12,
      rows: 8,
      min_columns: 6,
      max_columns: 12,
      min_rows: 4,
      max_rows: 16,
    };
  }

  static getStubConfig() {
    return {};
  }

  static getConfigElement() {
    // Diese Karte hat keine Konfigurationsoptionen, deshalb reicht ein
    // leerer/minimaler Editor. Entscheidend ist aber, DASS überhaupt einer
    // vorhanden ist: Ohne getConfigElement() zeigt Home Assistant im
    // Karten-Editor-Dialog gar keine Tab-Leiste an (weder "Sichtbarkeit"
    // noch "Layout"), sondern nur eine reine YAML-Ansicht.
    return document.createElement("ha-moviesdb-card-editor");
  }

  async _loadTracked() {
    try {
      const res = await this._hass.callWS({ type: `${DOMAIN}/list_tracked` });
      this._tracked = res.movies || [];
      this._error = null;
    } catch (err) {
      this._error = this._t("err_load_list");
    }
    this._render();
  }

  async _loadSettings() {
    try {
      const res = await this._hass.callWS({ type: `${DOMAIN}/get_settings` });
      this._settings = res || { region: "", providers: [] };
    } catch (err) {
      // Einstellungen sind nur für die Hervorhebung wichtig - ein Fehler
      // hier soll die Karte nicht blockieren.
    }
    this._render();
  }

  // Spaltenwahl: Auswahl am Gerät (localStorage) vor der Kartenoption `columns`.
  _getColumns() {
    if (this._columns === null) {
      let stored = null;
      try {
        stored = window.localStorage.getItem(COLUMNS_STORAGE_KEY);
      } catch {
        // localStorage nicht verfügbar - egal
      }
      const configured = this._config.columns === undefined ? "auto" : String(this._config.columns);
      this._columns = COLUMN_CHOICES.includes(stored) ? stored : COLUMN_CHOICES.includes(configured) ? configured : "auto";
    }
    return this._columns;
  }

  _setColumns(value) {
    this._columns = value;
    try {
      window.localStorage.setItem(COLUMNS_STORAGE_KEY, value);
    } catch {
      // nicht schlimm, die Wahl gilt dann nur bis zum Neuladen
    }
    this._render();
  }

  _renderColumnsSwitch() {
    const box = this._el("div", "columns-switch");
    box.title = this._t("columns_label");
    for (const choice of COLUMN_CHOICES) {
      const btn = document.createElement("button");
      btn.textContent = choice === "auto" ? this._t("columns_auto") : choice;
      btn.title = `${this._t("columns_label")}: ${btn.textContent}`;
      if (this._getColumns() === choice) btn.className = "active";
      btn.addEventListener("click", () => this._setColumns(choice));
      box.appendChild(btn);
    }
    return box;
  }

  // `image`: URL des Posters, das vergrößert werden soll - false schließt das Overlay.
  _setPosterOverlay(image) {
    this._posterOverlay = image;
    if (image) {
      this._onKeydown = (e) => {
        if (e.key === "Escape") this._setPosterOverlay(false);
      };
      document.addEventListener("keydown", this._onKeydown);
    } else if (this._onKeydown) {
      document.removeEventListener("keydown", this._onKeydown);
      this._onKeydown = null;
    }
    this._render();
  }

  // Personen werden nur angezeigt, wenn im Options-Dialog mehr als eine gewählt ist.
  _persons() {
    const list = (this._settings && this._settings.persons) || [];
    return list.length > 1 ? list : [];
  }

  async _togglePerson(movieId, entityId) {
    const movie = this._tracked.find((m) => m.movie_id === movieId);
    const current = (movie && movie.persons) || (this._detail && this._detail.movie_id === movieId ? this._detail.persons : []) || [];
    const next = current.includes(entityId)
      ? current.filter((p) => p !== entityId)
      : [...current, entityId];
    try {
      const res = await this._hass.callWS({ type: `${DOMAIN}/set_persons`, movie_id: movieId, persons: next });
      if (movie) movie.persons = res.persons;
      if (this._detail && this._detail.movie_id === movieId) this._detail.persons = res.persons;
      this._error = null;
    } catch (err) {
      this._error = this._errText(err, "err_persons");
    }
    this._render();
  }

  _renderPersonAvatars(selected, onToggle, extraClass = "") {
    const row = this._el("div", `persons ${extraClass}`.trim());
    for (const p of this._persons()) {
      const btn = this._el("div", "person" + (selected.includes(p.entity_id) ? " on" : ""));
      btn.title = p.name;
      if (p.picture) {
        const img = document.createElement("img");
        img.src = p.picture;
        img.alt = p.name;
        btn.appendChild(img);
      } else {
        btn.textContent = (p.name || "?").trim().charAt(0).toUpperCase();
      }
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        onToggle(p.entity_id);
      });
      row.appendChild(btn);
    }
    return row;
  }

  async _doSearch(query) {
    this._searching = true;
    this._render();
    try {
      const res = await this._hass.callWS({ type: `${DOMAIN}/search`, query });
      this._searchResults = res.results || [];
      this._error = null;
    } catch (err) {
      this._error = this._errText(err, "err_search");
      this._searchResults = [];
    }
    this._searching = false;
    this._render();
  }

  // Zustand einer Listenquelle (Kino-Modus oder Streamingdienst), bei Bedarf angelegt
  _cinemaState(source) {
    if (!this._cinema[source]) {
      this._cinema[source] = { items: null, region: "", loading: false, loadedAt: 0 };
    }
    return this._cinema[source];
  }

  _cinemaKind(source) {
    return source.startsWith("provider:") ? "provider" : source;
  }

  // Aktuell im Reiter "Neu" gewählte Quelle (ein nicht mehr konfigurierter Dienst fällt aufs Kino zurück)
  _activeNewSource() {
    if (this._newSource !== "cinema") {
      const known = (this._settings.providers || []).some((p) => p.provider_id === this._newSource);
      if (known) return `provider:${this._newSource}`;
    }
    return this._cinemaMode;
  }

  async _loadCinema(source, force = false) {
    // Die Kinolisten ändern sich höchstens täglich - nicht bei jedem Wechsel
    // neu laden (das Backend cached zusätzlich).
    const state = this._cinemaState(source);
    const fresh = Date.now() - state.loadedAt < 30 * 60 * 1000;
    if (state.loading || (!force && state.items !== null && fresh)) return;
    state.loading = true;
    this._render();
    try {
      let res;
      if (source.startsWith("provider:")) {
        res = await this._hass.callWS({
          type: `${DOMAIN}/discover_streaming`,
          provider_id: Number(source.slice("provider:".length)),
        });
      } else {
        const type = source === "upcoming" ? "upcoming" : "now_playing";
        res = await this._hass.callWS({ type: `${DOMAIN}/${type}` });
      }
      state.items = res.results || [];
      state.region = res.region || "";
      state.loadedAt = Date.now();
      this._error = null;
    } catch (err) {
      this._error = this._errText(err, `err_${this._cinemaKind(source)}`);
      state.items = state.items || [];
    }
    state.loading = false;
    this._render();
  }

  async _addMovie(movieId, source = "search") {
    this._error = null;
    // Wurde aus der Vorschau hinzugefügt, geht es automatisch zurück zur Liste
    // bzw. zu den Suchergebnissen (die bleiben stehen), statt die Suche zu leeren.
    const fromPreview = !!this._preview;
    try {
      const list = source === "search" ? this._searchResults : this._cinemaState(source).items;
      const item = list ? list.find((r) => r.movie_id === movieId) : null;
      await this._hass.callWS({ type: `${DOMAIN}/add_movie`, movie_id: movieId });
      await this._loadTracked();
      this._successMessage = this._t("added_toast", {
        title: item ? item.title : this._t("movie_fallback"),
      });
      if (fromPreview) {
        this._preview = null;
        this._overviewExpanded = false;
        this._scrollOverride = this._listScroll;
      }
      this._render();
      clearTimeout(this._successTimeout);
      clearTimeout(this._successFadeTimeout);
      this._successFadeTimeout = setTimeout(() => {
        const toast = this.shadowRoot.querySelector(".toast");
        if (toast) toast.classList.add("toast-hide");
      }, 700);
      this._successTimeout = setTimeout(() => {
        this._successMessage = null;
        // Die Suche bleibt stehen, damit mehrere Treffer nacheinander
        // hinzugefügt werden können (#6).
        this._render();
      }, 1000);
    } catch (err) {
      this._error = this._errText(err, "err_add");
      this._render();
    }
  }

  // Entfernen verlangt eine Bestätigung, damit ein versehentlicher Klick
  // nicht sofort den Eintrag löscht.
  _askRemove(movieId, title) {
    this._confirmRemove = { movieId, title };
    this._onConfirmKeydown = (e) => {
      if (e.key === "Escape") this._cancelRemove();
    };
    document.addEventListener("keydown", this._onConfirmKeydown);
    this._render();
  }

  _cancelRemove() {
    this._confirmRemove = null;
    this._overviewExpanded = false;
    if (this._onConfirmKeydown) {
      document.removeEventListener("keydown", this._onConfirmKeydown);
      this._onConfirmKeydown = null;
    }
    this._render();
  }

  async _removeMovie(movieId) {
    try {
      await this._hass.callWS({ type: `${DOMAIN}/remove_movie`, movie_id: movieId });
    } catch (err) {
      this._error = this._errText(err, "err_remove");
    }
    if (this._selectedMovieId === movieId) {
      this._selectedMovieId = null;
      this._detail = null;
    }
    await this._loadTracked();
  }

  async _openMovie(movieId) {
    this._overviewExpanded = false;
    this._selectedMovieId = movieId;
    this._detail = null;
    this._render();
    try {
      this._detail = await this._hass.callWS({ type: `${DOMAIN}/get_movie`, movie_id: movieId });
      this._error = null;
    } catch (err) {
      this._error = this._errText(err, "err_load_movie");
      this._render();
      return;
    }
    this._render();
    // Verfügbarkeit gezielt auffrischen statt bis zu 12h alte Daten aus dem
    // Cache anzuzeigen, und die Einstellungen erneut laden, falls sich Region
    // oder eigene Anbieter seit dem letzten Öffnen der Karte geändert haben.
    this._loadSettings();
    try {
      const providers = await this._hass.callWS({
        type: `${DOMAIN}/get_watch_providers`,
        movie_id: movieId,
      });
      if (this._selectedMovieId === movieId && this._detail) {
        this._detail.watch_providers = providers;
        this._render();
      }
    } catch (err) {
      // Watch-Provider-Refresh ist optional - der zuvor gecachte Stand aus
      // get_movie() bleibt sichtbar, falls er vorhanden ist.
    }
  }

  async _setWatched(movieId, watched) {
    this._error = null;
    if (this._detail && this._detail.movie_id === movieId) {
      this._detail.watched_at = watched ? new Date().toISOString() : null;
    }
    this._render();
    try {
      await this._hass.callWS({ type: `${DOMAIN}/set_watched`, movie_id: movieId, watched });
      if (watched) {
        // "Als gesehen markieren" verschiebt den Film per Definition auch
        // gleich ins Archiv (siehe README) - zwei bewusst getrennte
        // Backend-Aufrufe statt eines Kombi-Befehls, siehe Architekturplan.
        await this._setArchived(movieId, true, /* skipRender */ true);
      }
    } catch (err) {
      this._error = this._errText(err, "err_watched");
    }
    await this._loadTracked();
    this._render();
  }

  async _setArchived(movieId, archived, skipRender) {
    this._error = null;
    try {
      await this._hass.callWS({ type: `${DOMAIN}/set_archived`, movie_id: movieId, archived });
      if (this._detail && this._detail.movie_id === movieId) {
        this._detail.archived = archived;
      }
    } catch (err) {
      this._error = this._errText(err, "err_archived");
    }
    if (skipRender) return;
    await this._loadTracked();
    this._render();
  }

  _t(key, vars) {
    return translate(detectLang(this._hass), key, vars);
  }

  _errText(err, fallbackKey) {
    const code = err && err.code;
    if (code === "not_configured") return this._t("err_not_configured");
    if (code === "not_found") return this._t("err_not_found");
    if (code === "tmdb_error") return this._t("err_tmdb");
    return this._t(fallbackKey);
  }

  _fmtRuntime(minutes) {
    if (!minutes) return "";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h && m) return `${h}h ${m}min`;
    if (h) return `${h}h`;
    return `${m}min`;
  }

  _myProviderIds() {
    return new Set((this._settings.providers || []).map((p) => p.provider_id));
  }

  _render() {
    const root = this.shadowRoot;

    // Fokus + Cursorposition merken, damit ein Re-Render (z.B. während der
    // Live-Suche) nicht aus dem Eingabefeld herausspringt.
    const active = root.activeElement;
    let focusInfo = null;
    if (active && active.dataset && active.dataset.focusId) {
      focusInfo = {
        id: active.dataset.focusId,
        selectionStart: active.selectionStart,
        selectionEnd: active.selectionEnd,
      };
    }

    // Scroll-Position merken: .body wird unten komplett neu aufgebaut, ein
    // frisches Element startet sonst immer bei scrollTop 0.
    const oldBody = root.querySelector(".body");
    const savedScrollTop =
      this._scrollOverride !== null ? this._scrollOverride : oldBody ? oldBody.scrollTop : 0;
    this._scrollOverride = null;

    // Den neuen Kartenzustand komplett losgelöst vom Dokument aufbauen (kein
    // einziges Element hängt währenddessen im Shadow-DOM), damit am Ende nur
    // ein einziger, atomarer Austausch passiert (robuster gegenüber
    // Browser-Erweiterungen mit eigenem MutationObserver).
    const card = this._el("div", "card");
    card.appendChild(this._renderHeader());

    const body = this._el("div", "body");
    if (this._error) {
      const err = this._el("div", "error");
      err.textContent = this._error;
      body.appendChild(err);
    }

    if (this._selectedMovieId) {
      body.appendChild(this._renderDetail());
    } else if (this._preview) {
      body.appendChild(this._renderPreview());
    } else if (this._activeTab === "watchlist") {
      body.appendChild(this._renderWatchlist());
    } else if (this._activeTab === "archive") {
      body.appendChild(this._renderArchive());
    } else if (this._activeTab === "nowplaying") {
      body.appendChild(this._renderCinema());
    } else {
      body.appendChild(this._renderSearch());
    }
    card.appendChild(body);
    card.appendChild(this._renderTmdbAttribution());
    if (this._posterOverlay) {
      const overlay = this._el("div", "poster-overlay");
      const big = document.createElement("img");
      // TMDB liefert das Bild auch in höherer Auflösung
      big.src = this._posterOverlay.replace("/w342/", "/w780/");
      overlay.appendChild(big);
      overlay.addEventListener("click", () => this._setPosterOverlay(false));
      card.appendChild(overlay);
    }

    if (this._confirmRemove) {
      const overlay = this._el("div", "confirm-overlay");
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) this._cancelRemove();
      });
      const dialog = this._el("div", "confirm-dialog");
      const text = this._el("div", "confirm-text");
      text.textContent = this._t("confirm_remove", { title: this._confirmRemove.title || "" });
      dialog.appendChild(text);
      const buttons = this._el("div", "confirm-buttons");
      const cancel = document.createElement("button");
      cancel.className = "pill neutral";
      cancel.textContent = this._t("cancel");
      cancel.addEventListener("click", () => this._cancelRemove());
      const yes = document.createElement("button");
      yes.className = "pill danger-solid";
      yes.textContent = this._t("confirm_remove_yes");
      yes.addEventListener("click", () => {
        const id = this._confirmRemove.movieId;
        this._cancelRemove();
        this._removeMovie(id);
      });
      buttons.appendChild(cancel);
      buttons.appendChild(yes);
      dialog.appendChild(buttons);
      overlay.appendChild(dialog);
      card.appendChild(overlay);
    }

    if (this._successMessage) {
      const toast = this._el("div", "toast");
      toast.textContent = this._successMessage;
      body.appendChild(toast);
    }

    if (!this._styleEl) {
      this._styleEl = document.createElement("style");
      this._styleEl.textContent = STYLES;
      root.appendChild(this._styleEl);
    }
    const oldCard = root.querySelector(".card");
    if (oldCard) {
      oldCard.replaceWith(card);
    } else {
      root.appendChild(card);
    }

    this._scheduleFitHeight();

    body.scrollTop = savedScrollTop;

    if (focusInfo) {
      const toFocus = root.querySelector(`[data-focus-id="${focusInfo.id}"]`);
      if (toFocus) {
        toFocus.focus();
        try {
          toFocus.setSelectionRange(focusInfo.selectionStart, focusInfo.selectionEnd);
        } catch {
          // manche Input-Typen unterstützen setSelectionRange nicht - egal
        }
      }
    }
  }

  _renderHeader() {
    const wrap = this._el("div");
    const header = this._el("div", "header");
    const showHeader = this._config.show_header !== false;
    const titleRow = this._el("div", "header-title");
    const icon = document.createElement("img");
    icon.src = `/${DOMAIN}/ha-moviesdb-icon.png`;
    icon.alt = "";
    titleRow.appendChild(icon);
    const h1 = this._el("h1");
    h1.textContent = "HA MoviesDB";
    titleRow.appendChild(h1);
    header.appendChild(titleRow);
    if (showHeader) wrap.appendChild(header);

    if (!this._selectedMovieId && !this._preview) {
      const activeCount = this._tracked.filter((m) => !m.archived).length;
      const archivedCount = this._tracked.filter((m) => m.archived).length;

      const tabs = this._el("div", "tabs");
      const tabWatchlist = this._el(
        "div",
        "tab" + (this._activeTab === "watchlist" ? " active" : "")
      );
      tabWatchlist.textContent = `${this._t("tab_watchlist")}${activeCount ? " (" + activeCount + ")" : ""}`;
      tabWatchlist.addEventListener("click", () => {
        this._activeTab = "watchlist";
        this._render();
      });
      const tabArchive = this._el("div", "tab" + (this._activeTab === "archive" ? " active" : ""));
      tabArchive.textContent = `${this._t("tab_archive")}${archivedCount ? " (" + archivedCount + ")" : ""}`;
      tabArchive.addEventListener("click", () => {
        this._activeTab = "archive";
        this._render();
      });
      const tabNowPlaying = this._el(
        "div",
        "tab" + (this._activeTab === "nowplaying" ? " active" : "")
      );
      tabNowPlaying.textContent = this._t("tab_nowplaying");
      tabNowPlaying.addEventListener("click", () => {
        this._activeTab = "nowplaying";
        this._render();
        this._loadCinema(this._activeNewSource());
      });
      const tabSearch = this._el("div", "tab" + (this._activeTab === "search" ? " active" : ""));
      tabSearch.textContent = this._t("tab_search");
      tabSearch.addEventListener("click", () => {
        this._activeTab = "search";
        this._render();
      });
      tabs.appendChild(tabWatchlist);
      tabs.appendChild(tabArchive);
      tabs.appendChild(tabNowPlaying);
      tabs.appendChild(tabSearch);
      wrap.appendChild(tabs);
    }
    return wrap;
  }

  _renderWatchlist() {
    return this._renderMovieGrid(
      this._tracked.filter((m) => !m.archived),
      this._t("empty_watchlist")
    );
  }

  _renderArchive() {
    return this._renderMovieGrid(
      this._tracked.filter((m) => m.archived),
      this._t("empty_archive")
    );
  }

  _renderMovieGrid(list, emptyText) {
    const wrap = this._el("div");
    if (!list.length) {
      const empty = this._el("div", "empty");
      empty.textContent = emptyText;
      wrap.appendChild(empty);
      return wrap;
    }

    // Vorschau im Dialog "Karte hinzufügen": genau ein Eintrag (am liebsten mit
    // Poster und Personen), ohne Filter und Spaltenwahl.
    const inPicker = inCardPicker(this);
    if (inPicker) {
      const withPersons = list.find((x) => x.image && (x.persons || []).length);
      list = [withPersons || list.find((x) => x.image) || list[0]];
    }

    // Filter über Watchlist und Archiv hinweg geteilt (Titel, ohne Groß-/Kleinschreibung)
    // Nur bei langen Listen (oder aktivem Filter, damit er sichtbar bleibt)
    if (!inPicker && (list.length > LIST_FILTER_MIN_ITEMS || this._listFilter)) {
      const row = this._el("div", "search-row");
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = this._t("filter_placeholder");
      input.value = this._listFilter;
      input.dataset.focusId = "list-filter";
      input.addEventListener("input", (e) => {
        this._listFilter = e.target.value;
        this._render();
      });
      row.appendChild(
        this._clearableInput(input, () => {
          this._listFilter = "";
          this._render();
        })
      );
      wrap.appendChild(row);
    }

    const toolbar = this._el("div", "list-toolbar");
    if (this._persons().length) {
      toolbar.appendChild(
        this._renderPersonAvatars(
          this._personFilter,
          (id) => {
            this._personFilter = this._personFilter.includes(id)
              ? this._personFilter.filter((x) => x !== id)
              : [...this._personFilter, id];
            this._render();
          },
          "persons-filter"
        )
      );
    }
    toolbar.appendChild(this._renderColumnsSwitch());
    if (!inPicker) wrap.appendChild(toolbar);

    const needle = this._listFilter.trim().toLowerCase();
    if (needle) {
      list = list.filter((m) => (m.title || "").toLowerCase().includes(needle));
    }
    if (this._personFilter.length) {
      list = list.filter((m) =>
        this._personFilter.every((p) => (m.persons || []).includes(p))
      );
    }
    if (!list.length) {
      const empty = this._el("div", "empty");
      empty.textContent = this._t("no_filter_results");
      wrap.appendChild(empty);
      return wrap;
    }
    const grid = this._el("div", "grid");
    const columns = this._getColumns();
    if (columns === "auto") {
      const size = POSTER_SIZES[this._config.poster_size] || POSTER_SIZES.small;
      grid.style.setProperty("--poster-min", `${size.min}px`);
      grid.style.setProperty("--poster-height", `${size.height}px`);
    } else {
      grid.classList.add("fixed");
      if (columns === "1") grid.classList.add("single");
      grid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
    }
    for (const m of list) {
      const cardEl = this._el("div", "movie-card");
      cardEl.addEventListener("click", () => this._openMovie(m.movie_id));

      const posterWrap = this._el("div", "poster-wrap");
      const img = this._posterEl(m.image);
      posterWrap.appendChild(img);
      if (columns === "1" && m.image) {
        // Listenansicht: Klick auf das Poster vergrößert es, der Rest der Kachel öffnet die Details
        img.title = this._t("poster_enlarge");
        img.addEventListener("click", (e) => {
          e.stopPropagation();
          this._setPosterOverlay(m.image);
        });
      }
      if (this._persons().length) {
        posterWrap.appendChild(
          this._renderPersonAvatars(m.persons || [], (id) => this._togglePerson(m.movie_id, id))
        );
      }
      cardEl.appendChild(posterWrap);

      const info = this._el("div", "movie-info");
      const title = this._el("div", "title");
      title.textContent = m.title || m.movie_id;
      info.appendChild(title);

      const tileRating = this._ratingText(m.rating, m.votes);
      // Jahr/Bewertung und der Gesehen-Haken stehen in einer Zeile (#7).
      const badges = this._el("div", "badge-row");
      if (m.release_year || tileRating) {
        const badge = this._el("div", "status-badge");
        badge.textContent = [m.release_year, tileRating].filter(Boolean).join(" · ");
        if (tileRating) badge.title = this._t("rating_tooltip", { votes: m.votes });
        badges.appendChild(badge);
      }

      // Gesehen und archiviert sind getrennte Zustände: nur ein Haken,
      // damit er auch in schmalen Kacheln in die Zeile passt.
      if (m.watched_at) {
        const seen = this._el("div", "watched-badge");
        seen.textContent = "✓";
        seen.title = this._t("watched_badge");
        seen.setAttribute("role", "img");
        seen.setAttribute("aria-label", this._t("watched_badge"));
        badges.appendChild(seen);
      }
      if (badges.childElementCount) info.appendChild(badges);

      if (m.available_on && m.available_on.length) {
        const avail = this._el("div", "available-badge");
        avail.textContent = this._t("available", { list: m.available_on.join(", ") });
        info.appendChild(avail);
      }

      if (columns === "1" && m.overview) {
        const overview = this._el("div", "movie-overview");
        overview.textContent = m.overview;
        info.appendChild(overview);
      }
      cardEl.appendChild(info);

      grid.appendChild(cardEl);
    }
    wrap.appendChild(grid);
    return wrap;
  }

  _renderSearch() {
    const wrap = this._el("div");
    const row = this._el("div", "search-row");
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = this._t("search_placeholder");
    input.value = this._searchQuery;
    input.dataset.focusId = "search-input";
    input.addEventListener("input", (e) => {
      this._searchQuery = e.target.value;
      clearTimeout(this._searchDebounce);
      const q = this._searchQuery.trim();
      this._searchDebounce = setTimeout(() => {
        if (q.length < 2) {
          this._searchResults = null;
          this._render();
        } else {
          this._doSearch(q);
        }
      }, 500);
    });
    row.appendChild(
      this._clearableInput(input, () => {
        clearTimeout(this._searchDebounce);
        this._searchQuery = "";
        this._searchResults = null;
        this._render();
      })
    );
    wrap.appendChild(row);

    const hint = this._el("div", "hint");
    hint.textContent = this._t("data_source");
    wrap.appendChild(hint);

    if (this._searching) {
      const loading = this._el("div", "loading");
      loading.textContent = this._t("searching");
      wrap.appendChild(loading);
      return wrap;
    }

    if (this._searchResults === null) {
      return wrap;
    }

    if (!this._searchResults.length) {
      const empty = this._el("div", "empty");
      empty.textContent = this._t("no_results");
      wrap.appendChild(empty);
      return wrap;
    }

    wrap.appendChild(this._renderResultList(this._searchResults, "search"));
    return wrap;
  }

  _renderCinema() {
    const wrap = this._el("div");
    const source = this._activeNewSource();
    const state = this._cinemaState(source);
    const kind = this._cinemaKind(source);
    const providers = this._settings.providers || [];

    // Quellen-Filter: "Kino" plus die eigenen Streamingdienste
    if (providers.length) {
      const sources = this._el("div", "mode-switch");
      const entries = [["cinema", this._t("source_cinema")]].concat(
        providers.map((p) => [p.provider_id, p.provider_name])
      );
      for (const [id, label] of entries) {
        const btn = document.createElement("button");
        btn.className = "pill" + (this._newSource === id || (kind !== "provider" && id === "cinema") ? " active" : "");
        btn.textContent = label;
        btn.addEventListener("click", () => {
          if (this._newSource === id) return;
          this._newSource = id;
          this._render();
          this._loadCinema(this._activeNewSource());
        });
        sources.appendChild(btn);
      }
      wrap.appendChild(sources);
    }

    // Im Kino: Umschalter "Derzeit" / "Demnächst" (Standard: Derzeit)
    if (kind !== "provider") {
      const modes = this._el("div", "mode-switch");
      for (const mode of ["nowplaying", "upcoming"]) {
        const btn = document.createElement("button");
        btn.className = "pill" + (mode === source ? " active" : "");
        btn.textContent = this._t(`mode_${mode}`);
        btn.addEventListener("click", () => {
          if (this._cinemaMode === mode) return;
          this._cinemaMode = mode;
          this._render();
          this._loadCinema(mode);
        });
        modes.appendChild(btn);
      }
      wrap.appendChild(modes);
    }

    const hint = this._el("div", "hint");
    const region = state.region || this._settings.region;
    if (kind === "provider") {
      const provider = providers.find((p) => `provider:${p.provider_id}` === source);
      const name = provider ? provider.provider_name : "";
      hint.textContent = region
        ? this._t("provider_hint", { provider: name, region })
        : this._t("provider_hint_generic", { provider: name });
    } else {
      hint.textContent = region
        ? this._t(`${source === "upcoming" ? "upcoming" : "nowplaying"}_hint`, { region })
        : this._t(`${source === "upcoming" ? "upcoming" : "nowplaying"}_hint_generic`);
    }
    wrap.appendChild(hint);

    if (state.loading && !(state.items && state.items.length)) {
      const loading = this._el("div", "loading");
      loading.textContent = this._t(`loading_${kind}`);
      wrap.appendChild(loading);
      return wrap;
    }

    if (state.items === null) {
      return wrap;
    }

    if (!state.items.length) {
      const empty = this._el("div", "empty");
      empty.textContent = this._t(`empty_${kind}`);
      wrap.appendChild(empty);
      return wrap;
    }

    wrap.appendChild(this._renderResultList(state.items, source));
    return wrap;
  }

  _fmtDate(iso) {
    if (!iso) return "";
    const date = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString(detectLang(this._hass), {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  _renderResultList(items, source) {
    // "Hinzugefügt" folgt immer dem aktuellen Stand der Watchlist, nicht dem
    // Zeitpunkt, an dem die (ggf. zwischengespeicherte) Liste geladen wurde.
    const trackedIds = new Set(this._tracked.map((m) => m.movie_id));
    const list = this._el("div", "result-list");
    for (const r of items) {
      const row2 = this._el("div", "result-row");
      row2.addEventListener("click", () => this._openPreview(r, source));
      const img = this._posterEl(r.image);
      row2.appendChild(img);

      const info = this._el("div", "result-info");
      const t = this._el("div", "result-title");
      t.textContent = r.title;
      const m = this._el("div", "result-meta");
      m.textContent = this._resultMeta(r, source);
      if (this._ratingText(r.rating, r.votes)) m.title = this._t("rating_tooltip", { votes: r.votes });
      info.appendChild(t);
      info.appendChild(m);
      row2.appendChild(info);

      row2.appendChild(this._renderAddButton(r, source, trackedIds.has(r.movie_id)));

      list.appendChild(row2);
    }
    return list;
  }

  _resultMeta(r, source, withRating = true) {
    const base =
      (source === "nowplaying" || source === "upcoming" || source.startsWith("provider:")) && r.release_date
        ? this._fmtDate(r.release_date)
        : [r.release_year].filter(Boolean).join(" · ");
    const rating = withRating ? this._ratingText(r.rating, r.votes) : "";
    return [base, rating].filter(Boolean).join(" · ");
  }

  _renderAddButton(r, source, isTracked) {
    const btn = document.createElement("button");
    btn.className = "pill";
    if (isTracked) {
      btn.textContent = this._t("added");
      btn.disabled = true;
    } else {
      btn.textContent = this._t("add");
      btn.addEventListener("click", (e) => {
        // Der Klick gehört dem Button, nicht der Zeile (sonst öffnet sich die Vorschau).
        e.stopPropagation();
        this._addMovie(r.movie_id, source);
      });
    }
    return btn;
  }

  _openPreview(item, source) {
    const body = this.shadowRoot.querySelector(".body");
    this._listScroll = body ? body.scrollTop : 0;
    this._scrollOverride = 0;
    this._overviewExpanded = false;
    this._preview = { item, source, info: null };
    this._render();
    this._loadTrailer(item.movie_id);
    this._loadPreviewDetails(item.movie_id);
  }

  // Zusatzinfos zur Vorschau (Laufzeit, Bewertung, Genres, Streaming): kommen
  // direkt von TMDB, bei einem Fehler bleibt die Vorschau bei den Suchdaten.
  async _loadPreviewDetails(movieId) {
    try {
      const info = await this._hass.callWS({ type: `${DOMAIN}/preview_movie`, movie_id: movieId });
      if (this._preview && this._preview.item.movie_id === movieId) this._preview.info = info;
    } catch (err) {
      // ignorieren
    }
    this._render();
  }

  _closePreview() {
    this._preview = null;
    this._scrollOverride = this._listScroll;
    this._render();
  }

  async _loadTrailer(movieId) {
    if (movieId in this._trailers || this._trailerLoading.has(movieId)) return;
    this._trailerLoading.add(movieId);
    this._render();
    try {
      const res = await this._hass.callWS({ type: `${DOMAIN}/get_trailer`, movie_id: movieId });
      this._trailers[movieId] = res.trailer || null;
    } catch (err) {
      // Der Trailer ist eine Zusatzinfo: bei einem Fehler wird einfach kein
      // Link gezeigt (und beim nächsten Öffnen erneut versucht).
    }
    this._trailerLoading.delete(movieId);
    this._render();
  }

  _renderPreview() {
    const { item, source, info } = this._preview;
    const wrap = this._el("div");
    wrap.appendChild(this._backButton(() => this._closePreview()));

    const header = this._el("div", "detail-header");
    const img = this._posterEl(item.image);
    if (item.image) {
      img.title = this._t("poster_enlarge");
      img.addEventListener("click", () => this._setPosterOverlay(item.image));
    }
    header.appendChild(img);

    const meta = this._el("div", "meta");
    const h2 = this._el("h2");
    h2.textContent = item.title;
    meta.appendChild(h2);
    const metaLine = this._el("div", "result-meta");
    metaLine.textContent = [this._resultMeta(item, source, false), info ? this._fmtRuntime(info.runtime) : ""]
      .filter(Boolean)
      .join(" · ");
    meta.appendChild(metaLine);

    const ratingText = info ? this._ratingText(info.rating, info.votes) : "";
    if (ratingText) {
      const facts = this._el("div", "facts");
      const r = this._el("span", "rating");
      r.textContent = ratingText;
      r.title = this._t("rating_tooltip", { votes: info.votes });
      facts.appendChild(r);
      meta.appendChild(facts);
    }
    if (info && (info.genres || []).length) {
      const genres = this._el("div", "genres");
      for (const g of info.genres) {
        const chip = this._el("span", "genre-chip");
        chip.textContent = g;
        genres.appendChild(chip);
      }
      meta.appendChild(genres);
    }

    const btnRow = this._el("div", "button-row");
    const isTracked = this._tracked.some((m) => m.movie_id === item.movie_id);
    btnRow.appendChild(this._renderAddButton(item, source, isTracked));

    const trailer = this._trailers[item.movie_id];
    if (trailer) {
      const link = document.createElement("a");
      link.className = "pill";
      link.href = trailer.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = this._t("trailer_link");
      btnRow.appendChild(link);
    }
    meta.appendChild(btnRow);

    if (this._trailerLoading.has(item.movie_id)) {
      const loading = this._el("div", "result-meta");
      loading.textContent = this._t("loading_trailer");
      meta.appendChild(loading);
    }

    header.appendChild(meta);
    wrap.appendChild(header);

    const overviewText = (info && info.overview) || item.overview || this._t("no_overview");
    const long = overviewText.length > 240;
    const clamped = long && !this._overviewExpanded;
    const ov = this._el("p", "detail-overview" + (clamped ? " clamped" : ""));
    ov.textContent = overviewText;
    wrap.appendChild(ov);
    if (long) {
      const toggle = document.createElement("button");
      toggle.className = "overview-toggle";
      toggle.textContent = this._t(this._overviewExpanded ? "overview_less" : "overview_more");
      toggle.addEventListener("click", () => {
        this._overviewExpanded = !this._overviewExpanded;
        this._render();
      });
      wrap.appendChild(toggle);
    }

    // Streaming nur zeigen, wenn es etwas gibt: Filme im Kino oder noch nicht
    // erschienene Filme haben meist keins, ein leerer Block wäre nur verwirrend.
    const providers = info && info.watch_providers;
    if (providers && PROVIDER_CATEGORY_ORDER.some((c) => (providers[c] || []).length)) {
      wrap.appendChild(this._renderWatchProviders(providers));
    }
    return wrap;
  }

  _backToList() {
    this._selectedMovieId = null;
    this._detail = null;
    this._render();
  }

  // "Zurück"-Schaltfläche (als Button statt Textlink, damit sie auch auf dem
  // Handy gut zu treffen ist)
  _backButton(onClick) {
    const row = this._el("div", "back-link");
    const btn = document.createElement("button");
    btn.className = "pill neutral";
    btn.textContent = this._t("back");
    btn.addEventListener("click", onClick);
    row.appendChild(btn);
    return row;
  }

  // TMDB-Nutzerbewertung als Prozentwert ("★ 78 %"), leer ohne Stimmen
  _ratingText(rating, votes) {
    return rating > 0 && votes > 0 ? `★ ${Math.round(rating * 10)} %` : "";
  }

  _renderDetail() {
    const wrap = this._el("div");
    wrap.appendChild(this._backButton(() => this._backToList()));

    if (!this._detail) {
      const loading = this._el("div", "loading");
      loading.textContent = this._t("loading_movie");
      wrap.appendChild(loading);
      return wrap;
    }

    const d = this._detail;
    const header = this._el("div", "detail-header");
    const img = this._posterEl(d.image);
    if (d.image) {
      img.title = this._t("poster_enlarge");
      img.addEventListener("click", () => this._setPosterOverlay(d.image));
    }
    header.appendChild(img);

    const meta = this._el("div", "meta");
    const h2 = this._el("h2");
    h2.textContent = d.title;
    meta.appendChild(h2);
    const metaLine = this._el("div", "result-meta");
    metaLine.textContent = [d.release_year, this._fmtRuntime(d.runtime)]
      .filter(Boolean)
      .join(" · ");
    meta.appendChild(metaLine);

    const ratingText = this._ratingText(d.rating, d.votes);
    if (ratingText) {
      const facts = this._el("div", "facts");
      const r = this._el("span", "rating");
      r.textContent = ratingText;
      r.title = this._t("rating_tooltip", { votes: d.votes });
      facts.appendChild(r);
      meta.appendChild(facts);
    }
    if ((d.genres || []).length) {
      const genres = this._el("div", "genres");
      for (const g of d.genres) {
        const chip = this._el("span", "genre-chip");
        chip.textContent = g;
        genres.appendChild(chip);
      }
      meta.appendChild(genres);
    }

    const btnRow = this._el("div");
    btnRow.style.display = "flex";
    btnRow.style.flexWrap = "wrap";
    btnRow.style.gap = "8px";
    btnRow.style.marginTop = "8px";

    const watchedBtn = document.createElement("button");
    watchedBtn.className = "pill";
    watchedBtn.textContent = d.watched_at ? this._t("mark_unwatched") : this._t("mark_watched");
    watchedBtn.addEventListener("click", () => this._setWatched(d.movie_id, !d.watched_at));
    btnRow.appendChild(watchedBtn);

    const archiveBtn = document.createElement("button");
    archiveBtn.className = "pill";
    archiveBtn.textContent = d.archived ? this._t("unarchive") : this._t("archive");
    archiveBtn.addEventListener("click", () => this._setArchived(d.movie_id, !d.archived));
    btnRow.appendChild(archiveBtn);

    const removeBtn = document.createElement("button");
    removeBtn.className = "pill danger";
    removeBtn.textContent = this._t("remove");
    removeBtn.addEventListener("click", () => this._askRemove(d.movie_id, d.title));
    btnRow.appendChild(removeBtn);

    meta.appendChild(btnRow);

    if (this._persons().length) {
      const personsRow = this._el("div", "persons detail-persons");
      const label = this._el("span", "persons-label");
      label.textContent = this._t("persons_for");
      personsRow.appendChild(label);
      personsRow.appendChild(
        this._renderPersonAvatars(d.persons || [], (id) => this._togglePerson(d.movie_id, id))
      );
      meta.appendChild(personsRow);
    }

    header.appendChild(meta);
    wrap.appendChild(header);

    if (d.overview) {
      const long = d.overview.length > 240;
      const clamped = long && !this._overviewExpanded;
      const ov = this._el("p", "detail-overview" + (clamped ? " clamped" : ""));
      ov.textContent = d.overview;
      wrap.appendChild(ov);
      if (long) {
        const toggle = document.createElement("button");
        toggle.className = "overview-toggle";
        toggle.textContent = this._t(this._overviewExpanded ? "overview_less" : "overview_more");
        toggle.addEventListener("click", () => {
          this._overviewExpanded = !this._overviewExpanded;
          this._render();
        });
        wrap.appendChild(toggle);
      }
    }

    wrap.appendChild(this._renderWatchProviders(d.watch_providers));

    const backBottom = this._backButton(() => this._backToList());
    backBottom.style.marginTop = "16px";
    backBottom.style.marginBottom = "0";
    wrap.appendChild(backBottom);

    return wrap;
  }

  _renderWatchProviders(providers) {
    const wrap = this._el("div");
    const title = this._el("div", "section-title");
    title.textContent = this._t("available_on_title");
    wrap.appendChild(title);

    if (!providers) {
      const loading = this._el("div", "loading");
      loading.textContent = this._t("loading_availability");
      wrap.appendChild(loading);
      return wrap;
    }

    const myIds = this._myProviderIds();
    let hasAny = false;
    for (const category of PROVIDER_CATEGORY_ORDER) {
      const list = providers[category] || [];
      if (!list.length) continue;
      hasAny = true;

      const group = this._el("div", "provider-group");
      const label = this._el("div", "label");
      label.textContent = this._t("cat_" + category);
      group.appendChild(label);

      const row = this._el("div", "provider-row");
      for (const p of list) {
        const logo = document.createElement("img");
        logo.className = "provider-logo" + (myIds.has(p.provider_id) ? " mine" : "");
        logo.title = p.provider_name;
        logo.alt = p.provider_name;
        if (p.logo_path) logo.src = p.logo_path;
        row.appendChild(logo);
      }
      group.appendChild(row);
      wrap.appendChild(group);
    }

    if (!hasAny) {
      const empty = this._el("div", "empty");
      empty.textContent = this._settings.region
        ? this._t("no_availability_region", { region: this._settings.region })
        : this._t("no_availability");
      wrap.appendChild(empty);
    }

    if (myIds.size === 0) {
      const hint = this._el("div", "hint");
      hint.textContent = this._t("hint_providers");
      wrap.appendChild(hint);
    }

    // Pflicht-Attribution laut TMDB Watch-Provider-API-Nutzungsbedingungen
    // (https://developer.themoviedb.org/docs/watch-providers-attribution-requirement):
    // Die Verfügbarkeitsdaten stammen von JustWatch und werden über TMDB
    // durchgereicht - Wortlaut vor Release gegen die aktuellen Bedingungen
    // prüfen (siehe README, analog zum allgemeinen TMDB-Hinweis unten).
    const attribution = this._el("div", "provider-attribution");
    if (providers.link) {
      const link = document.createElement("a");
      link.href = providers.link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = this._t("all_options_link");
      attribution.appendChild(link);
      attribution.append(this._t("attribution_suffix"));
    } else {
      attribution.textContent = this._t("attribution_only");
    }
    wrap.appendChild(attribution);

    return wrap;
  }

  _renderTmdbAttribution() {
    // Pflichthinweis laut TMDB API-Nutzungsbedingungen
    // (https://www.themoviedb.org/api-terms-of-use): Text + Logo, weniger
    // prominent als das eigene App-Logo im Header.
    const wrap = this._el("div", "tmdb-attribution");
    const logo = document.createElement("img");
    // /local/ = <config>/www/ liegt außerhalb von custom_components und
    // übersteht HACS-Updates; der alte Ablageort bleibt als Fallback.
    const sources = [
      `/local/${DOMAIN}/tmdb-logo.svg`,
      `/local/${DOMAIN}/tmdb-logo.png`,
      `/${DOMAIN}/tmdb-logo.svg`,
    ];
    let sourceIndex = 0;
    logo.alt = "TMDB";
    logo.addEventListener("error", () => {
      sourceIndex += 1;
      if (sourceIndex < sources.length) {
        logo.src = sources[sourceIndex];
      } else {
        logo.style.display = "none";
      }
    });
    logo.src = sources[0];
    wrap.appendChild(logo);

    const text = document.createElement("span");
    const link = document.createElement("a");
    link.href = "https://www.themoviedb.org/";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "TMDB";
    text.append(
      "This product uses the TMDB API but is not endorsed or certified by ",
      link,
      "."
    );
    wrap.appendChild(text);
    return wrap;
  }

  // Platzhalter, wenn TMDB kein Poster liefert (sonst bliebe ein leeres Feld)
  _posterEl(image) {
    if (image) {
      const img = document.createElement("img");
      img.className = "poster";
      img.loading = "lazy";
      img.src = image;
      return img;
    }
    const ph = this._el("div", "poster poster-missing");
    ph.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5M16 4v5"/>' +
      '<path d="m10 13 4 2.5-4 2.5z"/></svg>';
    return ph;
  }

  // Eingabefeld mit "x"-Button zum Leeren (nur sichtbar, wenn Text drin steht)
  _clearableInput(input, onClear) {
    const wrap = this._el("div", "input-wrap");
    wrap.appendChild(input);
    const btn = this._el("button", "input-clear");
    btn.type = "button";
    btn.textContent = "×";
    btn.title = this._t("clear_input");
    btn.setAttribute("aria-label", this._t("clear_input"));
    // Fokus im Eingabefeld behalten (Re-Render stellt ihn wieder her)
    btn.addEventListener("mousedown", (e) => e.preventDefault());
    btn.addEventListener("click", onClear);
    btn.hidden = !input.value;
    input.addEventListener("input", () => {
      btn.hidden = !input.value;
    });
    wrap.appendChild(btn);
    return wrap;
  }

  _el(tag, className) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    return e;
  }
}

// Minimaler Konfigurations-Editor: Optionen sind `columns` und `poster_size`. Wichtig
// ist vor allem, DASS die Klasse existiert - siehe Kommentar bei
// getConfigElement() oben.
class HaMoviesDbCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config || {};
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    loadExtraTable(detectLang(hass), () => this._updateText());
    this._updateText();
  }

  _updateText() {
    const root = this.shadowRoot;
    if (!root) return;
    const lang = detectLang(this._hass);
    root.querySelector("p").textContent = translate(lang, "editor_text");
    for (const label of root.querySelectorAll("label")) {
      const key = label.dataset.key;
      if (key === "show_header") {
        label.querySelector("span").textContent = translate(lang, "show_header_label");
        label.querySelector("input").checked = this._config.show_header !== false;
        continue;
      }
      label.firstChild.textContent = translate(lang, `${key}_label`) + " ";
      const select = label.querySelector("select");
      for (const option of select.options) {
        option.textContent =
          key === "columns" && option.value !== "auto"
            ? option.value
            : translate(lang, `${key}_${option.value}`);
      }
      const choices = key === "columns" ? COLUMN_CHOICES : Object.keys(POSTER_SIZES);
      const current = this._config[key] === undefined ? "" : String(this._config[key]);
      select.value = choices.includes(current) ? current : choices[0];
    }
  }

  _render() {
    if (this.shadowRoot) {
      this._updateText();
      return;
    }
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        p, label {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
          font-size: 14px;
          color: var(--secondary-text-color, #6b7280);
          padding: 8px 4px;
          margin: 0;
          display: block;
        }
        select { font-size: 14px; margin-left: 6px; }
      </style>
      <p></p>
      <label data-key="columns">x <select>
        ${COLUMN_CHOICES.map((c) => `<option value="${c}"></option>`).join("")}
      </select></label>
      <label data-key="show_header" class="check"><input type="checkbox"> <span></span></label>
      <label data-key="poster_size">x <select>
        ${Object.keys(POSTER_SIZES).map((c) => `<option value="${c}"></option>`).join("")}
      </select></label>
    `;
    root.querySelector('label[data-key="show_header"] input').addEventListener("change", (e) => {
      const config = { ...this._config };
      if (e.target.checked) delete config.show_header;
      else config.show_header = false;
      this._config = config;
      this.dispatchEvent(
        new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true })
      );
    });
    for (const label of root.querySelectorAll("label:not(.check)")) {
      const key = label.dataset.key;
      label.querySelector("select").addEventListener("change", (e) => {
        const config = { ...this._config };
        const isDefault = e.target.value === (key === "columns" ? "auto" : "small");
        if (isDefault) delete config[key];
        else config[key] = key === "columns" ? Number(e.target.value) : e.target.value;
        this._config = config;
        this.dispatchEvent(
          new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true })
        );
      });
    }
    this._updateText();
  }
}
if (!customElements.get("ha-moviesdb-card-editor")) {
  customElements.define("ha-moviesdb-card-editor", HaMoviesDbCardEditor);
}

// Absicherung: Falls das Skript aus irgendeinem Grund mehrfach im selben
// Browser-Tab landet (z.B. Reste aus einer älteren, noch nicht bereinigten
// Registrierung nach einem Update ohne kompletten HA-Neustart), würde ein
// zweiter customElements.define()-Aufruf für denselben Namen einen fatalen,
// nicht abfangbaren Fehler auslösen. Deshalb hier defensiv prüfen.
if (!customElements.get("ha-moviesdb-card")) {
  customElements.define("ha-moviesdb-card", HaMoviesDbCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "ha-moviesdb-card")) {
  window.customCards.push({
    type: "ha-moviesdb-card",
    name: "HA MoviesDB",
    description: translate(detectLang(null), "card_description"),
    preview: true,
  });
}
})();
