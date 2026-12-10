"""Erkennt beim Abgleich mit TMDB, dass ein Film bei einem eigenen Dienst verfügbar wurde.

Home-Assistant-Automationen können damit auf *alle* Filme der Watchlist
reagieren, ohne eine Film-ID einzutragen: ``ha_moviesdb_available`` wird
ausgelöst, sobald ein Film bei einem der eigenen Streaming-Anbieter (Abo)
verfügbar wird.

Falsche Meldungen werden bewusst vermieden: Wurden die Streaming-Daten eines
Films noch nie geladen (neu hinzugefügt, Update von einer älteren Version,
Import), wird nichts gemeldet. Gemeldet wird nur, wenn ein Anbieter neu in der
Liste der eigenen Dienste auftaucht.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from .const import DOMAIN

EVENT_AVAILABLE = f"{DOMAIN}_available"


@dataclass
class Snapshot:
    """Stand eines Films vor dem Abgleich."""

    # None = Streaming-Daten waren noch nie geladen (dann wird nichts gemeldet)
    available_on: frozenset[str] | None


def available_on(movie: dict[str, Any], provider_ids: set[int]) -> list[str]:
    """Namen der eigenen Anbieter, die den Film aktuell im Abo (flatrate) haben."""
    if not provider_ids:
        return []
    providers = movie.get("watch_providers") or {}
    return [
        p["provider_name"]
        for p in providers.get("flatrate", [])
        if p.get("provider_id") in provider_ids
    ]


def take_snapshot(movie: dict[str, Any] | None, provider_ids: set[int]) -> Snapshot | None:
    if movie is None:
        return None
    has_providers = bool(movie.get("watch_providers"))
    return Snapshot(
        available_on=frozenset(available_on(movie, provider_ids)) if has_providers else None
    )


def detect_events(
    before: Snapshot | None, movie: dict[str, Any], provider_ids: set[int]
) -> list[tuple[str, dict[str, Any]]]:
    """Vergleicht den Stand vor und nach dem Abgleich und liefert (Ereignis, Daten)."""
    if before is None or before.available_on is None:
        return []
    now = available_on(movie, provider_ids)
    new = [name for name in now if name not in before.available_on]
    if not new:
        return []
    return [(EVENT_AVAILABLE, {"providers": new, "available_on": now})]
