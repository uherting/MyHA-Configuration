"""Export und Import der eigenen Daten (gesehen, Archiv, Personen-Tags).

Die Exportdatei enthält bewusst nur, was der Nutzer selbst erzeugt hat: welche
Filme verfolgt werden, was gesehen wurde, was archiviert ist und für wen ein
Film vorgemerkt ist. Titel, Poster, Beschreibung und Streaming-Daten werden
beim Import frisch von TMDB geholt (in der Sprache der Zielinstanz). Dadurch
bleibt die Datei klein, enthält keinen API-Key und veraltet nicht.

Der Import führt nur zusammen und löscht nie etwas.
"""
from __future__ import annotations

import asyncio
import json
import logging
import secrets
import time
from datetime import datetime, timezone
from http import HTTPStatus
from typing import Any

from aiohttp import web

from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send

from .api import TMDBError
from .util import title_sort_key
from .const import (
    CONF_PERSON_IDS,
    DOMAIN,
    REFRESH_CONCURRENCY,
    SIGNAL_MOVIE_ADDED,
)

_LOGGER = logging.getLogger(__name__)

EXPORT_FORMAT = "ha_moviesdb_export"
EXPORT_VERSION = 1

# Der Download-Link wird im Einstellungsdialog erzeugt: ein Zufallswert, der nur
# kurz gilt. So liegt keine Datei öffentlich im www-Ordner.
TOKEN_LIFETIME_SECONDS = 300
_TOKENS_KEY = f"{DOMAIN}_export_tokens"


# -- Export ---------------------------------------------------------------


def build_export(store) -> dict[str, Any]:
    """Baut die Exportdatei aus dem aktuellen Speicher."""
    movie_list = []
    for movie_id, movie in store.get_all_movies().items():
        movie_list.append(
            {
                "movie_id": str(movie_id),
                "title": movie.get("title", ""),  # nur zur Lesbarkeit, wird beim Import ignoriert
                "added_at": movie.get("added_at"),
                "archived": bool(movie.get("archived", False)),
                "watched_at": movie.get("watched_at"),
                "persons": list(movie.get("persons", [])),
            }
        )
    movie_list.sort(key=lambda m: title_sort_key(m["title"]))
    return {
        "format": EXPORT_FORMAT,
        "version": EXPORT_VERSION,
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "movies": movie_list,
    }


def create_export_token(hass: HomeAssistant) -> str:
    """Erzeugt einen kurz gültigen Download-Token."""
    tokens: dict[str, float] = hass.data.setdefault(_TOKENS_KEY, {})
    now = time.monotonic()
    for token, expires in list(tokens.items()):
        if expires < now:
            tokens.pop(token, None)
    token = secrets.token_urlsafe(32)
    tokens[token] = now + TOKEN_LIFETIME_SECONDS
    return token


def _check_export_token(hass: HomeAssistant, token: str) -> bool:
    """Prüft, ob der Token existiert und noch nicht abgelaufen ist.

    Er wird bewusst nicht verbraucht: Ein abgebrochener oder doppelter Klick
    soll den Link nicht unbrauchbar machen. Er läuft nach fünf Minuten ab.
    """
    tokens: dict[str, float] = hass.data.get(_TOKENS_KEY, {})
    expires = tokens.get(token)
    return expires is not None and expires >= time.monotonic()


_DOWNLOAD_LABEL = {
    "de": "Exportdatei herunterladen",
    "en": "Download export file",
    "fr": "Télécharger le fichier d'export",
}


def build_download_link(hass: HomeAssistant, url: str) -> str:
    """HTML-Link, der sich in einem neuen Tab öffnet.

    Ein normaler Markdown-Link zu einer Adresse auf demselben Server wird von
    der Home-Assistant-Oberfläche als interne Seite behandelt und lädt nichts
    herunter. Das HTML steht bewusst nicht im Übersetzungstext (dort sind
    HTML-Tags unzulässig), sondern wird als Platzhalter eingesetzt.
    """
    label = _DOWNLOAD_LABEL.get((hass.config.language or "en").split("-")[0], _DOWNLOAD_LABEL["en"])
    return f'<a href="{url}" target="_blank" rel="noopener">{label}</a>'


