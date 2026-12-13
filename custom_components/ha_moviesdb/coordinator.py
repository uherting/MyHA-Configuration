"""DataUpdateCoordinator, der die Streaming-Verfügbarkeit der Watchlist aktuell hält.

Anders als bei Serien (deren Episodenlisten mit der Zeit wachsen) ändern
sich Filmmetadaten nach dem Release praktisch nie - sie werden daher nur
einmal beim Hinzufügen geholt. Was sich laufend ändert, ist die
Streaming-Verfügbarkeit (Watch-Provider), deshalb ist das der einzige Wert,
den dieser Coordinator periodisch nachlädt - und auch nur für Filme, die
noch auf der aktiven Watchlist sind (archivierte Filme werden übersprungen).
"""
from __future__ import annotations

import asyncio
import logging
from collections.abc import Callable
from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import TMDBClient, TMDBError
from .events import Snapshot, detect_events, take_snapshot
from .const import DOMAIN, REFRESH_CONCURRENCY, UPDATE_INTERVAL_HOURS
from .store import TMDBStore

_LOGGER = logging.getLogger(__name__)


class TMDBCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Holt regelmäßig die Watch-Provider-Daten für die aktive Watchlist nach."""

    def __init__(
        self,
        hass: HomeAssistant,
        client: TMDBClient,
        store: TMDBStore,
        region: str,
        provider_ids: Callable[[], set[int]] | None = None,
    ) -> None:
        super().__init__(
            hass,
            _LOGGER,
            name=DOMAIN,
            update_interval=timedelta(hours=UPDATE_INTERVAL_HOURS),
        )
        self.client = client
        self.store = store
        self.region = region
        # Die eigenen Streaming-Anbieter (aus den Optionen) für das Ereignis "verfügbar"
        self._provider_ids = provider_ids or (lambda: set())
        self._refresh_lock = asyncio.Lock()

    def _snapshot(self, movie_id: str) -> Snapshot | None:
        return take_snapshot(self.store.get_movie(movie_id), self._provider_ids())

    def _fire_events(self, movie_id: str, before: Snapshot | None) -> None:
        """Meldet Änderungen seit `before` als Ereignisse (siehe events.py)."""
        movie = self.store.get_movie(movie_id)
        if movie is None:
            return
        events = detect_events(before, movie, self._provider_ids())
        if not events:
            return
        entity_id = er.async_get(self.hass).async_get_entity_id(
            "sensor", DOMAIN, f"{DOMAIN}_{movie_id}"
        )
        for event_type, data in events:
            self.hass.bus.async_fire(
                event_type,
                {
                    "movie_id": movie_id,
                    "title": movie.get("title"),
                    "entity_id": entity_id,
                    "archived": movie.get("archived", False),
                    "watched": bool(movie.get("watched_at")),
                    "persons": movie.get("persons", []),
                    **data,
                },
            )

    async def _async_update_data(self) -> dict[str, Any]:
        # Ein Abgleich zur Zeit: Der erste läuft nach dem Start im Hintergrund,
        # ein manuell angestoßener soll nicht parallel dieselbe Arbeit machen.
        async with self._refresh_lock:
            return await self._async_refresh_all()

    async def _async_refresh_all(self) -> dict[str, Any]:
        semaphore = asyncio.Semaphore(REFRESH_CONCURRENCY)
        summary: dict[str, Any] = {}

        async def _meta(movie_id: str) -> None:
            async with semaphore:
                try:
                    info = await self.client.async_get_movie(movie_id)
                    await self.store.async_add_movie(movie_id, info, save=False)
                except TMDBError as err:
                    _LOGGER.warning(
                        "Konnte Filmdaten für %s nicht in der neuen Sprache laden: %s",
                        movie_id,
                        err,
                    )

        async def _providers(movie_id: str) -> None:
            async with semaphore:
                before = self._snapshot(movie_id)
                try:
                    providers = await self.client.async_get_watch_providers(
                        movie_id, self.region
                    )
                    providers["region"] = self.region
                    await self.store.async_update_watch_providers(
                        movie_id, providers, save=False
                    )
                    self._fire_events(movie_id, before)
                except TMDBError as err:
                    _LOGGER.warning(
                        "Konnte Watch-Provider für Film %s nicht aktualisieren: %s",
                        movie_id,
                        err,
                    )
                    return
                summary[movie_id] = {"has_providers": bool(providers.get("flatrate"))}

        try:
            # Wechselt die Home-Assistant-Sprache, werden Titel/Beschreibungen/Poster
            # einmalig in der neuen Sprache nachgeladen (auch für archivierte Filme).
            await asyncio.gather(
                *(_meta(i) for i in self.store.get_ids_needing_meta_refresh(self.client.language))
            )
            await asyncio.gather(*(_providers(i) for i in self.store.get_watchlist_ids()))
        finally:
            # Alles auf einmal schreiben statt nach jedem einzelnen Film.
            await self.store.async_save()
        return summary

    async def async_refresh_watch_providers(self, movie_id: str) -> None:
        """Aktualisiert gezielt nur einen einzelnen Film (z.B. direkt nach dem Hinzufügen
        oder beim Öffnen der Detailansicht in der Karte, damit die Daten dort nicht bis
        zu UPDATE_INTERVAL_HOURS lang veraltet sind)."""
        before = self._snapshot(movie_id)
        try:
            providers = await self.client.async_get_watch_providers(movie_id, self.region)
        except TMDBError as err:
            raise UpdateFailed(str(err)) from err
        providers["region"] = self.region
        await self.store.async_update_watch_providers(movie_id, providers)
        self._fire_events(movie_id, before)
