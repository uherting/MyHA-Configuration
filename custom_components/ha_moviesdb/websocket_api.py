"""WebSocket-Befehle, über die die Lovelace-Karte mit der Integration spricht.

Suche und Watch-Provider-Refresh gehen direkt gegen themoviedb.org, alles
andere (Watchlist, Sehstatus, Archiv) läuft über den lokalen Store - damit
ist die Karte auch ohne Internet nutzbar, solange man nichts Neues
hinzufügen oder die Verfügbarkeit auffrischen möchte.

`get_settings` ist bewusst der einzige Weg, über den die Karte die vom
Nutzer im Options-Flow gewählte Region/Anbieterliste zu sehen bekommt: eine
Lovelace-Karte hat keinen sanktionierten Zugriff auf `ConfigEntry.options`
eines Integrations-Entries, daher dieser schreibgeschützte WS-Befehl statt
eigenem Zugriff auf Home-Assistant-Interna. Geschrieben wird ausschließlich
über die native Options-Flow-UI (kein `set_settings`-Befehl).
"""
from __future__ import annotations

import logging
import time

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send

from .api import TMDBError
from .util import title_sort_key
from .const import (
    CONF_PERSON_IDS,
    CONF_PROVIDER_IDS,
    CONF_REGION,
    DEFAULT_REGION,
    DOMAIN,
    NOW_PLAYING_CACHE_SECONDS,
    SIGNAL_MOVIE_ADDED,
    SIGNAL_MOVIE_REMOVED,
    TRAILER_CACHE_SECONDS,
)

_LOGGER = logging.getLogger(__name__)


def _get_entry_data(hass: HomeAssistant) -> dict | None:
    domain_data = hass.data.get(DOMAIN, {})
    if not domain_data:
        return None
    # Es wird von genau einer konfigurierten Instanz ausgegangen (Standardfall).
    return next(iter(domain_data.values()))


def _configured_provider_ids(entry_data: dict) -> set[int]:
    entry = entry_data.get("entry")
    if entry is None:
        return set()
    return set(entry.options.get(CONF_PROVIDER_IDS, []))


def _configured_persons(hass: HomeAssistant, entry_data: dict) -> list[dict]:
    """Die im Options-Flow gewählten Personen mit Name und Foto (nur wenn vorhanden)."""
    entry = entry_data.get("entry")
    if entry is None:
        return []
    persons = []
    for entity_id in entry.options.get(CONF_PERSON_IDS, []):
        state = hass.states.get(entity_id)
        if state is None:
            continue
        persons.append(
            {
                "entity_id": entity_id,
                "name": state.attributes.get("friendly_name") or entity_id,
                "picture": state.attributes.get("entity_picture"),
            }
        )
    return persons


