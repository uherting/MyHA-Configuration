"""The forecast of working batteries: which of them run low when, from their daily statistics.

One function serves the battery page of the panel and the daily job that feeds the dashboard card, so both
say the same. It reads the long-term statistics only (a query that is light compared with one over the states)
and shares its short-lived result with every caller.
"""

from __future__ import annotations

import asyncio
import time
from datetime import UTC, datetime, timedelta
from typing import Any, Final

from homeassistant.core import HomeAssistant

from . import battery_trend, battery_voltage
from .battery_care import merged_types
from .battery_kind import excluded
from .queries import QueryResult, cached_query

CACHE_SECONDS = 600
TIMEOUT = 120  # seconds; the recorder query is slow on a large database
NONE: Final[dict[str, Any]] = {"kind": "none"}


def _sensors(
    snapshot: dict[str, Any], statuses: tuple[str, ...] = ("active",)
) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """The battery sensors with statistics, by entity ID: those in percent and those in volts."""
    kept = {
        o["object_id"]: o
        for o in snapshot["objects"]
        if o["object_type"] == "entity" and o.get("has_statistics") and not excluded(o)
    }
    percent = {
        key: o
        for key, o in kept.items()
        if o.get("device_class") == "battery"
        and key.startswith("sensor.")
        and o.get("status") in statuses
        and o.get("unit") in (None, "", "%")
    }
    return percent, {
        k: o for k, o in kept.items() if battery_voltage.is_voltage_battery(o, statuses)
    }


async def _read(hass: HomeAssistant, wanted: list[str], refresh: bool) -> QueryResult:
    """The daily means of all batteries, kept for a while and shared by every caller."""
    now = time.time()
    return await cached_query(
        hass,
        "battery_trend",
        CACHE_SECONDS,
        lambda: battery_trend.read_series(
            hass, wanted, now - battery_trend.WINDOW_DAYS * battery_trend.DAY, now
        ),
        refresh=refresh,
    )


async def battery_forecast(
    hass: HomeAssistant,
    scanner: Any,
    snapshot: dict[str, Any],
    *,
    refresh: bool = False,
    timeout: float = TIMEOUT,
) -> dict[str, Any]:
    """Rows with a forecast for percent and voltage batteries, the groups that run low together and the types.

    ``available`` is False without a recorder, ``busy`` True while another recorder query holds the lock and no
    earlier result is at hand; both come with no rows, the first still with the types. Errors of the query are raised.
    """
    if not snapshot["meta"].get("recorder_available"):
        ids = [
            o["object_id"]
            for o in snapshot["objects"]
            if o["object_type"] == "entity" and o.get("device_class") == "battery"
        ]
        return {
            "available": False,
            "rows": [],
            "groups": [],
            "types": merged_types(snapshot["objects"], ids, scanner.batteries.types),
            "custom_types": scanner.batteries.custom_types,
        }
    limit = snapshot["meta"].get("low_battery_percent") or 20
    percent, volts = _sensors(snapshot)
    names = {key: o["name"] for key, o in percent.items()}
    wanted = sorted({*names, *volts})
    async with asyncio.timeout(timeout):
        found = await _read(hass, wanted, refresh)
    if found.busy:
        return {"available": True, "busy": True, "rows": [], "groups": []}
    # What was read while another query held the lock may be a day old: it is dated as it is.
    read_at = datetime.now(UTC) - timedelta(seconds=found.age)
    result = battery_trend.build(
        {k: v for k, v in found.raw.items() if k in names}, names, limit, read_at
    )
    types = merged_types(snapshot["objects"], wanted, scanner.batteries.types)
    voltage = battery_voltage.build(
        {k: v for k, v in found.raw.items() if k in volts},
        {k: o["name"] for k, o in volts.items()},
        {k: battery_voltage.UNITS[o["unit"]] for k, o in volts.items()},
        types,
        limit,
        scanner.batteries.volt_classes,
    )
    result["replaced"] = scanner.batteries.open_replacements(result["replaced"])
    return {
        "available": True,
        "busy": False,
        **result,
        "voltage": voltage,
        "types": types,
        "custom_types": scanner.batteries.custom_types,
        "volt_classes": scanner.batteries.volt_classes,
    }


async def battery_series(
    hass: HomeAssistant,
    scanner: Any,
    snapshot: dict[str, Any],
    entity_id: str,
    *,
    timeout: float = TIMEOUT,
) -> dict[str, Any]:
    """The daily means of one battery with its limit, in percent or in volts, for a chart.

    It uses what the forecast read. A device that is silent, or was when that was read, is asked for
    alone. A battery in volts whose type is not known has no limit.
    """
    percent, volts = _sensors(snapshot, ("active", "unavailable", "unknown"))
    item = percent.get(entity_id) or volts.get(entity_id)
    if item is None or not snapshot["meta"].get("recorder_available"):
        return NONE
    async with asyncio.timeout(timeout):
        points: list[tuple[float, float]] = []
        if item.get("status") == "active":
            working, working_volts = _sensors(snapshot)
            found = await _read(hass, sorted({*working, *working_volts}), False)
            if found.busy:
                return {"busy": True}
            points = found.raw.get(entity_id, [])
        if not points:
            from homeassistant.components.recorder import get_instance

            now = time.time()
            start = now - battery_trend.WINDOW_DAYS * battery_trend.DAY
            raw = await get_instance(hass).async_add_executor_job(
                battery_trend.read_series, hass, [entity_id], start, now
            )
            points = raw.get(entity_id, [])
    if len(points) < 2:
        return NONE
    limit = snapshot["meta"].get("low_battery_percent") or 20
    if entity_id in percent:
        return {"kind": "battery", "points": points, "limit": limit, "unit": "%"}
    factor = battery_voltage.UNITS[item["unit"]]
    cell = merged_types(snapshot["objects"], [entity_id], scanner.batteries.types).get(entity_id)
    if (curve := battery_voltage.curve_for(cell)) is not None:
        steps = [(t, round(battery_voltage.percent_at(curve[1], v * factor), 1)) for t, v in points]
        return {"kind": "battery", "points": steps, "limit": limit, "unit": "%"}
    in_volts = [(t, round(v * factor, 3)) for t, v in points]
    kind = battery_voltage.kind_and_limit(
        max(v for _, v in in_volts), cell, scanner.batteries.volt_classes.get(entity_id), limit
    )
    return {"kind": "battery", "points": in_volts, "limit": kind and kind[1], "unit": "V"}
