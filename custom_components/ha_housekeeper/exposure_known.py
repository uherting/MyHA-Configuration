"""Which exposures are meant to be so.

Stored by Housekeeper only, per kind of finding, entity and assistant (per integration for language
models, per assistant for new entities that are exposed by themselves). So one more lock or one more
assistant asks again. A decision about an exposure that is gone stays for ``KEEP_DAYS``: an assistant
that does not answer once takes nothing away. Leftovers (``stale_exposed``, ``webhook_orphan``)
cannot be meant so.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Final

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import EXPOSURE_KNOWN_STORAGE_KEY, STORAGE_VERSION

SAVE_DELAY = 10
KEEP_DAYS = 30
ITEM_LIMIT = 200  # entities listed per finding; the count stays exact
SEEN_EVERY = timedelta(hours=1)  # how often "still there" is written
KNOWN_KINDS: Final = {
    "google_without_pin",
    "alias_duplicate",
    "sensitive_exposed",
    "diagnostic_exposed",
    "auto_expose",
    "llm_exposed",
}


def _time(value: Any) -> datetime | None:
    try:
        stamp = datetime.fromisoformat(value)
    except (TypeError, ValueError):
        return None
    return stamp if stamp.tzinfo else None


def _cut(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The first ``ITEM_LIMIT`` entities in their order; what is still open is never cut for what is meant so."""
    if len(items) <= ITEM_LIMIT:
        return items
    first = sorted(range(len(items)), key=lambda i: items[i]["known"])[:ITEM_LIMIT]
    return [items[i] for i in sorted(first)]


def _keys(finding: dict[str, Any], part: str) -> list[str]:
    return [f"{finding['id']}|{part}|{who}" for who in finding["parts"][part]]


class ExposureKnown:
    """Remember what was said to be meant so."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, EXPOSURE_KNOWN_STORAGE_KEY
        )
        self.items: dict[
            str, dict[str, str]
        ] = {}  # key -> when decided ("at"), last there ("seen")
        # Findings that were meant so as a whole: whatever is open there now was added later.
        self.settled: set[str] = set()

    async def async_load(self) -> None:
        data = await self._store.async_load()
        if not isinstance(data, dict):
            return
        items, settled = data.get("items"), data.get("settled")
        for key, entry in (items if isinstance(items, dict) else {}).items():
            if (
                isinstance(key, str)
                and isinstance(entry, dict)
                and _time(entry.get("at"))
                and _time(entry.get("seen"))
            ):
                self.items[key] = {"at": entry["at"], "seen": entry["seen"]}
        self.settled = (
            {x for x in settled if isinstance(x, str)} if isinstance(settled, list) else set()
        )

    def _open(self, finding: dict[str, Any]) -> list[str]:
        """The parts of a finding (entity, integration, assistant) nobody said are meant so."""
        return [
            part
            for part in finding["parts"]
            if any(key not in self.items for key in _keys(finding, part))
        ]

    def annotate(self, result: dict[str, Any], now: datetime) -> None:
        """Add ``open``, ``known`` and ``added`` to each finding and ``known`` to its items. Takes the full lists out of the result."""
        changed = False
        for finding in result["findings"]:
            keys = [key for part in finding["parts"] for key in _keys(finding, part)]
            mine = [self.items[key] for key in keys if key in self.items]
            for entry in mine:
                seen = _time(entry["seen"])
                if seen is None or now - seen >= SEEN_EVERY:
                    entry["seen"] = now.isoformat()
                    changed = True
            still = set(self._open(finding))
            meant = finding["kind"] in KNOWN_KINDS and not still
            finding["open"] = len(still) if finding["kind"] in KNOWN_KINDS else finding["count"]
            finding["known"] = (
                {"at": max(entry["at"] for entry in mine)} if meant and mine else None
            )
            finding["added"] = bool(still) and finding["id"] in self.settled
            for item in finding.get("items", []):
                item["known"] = finding["kind"] in KNOWN_KINDS and item["entity_id"] not in still
            if "items" in finding:
                finding["items"] = _cut(finding["items"])
            if finding["kind"] == "auto_expose":
                finding["open_assistants"] = [a for a in finding["assistants"] if a in still]
        for key, entry in list(self.items.items()):
            seen = _time(entry["seen"])
            if seen is None or now - seen > timedelta(days=KEEP_DAYS):
                del self.items[key]
                changed = True
        gone = {x for x in self.settled if not any(key.startswith(f"{x}|") for key in self.items)}
        if gone:
            self.settled -= gone
            changed = True
        for finding in result["findings"]:
            del finding["parts"]
        if changed:
            self._save()

    def set_known(
        self,
        result: dict[str, Any],
        finding_id: str,
        known: bool,
        now: datetime,
        entity_id: str = "",
    ) -> bool:
        """Say that a finding, or one entity of it, is meant so, or take that back; False when it cannot be."""
        finding = next((f for f in result["findings"] if f["id"] == finding_id), None)
        if finding is None or finding["kind"] not in KNOWN_KINDS:
            return False
        if entity_id and entity_id not in finding["parts"]:
            return False
        stamp = now.isoformat()
        for part in [entity_id] if entity_id else finding["parts"]:
            for key in _keys(finding, part):
                if known:
                    self.items.setdefault(key, {"at": stamp, "seen": stamp})
                else:
                    self.items.pop(key, None)
        if not known:
            self.settled.discard(finding_id)
        elif not self._open(finding):
            self.settled.add(finding_id)
        self._save()
        return True

    def _save(self) -> None:
        self._store.async_delay_save(
            lambda: {"items": self.items, "settled": sorted(self.settled)}, SAVE_DELAY
        )