class ExportView(HomeAssistantView):
    """Liefert die Exportdatei aus - nur mit einem gültigen, kurzlebigen Token."""

    url = f"/api/{DOMAIN}/export/{{token}}"
    name = f"api:{DOMAIN}:export"
    # Die Berechtigung (Administrator) wurde beim Erzeugen des Tokens im
    # Einstellungsdialog geprüft; der Token selbst ist die Zugangsberechtigung.
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def get(self, request: web.Request, token: str) -> web.Response:
        if not _check_export_token(self._hass, token):
            return self.json_message("Link abgelaufen oder ungültig.", HTTPStatus.NOT_FOUND)
        entry_data = next(iter(self._hass.data.get(DOMAIN, {}).values()), None)
        if not isinstance(entry_data, dict) or "store" not in entry_data:
            return self.json_message("Integration nicht eingerichtet.", HTTPStatus.NOT_FOUND)
        payload = build_export(entry_data["store"])
        filename = f"ha-moviesdb-export-{datetime.now().date().isoformat()}.json"
        return web.Response(
            body=json.dumps(payload, ensure_ascii=False, indent=1).encode("utf-8"),
            content_type="application/json",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Cache-Control": "no-store",
            },
        )


# -- Import ---------------------------------------------------------------


def parse_export(raw: str) -> tuple[list[dict[str, Any]], int]:
    """Prüft eine Exportdatei. Liefert (Einträge, Zahl ungültiger Einträge).

    Wirft `ValueError`, wenn die Datei nicht aus diesem Export stammt.
    """
    try:
        data = json.loads(raw)
    except (ValueError, TypeError) as err:
        raise ValueError("kein gültiges JSON") from err
    if not isinstance(data, dict) or data.get("format") != EXPORT_FORMAT:
        raise ValueError("kein HA-MoviesDB-Export")
    version = data.get("version")
    if not isinstance(version, int) or version > EXPORT_VERSION:
        raise ValueError("nicht unterstützte Version")
    movies = data.get("movies")
    if not isinstance(movies, list):
        raise ValueError("keine Filmliste")

    items: list[dict[str, Any]] = []
    invalid = 0
    seen: set[str] = set()
    for item in movies:
        movie_id = str(item.get("movie_id", "")).strip() if isinstance(item, dict) else ""
        if not movie_id.isdigit() or movie_id in seen:
            invalid += 1
            continue
        seen.add(movie_id)
        persons = item.get("persons")
        added_at = item.get("added_at")
        watched_at = item.get("watched_at")
        items.append(
            {
                "movie_id": movie_id,
                "added_at": added_at if isinstance(added_at, str) else None,
                "archived": bool(item.get("archived", False)),
                "watched_at": watched_at if isinstance(watched_at, str) else None,
                "persons": [p for p in persons if isinstance(p, str)]
                if isinstance(persons, list)
                else [],
            }
        )
    return items, invalid


def read_upload(hass: HomeAssistant, file_id: str) -> tuple[list[dict[str, Any]], int]:
    """Liest die hochgeladene Datei (blockierend, im Executor aufrufen)."""
    from homeassistant.components.file_upload import process_uploaded_file

    with process_uploaded_file(hass, file_id) as path:
        raw = path.read_text(encoding="utf-8")
    return parse_export(raw)


