"""MQTT devices whose announcement is still in the broker although they send nothing any more.

Such a device is set up again after every restart of Home Assistant, with the values the broker kept.
Read from what the MQTT integration remembers for its own debug page: per entity the topic of its
announcement and, per subscription, the last messages. Nothing is subscribed or published, and the
content of a message is never read. That structure is internal to Home Assistant: if it is missing or
looks different, there is simply nothing to report.

Only a message that arrived live counts as a sign of life. One the broker had kept (``retain``) is
delivered after every restart and says nothing. A topic that several devices listen to (the status of a
bridge) says nothing about a single one either, so a device without a topic of its own is not watched.
Time without Home Assistant or without the broker does not count against a device, and one that came
back from a long pause before gets at least twice that pause. A device with something hanging on it is
found sooner: after a short time, or twice its pause, but never later than the limit of the others.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any, Final

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import IMPORTANT_SILENT_DAYS, MQTT_SILENT_STORAGE_KEY, STORAGE_VERSION
from .impact import DEVICE_RULE, ENTITY_OUTAGE_RULES
from .urgency import just_started

_LOGGER = logging.getLogger(__name__)

RULE: Final = "device.mqtt_silent"
SAVE_DELAY = 10
PAUSE_KEEP = timedelta(days=365)


@dataclass(frozen=True, slots=True)
class Heard:
    """What the MQTT integration knows of one device: its last live message and its announcements."""

    last: datetime | None
    topics: tuple[str, ...]


def _parse(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


def read_mqtt(
    hass: HomeAssistant, entities: list[dict[str, Any]], now: datetime
) -> dict[str, Heard] | None:
    """Per announced device what was heard of it; ``None`` without a connection to the broker."""
    data: Any = hass.data.get("mqtt")
    try:
        if data is None or not data.client.connected:
            return None
        device_of = {i["object_id"]: i.get("device_id") for i in entities}
        listeners: dict[str, set[str]] = {}
        for entity_id, info in data.debug_info_entities.items():
            for topic in info["subscriptions"]:
                listeners.setdefault(topic, set()).add(device_of.get(entity_id) or entity_id)
        clock = time.monotonic()
        last: dict[str, float | None] = {}
        topics: dict[str, set[str]] = {}
        for entity_id, info in data.debug_info_entities.items():
            device = device_of.get(entity_id)
            announced = info["discovery_data"].get("discovery_topic")
            if not device or not announced:
                continue
            for topic, subscription in info["subscriptions"].items():
                if len(listeners[topic]) > 1:
                    continue
                live = [m.timestamp for m in subscription["messages"] if not m.retain]
                known = last.get(device)
                last[device] = max([*live, *([known] if known is not None else [])], default=None)
            topics.setdefault(device, set()).add(announced)
        return {
            device: Heard(
                None if moment is None else now - timedelta(seconds=max(0.0, clock - moment)),
                tuple(sorted(topics[device])),
            )
            for device, moment in last.items()
        }
    except (AttributeError, KeyError, TypeError):
        _LOGGER.debug("The MQTT integration keeps its messages differently", exc_info=True)
        return None


def _limit_days(limit_days: int, pause: int, important: bool) -> int | None:
    """After how many days of silence a device counts; ``None`` with the detection switched off."""
    if not limit_days:
        return None
    if important:
        return min(max(IMPORTANT_SILENT_DAYS, 2 * pause), limit_days)
    return max(limit_days, 2 * pause)


def down_devices(
    findings: list[dict[str, Any]], entities: list[dict[str, Any]], now: datetime, hours: int
) -> set[str]:
    """Devices whose own finding stands for their silence.

    Not one with a sensor that is let off for the first day after a restart (``just_started``): its device is
    let off with it, the silence is not.
    """
    device_of = {e["object_id"]: e.get("device_id") for e in entities}
    waiting = {device_of.get(f["object_id"]) for f in findings if just_started(f, now, hours)}
    return {f["object_id"] for f in findings if f["rule_id"] == DEVICE_RULE} - waiting


def settle_silent(
    findings: list[dict[str, Any]],
    entities: list[dict[str, Any]],
    carriers: dict[str, frozenset[str]],
    now: datetime,
    hours: int,
) -> tuple[list[dict[str, Any]], set[str]]:
    """Leave out what would be said twice, once the decisions are on the findings.

    A silent device whose important entities (``carriers``) all show an outage adds nothing; an outage
    that is hidden does not count, nor one still let off for its first day after a restart. What the
    sensors of the others no longer report is part of their silence. Returns the findings and the keys of
    the silent ones left out, whose decisions are kept.
    """
    shown = {
        f["object_id"]
        for f in findings
        if f["rule_id"] in ENTITY_OUTAGE_RULES
        and not f.get("ignored")
        and not just_started(f, now, hours)
    }
    silent, left = set(), set()
    for finding in findings:
        if finding["rule_id"] != RULE:
            continue
        carried = carriers.get(finding["object_id"])
        if carried and carried <= shown:
            left.add(finding["key"])
        else:
            silent.add(finding["object_id"])
    covered = {e["object_id"] for e in entities if e.get("device_id") in silent}
    return [
        f
        for f in findings
        if not (f["rule_id"] == "entity.stale" and f["object_id"] in covered)
        and not (f["rule_id"] == RULE and f["key"] in left)
    ], left


class MqttSilentStore:
    """Per device the last live message, since when it is watched and its longest pause."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, MQTT_SILENT_STORAGE_KEY)
        # device -> since (watched), anchor (the silence counts from here), last (message), pause ([days, ended])
        self.items: dict[str, dict[str, Any]] = {}
        self.heartbeat: str | None = None
        self._resumed = False

    async def async_load(self) -> None:
        """Load the store; anything of an unknown shape is dropped."""
        data = await self._store.async_load()
        if not isinstance(data, dict):
            return
        if isinstance(data.get("items"), dict):
            self.items = {
                key: value
                for key, value in data["items"].items()
                if isinstance(value, dict)
                and _parse(value.get("since")) is not None
                and _parse(value.get("anchor")) is not None
            }
        if _parse(data.get("heartbeat")) is not None:
            self.heartbeat = data["heartbeat"]

    def _save(self) -> None:
        self._store.async_delay_save(
            lambda: {"items": self.items, "heartbeat": self.heartbeat}, SAVE_DELAY
        )

    def _pause(self, item: dict[str, Any], now: datetime) -> int | None:
        """The longest pause in days the device came back from, as long as it is not too old."""
        noted = item.get("pause")
        if not isinstance(noted, list) or len(noted) != 2 or not isinstance(noted[0], int):
            return None
        ended = _parse(noted[1])
        return noted[0] if ended and now - ended < PAUSE_KEEP else None

    def _skip(self, away: timedelta) -> None:
        """Time nothing could be heard in does not count as silence."""
        for item in self.items.values():
            anchor = _parse(item["anchor"])
            if anchor is not None and away > timedelta():
                item["anchor"] = (anchor + away).isoformat()

    def observe(
        self,
        heard: dict[str, Heard] | None,
        devices: set[str],
        now: datetime,
        started: datetime,
    ) -> None:
        """Note what was heard since the last scan. ``started``: when this run of Housekeeper began."""
        if heard is None and not self.items:
            return  # no MQTT here: nothing to store
        beat = _parse(self.heartbeat)
        if beat is not None:
            if heard is None:
                self._skip(now - beat)
            elif not self._resumed:
                self._skip(started - beat)
        self._resumed = True
        self.heartbeat = now.isoformat()
        for device_id in set(self.items) - devices:
            del self.items[device_id]
        for device_id, found in (heard or {}).items():
            item = self.items.get(device_id)
            if item is None:
                self.items[device_id] = {
                    "since": now.isoformat(),
                    "anchor": (found.last or now).isoformat(),
                    "last": found.last.isoformat() if found.last else None,
                }
                continue
            before, anchor = _parse(item.get("last")), _parse(item["anchor"])
            if found.last is None or anchor is None or (before and found.last <= before):
                continue
            days = (found.last - anchor).days
            if days >= 1 and days >= (self._pause(item, now) or 0):
                item["pause"] = [days, found.last.isoformat()]
            item["last"] = found.last.isoformat()
            item["anchor"] = max(anchor, found.last).isoformat()
        self._save()

    def annotate(
        self,
        heard: dict[str, Heard] | None,
        devices: list[dict[str, Any]],
        now: datetime,
        limit_days: int,
        important: frozenset[str] = frozenset(),
    ) -> None:
        """Tell each announced device its last message, its limit and the topic of its announcement."""
        for device in devices:
            found, item = (
                (heard or {}).get(device["object_id"]),
                self.items.get(device["object_id"]),
            )
            if found is None or item is None:
                continue
            pause = self._pause(item, now)
            device["mqtt"] = {
                "last_message": item.get("last"),
                "watched_since": item["since"],
                "longest_pause_days": pause,
                "limit_days": _limit_days(limit_days, pause or 0, device["object_id"] in important),
                "topic": found.topics[0],
                "topics": len(found.topics),
            }

    def findings(
        self, devices: list[dict[str, Any]], down: set[str], now: datetime
    ) -> list[dict[str, Any]]:
        """One hint per announced device that has been silent for longer than its limit.

        ``down``: devices without any working entity; they have a finding of their own.
        """
        result = []
        for device in devices:
            facts, item = device.get("mqtt"), self.items.get(device["object_id"])
            if not facts or not facts["limit_days"] or item is None:
                continue
            if device["status"] == "disabled" or device["object_id"] in down:
                continue
            anchor, limit = _parse(item["anchor"]), timedelta(days=facts["limit_days"])
            if anchor is None or now - anchor < limit:
                continue
            result.append(
                {
                    "rule_id": RULE,
                    "object_id": device["object_id"],
                    "classification": "stale",
                    "confidence": 0.6,
                    "first_detected_at": (anchor + limit).isoformat(),
                    "evidence": [
                        {
                            "kind": "mqtt_silent",
                            "source": "mqtt",
                            "idle_days": (now - anchor).days,
                            **facts,
                        }
                    ],
                }
            )
        return result