def _available_on(movie: dict, provider_ids: set[int]) -> list[str]:
    """Namen der eigenen konfigurierten Anbieter, die den Film aktuell im Abo haben."""
    if not provider_ids:
        return []
    providers = movie.get("watch_providers") or {}
    return [
        p["provider_name"]
        for p in providers.get("flatrate", [])
        if p.get("provider_id") in provider_ids
    ]


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/search", vol.Required("query"): str})
@websocket_api.async_response
async def ws_search(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    try:
        results = await entry_data["client"].async_search_movies(msg["query"])
    except TMDBError as err:
        connection.send_error(msg["id"], "tmdb_error", str(err))
        return
    tracked_ids = set(entry_data["store"].get_all_movies().keys())
    for item in results:
        item["tracked"] = item["movie_id"] in tracked_ids
    connection.send_result(msg["id"], {"results": results})


async def _send_cinema_list(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict,
    cache_name: str,
    fetch: str,
) -> None:
    """Beantwortet eine Kinolisten-Anfrage (derzeit/demnächst) für die konfigurierte Region.

    Die Antworten von TMDB ändern sich höchstens täglich und bestehen aus
    mehreren Abrufen, daher werden sie pro Region und Sprache zwischengespeichert
    (``fetch`` ist der Name der TMDBClient-Methode).
    """
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    client = entry_data["client"]
    region = entry_data["entry"].options.get(CONF_REGION, DEFAULT_REGION)
    cache = entry_data.setdefault(cache_name, {})
    cache_key = (region, client.language)
    cached = cache.get(cache_key)
    if cached is not None and time.monotonic() - cached[0] < NOW_PLAYING_CACHE_SECONDS:
        results = cached[1]
    else:
        try:
            results = await getattr(client, fetch)(region)
        except TMDBError as err:
            connection.send_error(msg["id"], "tmdb_error", str(err))
            return
        cache[cache_key] = (time.monotonic(), results)

    tracked_ids = set(entry_data["store"].get_all_movies().keys())
    connection.send_result(
        msg["id"],
        {
            "region": region,
            "results": [{**item, "tracked": item["movie_id"] in tracked_ids} for item in results],
        },
    )


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/now_playing"})
@websocket_api.async_response
async def ws_now_playing(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Filme, die aktuell in der konfigurierten Region im Kino laufen."""
    await _send_cinema_list(hass, connection, msg, "now_playing_cache", "async_get_now_playing")


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/upcoming"})
@websocket_api.async_response
async def ws_upcoming(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Filme, die demnächst in der konfigurierten Region ins Kino kommen."""
    await _send_cinema_list(hass, connection, msg, "upcoming_cache", "async_get_upcoming")


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/discover_streaming", vol.Required("provider_id"): int}
)
@websocket_api.async_response
async def ws_discover_streaming(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict
) -> None:
    """Neueste Filme bei einem der konfigurierten Streamingdienste (Region aus den Optionen)."""
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    provider_id = msg["provider_id"]
    # Nur die in den Optionen gewählten Dienste sind erlaubt (kein freier TMDB-Zugriff).
    if provider_id not in _configured_provider_ids(entry_data):
        connection.send_error(msg["id"], "invalid_provider", "Streamingdienst ist nicht konfiguriert.")
        return
    client = entry_data["client"]
    region = entry_data["entry"].options.get(CONF_REGION, DEFAULT_REGION)
    cache = entry_data.setdefault("streaming_cache", {})
    cache_key = (region, client.language, provider_id)
    cached = cache.get(cache_key)
    if cached is not None and time.monotonic() - cached[0] < NOW_PLAYING_CACHE_SECONDS:
        results = cached[1]
    else:
        try:
            results = await client.async_discover_streaming(region, provider_id)
        except TMDBError as err:
            connection.send_error(msg["id"], "tmdb_error", str(err))
            return
        cache[cache_key] = (time.monotonic(), results)

    tracked_ids = set(entry_data["store"].get_all_movies().keys())
    connection.send_result(
        msg["id"],
        {
            "region": region,
            "results": [{**item, "tracked": item["movie_id"] in tracked_ids} for item in results],
        },
    )


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_trailer", vol.Required("movie_id"): str}
)
@websocket_api.async_response
async def ws_get_trailer(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Liefert einen YouTube-Link zum Trailer eines Films, falls TMDB einen kennt."""
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    client = entry_data["client"]
    cache = entry_data.setdefault("trailer_cache", {})
    cache_key = (msg["movie_id"], client.language)
    cached = cache.get(cache_key)
    if cached is not None and time.monotonic() - cached[0] < TRAILER_CACHE_SECONDS:
        trailer = cached[1]
    else:
        try:
            trailer = await client.async_get_trailer(msg["movie_id"])
        except TMDBError as err:
            connection.send_error(msg["id"], "tmdb_error", str(err))
            return
        cache[cache_key] = (time.monotonic(), trailer)
    connection.send_result(msg["id"], {"trailer": trailer})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/preview_movie", vol.Required("movie_id"): str}
)
@websocket_api.async_response
async def ws_preview_movie(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict
) -> None:
    """Liefert Details eines (noch nicht verfolgten) Films für die Vorschau.

    Nichts wird gespeichert: Die Daten kommen direkt von TMDB, damit man einen
    Film anhand von Beschreibung, Bewertung, Genres und Streaming-Angebot
    erkennen kann, bevor man ihn hinzufügt.
    """
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    client = entry_data["client"]
    movie_id = msg["movie_id"]
    try:
        info = await client.async_get_movie(movie_id)
    except TMDBError as err:
        connection.send_error(msg["id"], "tmdb_error", str(err))
        return
    region = entry_data["coordinator"].region
    try:
        providers = await client.async_get_watch_providers(movie_id, region)
        providers["region"] = region
    except TMDBError as err:
        # Das Streaming-Angebot ist eine Zusatzinfo: ohne sie wird die Vorschau trotzdem gezeigt.
        _LOGGER.debug("Vorschau: Streaming-Angebot für %s nicht geladen: %s", movie_id, err)
        providers = {"region": region}
    connection.send_result(
        msg["id"],
        {
            "movie_id": info["movie_id"],
            "title": info["title"],
            "overview": info["overview"],
            "image": info["image"],
            "release_year": info["release_year"],
            "runtime": info["runtime"],
            "genres": info["genres"],
            "rating": info["rating"],
            "votes": info["votes"],
            "watch_providers": providers,
        },
    )


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/list_tracked"})
@websocket_api.async_response
async def ws_list_tracked(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_result(msg["id"], {"movies": []})
        return
    store = entry_data["store"]
    provider_ids = _configured_provider_ids(entry_data)
    movies = []
    for movie_id, movie in store.get_all_movies().items():
        movies.append(
            {
                "movie_id": movie_id,
                "title": movie.get("title"),
                "overview": movie.get("overview"),
                "image": movie.get("image"),
                "release_year": movie.get("release_year"),
                "runtime": movie.get("runtime"),
                "rating": movie.get("rating", 0),
                "votes": movie.get("votes", 0),
                "archived": movie.get("archived", False),
                "watched_at": movie.get("watched_at"),
                "persons": movie.get("persons", []),
                "available_on": _available_on(movie, provider_ids),
            }
        )
    movies.sort(key=lambda m: title_sort_key(m["title"]))
    connection.send_result(msg["id"], {"movies": movies})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_movie", vol.Required("movie_id"): str}
)
@websocket_api.async_response
async def ws_get_movie(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    movie = entry_data["store"].get_movie(msg["movie_id"])
    if movie is None:
        connection.send_error(msg["id"], "not_found", "Film wird nicht verfolgt.")
        return
    connection.send_result(
        msg["id"],
        {
            "movie_id": movie["movie_id"],
            "title": movie.get("title"),
            "overview": movie.get("overview"),
            "image": movie.get("image"),
            "release_year": movie.get("release_year"),
            "runtime": movie.get("runtime"),
            "genres": movie.get("genres", []),
            "rating": movie.get("rating", 0),
            "votes": movie.get("votes", 0),
            "archived": movie.get("archived", False),
            "watched_at": movie.get("watched_at"),
            "persons": movie.get("persons", []),
            "watch_providers": movie.get("watch_providers"),
        },
    )


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_watch_providers", vol.Required("movie_id"): str}
)
@websocket_api.async_response
async def ws_get_watch_providers(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict
) -> None:
    """Frischt die Watch-Provider-Daten für einen Film gezielt auf.

    Wird von der Karte beim Öffnen der Detailansicht gerufen, damit die
    Anzeige nicht bis zu UPDATE_INTERVAL_HOURS lang veraltet ist.
    """
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    movie_id = msg["movie_id"]
    if not entry_data["store"].is_tracked(movie_id):
        connection.send_error(msg["id"], "not_found", "Film wird nicht verfolgt.")
        return
    try:
        await entry_data["coordinator"].async_refresh_watch_providers(movie_id)
    except Exception as err:  # noqa: BLE001 - UpdateFailed o.ä., als tmdb_error melden
        connection.send_error(msg["id"], "tmdb_error", str(err))
        return
    movie = entry_data["store"].get_movie(movie_id)
    connection.send_result(msg["id"], movie.get("watch_providers") or {})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/add_movie", vol.Required("movie_id"): str}
)
@websocket_api.async_response
async def ws_add_movie(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    movie_id = msg["movie_id"]
    try:
        info = await entry_data["client"].async_get_movie(movie_id)
    except TMDBError as err:
        connection.send_error(msg["id"], "tmdb_error", str(err))
        return
    await entry_data["store"].async_add_movie(movie_id, info)
    try:
        await entry_data["coordinator"].async_refresh_watch_providers(movie_id)
    except Exception as err:  # noqa: BLE001 - Watch-Provider sind optional, Hinzufügen soll trotzdem klappen
        _LOGGER.warning("Konnte Watch-Provider für neuen Film %s nicht laden: %s", movie_id, err)
    async_dispatcher_send(hass, SIGNAL_MOVIE_ADDED, movie_id)
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/remove_movie", vol.Required("movie_id"): str}
)
@websocket_api.async_response
async def ws_remove_movie(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    movie_id = msg["movie_id"]
    await entry_data["store"].async_remove_movie(movie_id)
    async_dispatcher_send(hass, SIGNAL_MOVIE_REMOVED, movie_id)
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_watched",
        vol.Required("movie_id"): str,
        vol.Required("watched"): bool,
    }
)
@websocket_api.async_response
async def ws_set_watched(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    await entry_data["store"].async_set_watched(msg["movie_id"], msg["watched"])
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_archived",
        vol.Required("movie_id"): str,
        vol.Required("archived"): bool,
    }
)
@websocket_api.async_response
async def ws_set_archived(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    await entry_data["store"].async_set_archived(msg["movie_id"], msg["archived"])
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_persons",
        vol.Required("movie_id"): str,
        vol.Required("persons"): [str],
    }
)
@websocket_api.async_response
async def ws_set_persons(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_error(msg["id"], "not_configured", "Integration ist nicht eingerichtet.")
        return
    store = entry_data["store"]
    if not store.is_tracked(msg["movie_id"]):
        connection.send_error(msg["id"], "not_found", "Film wird nicht verfolgt.")
        return
    allowed = {p["entity_id"] for p in _configured_persons(hass, entry_data)}
    persons = [p for p in msg["persons"] if p in allowed]
    await store.async_set_persons(msg["movie_id"], persons)
    entry_data["coordinator"].async_update_listeners()
    connection.send_result(msg["id"], {"persons": store.get_movie(msg["movie_id"])["persons"]})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_settings"})
@websocket_api.async_response
async def ws_get_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry_data = _get_entry_data(hass)
    if entry_data is None:
        connection.send_result(msg["id"], {"region": DEFAULT_REGION, "providers": [], "persons": []})
        return
    entry = entry_data["entry"]
    region = entry.options.get(CONF_REGION, DEFAULT_REGION)
    provider_ids = set(entry.options.get(CONF_PROVIDER_IDS, []))

    providers: list[dict] = []
    if provider_ids:
        try:
            all_providers = await entry_data["client"].async_get_watch_provider_list(region)
        except TMDBError as err:
            _LOGGER.warning("Konnte Anbieterliste für Einstellungen nicht laden: %s", err)
            all_providers = []
        by_id = {p["provider_id"]: p for p in all_providers}
        for provider_id in provider_ids:
            providers.append(
                by_id.get(provider_id, {"provider_id": provider_id, "provider_name": str(provider_id), "logo_path": ""})
            )

    connection.send_result(
        msg["id"],
        {"region": region, "providers": providers, "persons": _configured_persons(hass, entry_data)},
    )


def async_register_commands(hass: HomeAssistant) -> None:
    """Registriert alle WebSocket-Befehle (nur einmal global nötig)."""
    websocket_api.async_register_command(hass, ws_search)
    websocket_api.async_register_command(hass, ws_now_playing)
    websocket_api.async_register_command(hass, ws_upcoming)
    websocket_api.async_register_command(hass, ws_discover_streaming)
    websocket_api.async_register_command(hass, ws_get_trailer)
    websocket_api.async_register_command(hass, ws_list_tracked)
    websocket_api.async_register_command(hass, ws_get_movie)
    websocket_api.async_register_command(hass, ws_preview_movie)
    websocket_api.async_register_command(hass, ws_get_watch_providers)
    websocket_api.async_register_command(hass, ws_add_movie)
    websocket_api.async_register_command(hass, ws_remove_movie)
    websocket_api.async_register_command(hass, ws_set_watched)
    websocket_api.async_register_command(hass, ws_set_archived)
    websocket_api.async_register_command(hass, ws_set_persons)
    websocket_api.async_register_command(hass, ws_get_settings)