async def async_import_items(
    hass: HomeAssistant, entry, items: list[dict[str, Any]], invalid: int = 0
) -> dict[str, Any]:
    """Spielt die Einträge ein (Zusammenführen) und meldet das Ergebnis."""
    data = hass.data[DOMAIN][entry.entry_id]
    client, store, coordinator = data["client"], data["store"], data["coordinator"]
    allowed_persons = set(entry.options.get(CONF_PERSON_IDS, []))
    semaphore = asyncio.Semaphore(REFRESH_CONCURRENCY)
    result: dict[str, Any] = {
        "added": 0,
        "merged": 0,
        "watched": 0,
        "persons_skipped": 0,
        "failed": [],
        "invalid": invalid,
    }
    new_ids: list[str] = []

    async def _one(item: dict[str, Any]) -> None:
        movie_id = item["movie_id"]
        async with semaphore:
            is_new = store.get_movie(movie_id) is None
            if is_new:
                try:
                    info = await client.async_get_movie(movie_id)
                except TMDBError as err:
                    _LOGGER.warning("Import: Film %s nicht von TMDB geladen: %s", movie_id, err)
                    result["failed"].append(movie_id)
                    return
                await store.async_add_movie(movie_id, info, save=False)
        persons = [p for p in item["persons"] if p in allowed_persons]
        result["persons_skipped"] += len(item["persons"]) - len(persons)
        newly_watched = store.merge_user_data(
            movie_id,
            is_new=is_new,
            added_at=item["added_at"],
            archived=item["archived"],
            watched_at=item["watched_at"],
            persons=persons,
        )
        if newly_watched:
            result["watched"] += 1
        if is_new:
            result["added"] += 1
            new_ids.append(movie_id)
        else:
            result["merged"] += 1

    await asyncio.gather(*(_one(item) for item in items))
    await store.async_save()
    for movie_id in new_ids:
        async_dispatcher_send(hass, SIGNAL_MOVIE_ADDED, movie_id)
    # Streaming-Verfügbarkeit der neuen Filme nachladen
    await coordinator.async_refresh()
    _notify_result(hass, result)
    return result


_TEXTS = {
    "de": {
        "title": "HA MoviesDB: Import abgeschlossen",
        "added": "{n} Filme neu angelegt",
        "merged": "{n} vorhandene Filme ergänzt",
        "watched": "{n} Filme als gesehen übernommen",
        "persons": "{n} Personen-Tags übersprungen (Person ist hier nicht ausgewählt)",
        "failed": "{n} Filme konnten nicht von TMDB geladen werden (IDs: {ids})",
        "invalid": "{n} ungültige Einträge ignoriert",
    },
    "en": {
        "title": "HA MoviesDB: import finished",
        "added": "{n} movies added",
        "merged": "{n} existing movies updated",
        "watched": "{n} movies marked as watched",
        "persons": "{n} person tags skipped (person is not selected here)",
        "failed": "{n} movies could not be loaded from TMDB (IDs: {ids})",
        "invalid": "{n} invalid entries ignored",
    },
    "fr": {
        "title": "HA MoviesDB : import terminé",
        "added": "{n} films ajoutés",
        "merged": "{n} films existants complétés",
        "watched": "{n} films marqués comme vus",
        "persons": "{n} étiquettes de personnes ignorées (personne non sélectionnée ici)",
        "failed": "{n} films n'ont pas pu être chargés depuis TMDB (ID : {ids})",
        "invalid": "{n} entrées invalides ignorées",
    },
}


def _notify_result(hass: HomeAssistant, result: dict[str, Any]) -> None:
    from homeassistant.components import persistent_notification

    texts = _TEXTS.get((hass.config.language or "en").split("-")[0], _TEXTS["en"])
    lines = [
        texts["added"].format(n=result["added"]),
        texts["merged"].format(n=result["merged"]),
        texts["watched"].format(n=result["watched"]),
    ]
    if result["persons_skipped"]:
        lines.append(texts["persons"].format(n=result["persons_skipped"]))
    if result["failed"]:
        lines.append(
            texts["failed"].format(n=len(result["failed"]), ids=", ".join(result["failed"][:20]))
        )
    if result["invalid"]:
        lines.append(texts["invalid"].format(n=result["invalid"]))
    persistent_notification.async_create(
        hass,
        "\n".join(f"- {line}" for line in lines),
        title=texts["title"],
        notification_id=f"{DOMAIN}_import",
    )
