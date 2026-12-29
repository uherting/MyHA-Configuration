"""WebSocket commands that read the recorder database: load, health, statistics, counters."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from typing import Any, cast

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from . import counter_repair, counter_usage, entity_about, entity_space
from .const import DOMAIN
from .db_health import database_first, db_health, recorder_retention, start_check
from .entity_recorder import entity_recorder
from .finding_chart import async_finding_chart
from .inventory import InventoryScanner
from .maintenance import recorder_costs
from .meter import recorder_ready
from .queries import cached_query
from .reliability import WINDOWS as RELIABILITY_WINDOWS
from .reliability import reliability
from .statistics_detail import PAGE_SIZES, statistic_detail, statistic_rows
from .statistics_last import statistics_last
from .storms import WINDOWS as STORMS_WINDOWS
from .storms import mark_excluded, storms
from .ws_common import (
    RELIABILITY_TIMEOUT,
    STATISTICS_LAST_IDS,
    _versioned,
    finite_float,
    panel_session_only,
    with_scanner,
)

FINDING_CHART_TIMEOUT = 20  # seconds; it reads a few entities only
PERIOD = {vol.Required("from"): finite_float, vol.Required("to"): finite_float}
USAGE_LATEST = 4102444800  # 1 January 2100; a time after that is a mistake


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/finding_chart", vol.Required("finding_key"): str}
)
@websocket_api.async_response
@with_scanner
async def websocket_finding_chart(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """The outages, runs or battery of one finding. Read-only."""
    try:
        async with asyncio.timeout(FINDING_CHART_TIMEOUT):
            snapshot = await scanner.async_get_snapshot()
            result = await async_finding_chart(hass, scanner, snapshot, msg["finding_key"])
    except Exception as err:
        connection.send_error(msg["id"], "finding_chart_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/recorder_costs", vol.Optional("refresh", default=False): bool}
)
@websocket_api.async_response
@with_scanner
async def websocket_recorder_costs(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """Rank the entities that fill the recorder database. Read-only."""
    try:
        snapshot = await scanner.async_get_snapshot()
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await recorder_costs(
                hass, snapshot, refresh=msg["refresh"], store=scanner.replies
            )
    except TimeoutError:  # the query itself runs on and leaves its rows in the cache
        connection.send_error(msg["id"], "recorder_timeout", "The database query takes too long")
        return
    except Exception as err:
        connection.send_error(msg["id"], "recorder_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/reliability",
        vol.Optional("window_days", default=7): vol.In(RELIABILITY_WINDOWS),
        vol.Optional("refresh", default=False): bool,
        vol.Optional("compare", default=False): bool,
        vol.Optional("cached_only", default=False): bool,
    }
)
@websocket_api.async_response
@with_scanner
async def websocket_reliability(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """Availability and shared outages per config entry. Read-only; kept for five minutes."""
    try:
        snapshot = await scanner.async_get_snapshot()
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await reliability(
                hass,
                snapshot,
                window_days=msg["window_days"],
                refresh=msg["refresh"],
                compare=msg["compare"],
                store=scanner.replies,
                cached_only=msg["cached_only"],
                starts=scanner.starts.starts,
            )
    except Exception as err:
        connection.send_error(msg["id"], "reliability_failed", f"{type(err).__name__}: {err}")
        return
    now = datetime.now(UTC)
    for row in cast(list[dict[str, Any]], result.get("entries", [])):
        row["setup"] = scanner.entry_states.summary(row["entry_id"], now)
    result["keep_days"] = keep_days(hass)
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/db_health",
        vol.Optional("refresh", default=False): bool,
        vol.Optional("check", default=False): bool,
    }
)
@websocket_api.async_response
@with_scanner
async def websocket_db_health(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """Database size, statistics and recorder gaps. Read-only; kept for ten minutes."""
    if msg["check"]:
        start_check(hass, scanner.events)  # runs on in the background; the reply shows it
    try:
        snapshot = await scanner.async_get_snapshot()
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await db_health(
                hass, snapshot, scanner.events, refresh=msg["refresh"], store=scanner.replies
            )
    except Exception as err:
        connection.send_error(msg["id"], "db_health_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/statistics_last",
        vol.Optional("ids"): vol.All([str], vol.Length(max=STATISTICS_LAST_IDS)),
        vol.Optional("refresh", default=False): bool,
    }
)
@websocket_api.async_response
@with_scanner
async def websocket_statistics_last(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """When statistics last received a value (the orphaned ones by default). Read-only; kept for ten minutes."""
    try:
        snapshot = await scanner.async_get_snapshot()
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await statistics_last(hass, snapshot, msg.get("ids"), refresh=msg["refresh"])
    except Exception as err:
        connection.send_error(msg["id"], "statistics_last_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/statistic_detail",
        vol.Required("statistic_id"): vol.All(str, vol.Length(max=255)),
        vol.Optional("refresh", default=False): bool,
    }
)
@websocket_api.async_response
async def websocket_statistic_detail(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Rows per recorder table, metadata and origin of one statistic. Read-only; kept for two minutes."""
    try:
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await statistic_detail(hass, msg["statistic_id"], refresh=msg["refresh"])
    except Exception as err:
        connection.send_error(msg["id"], "statistic_detail_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/statistic_rows",
        vol.Required("statistic_id"): vol.All(str, vol.Length(max=255)),
        vol.Optional("page", default=1): vol.All(int, vol.Range(min=1, max=100000)),
        vol.Optional("size", default=PAGE_SIZES[0]): vol.In(PAGE_SIZES),
        vol.Optional("refresh", default=False): bool,
    }
)
@websocket_api.async_response
async def websocket_statistic_rows(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """One page of the hourly rows of a statistic, newest first. Read-only; kept for two minutes."""
    try:
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await statistic_rows(
                hass, msg["statistic_id"], msg["page"], msg["size"], refresh=msg["refresh"]
            )
    except Exception as err:
        connection.send_error(msg["id"], "statistic_rows_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/database_first"})
@websocket_api.async_response
async def websocket_database_first(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """The start of the oldest data in the recorder. Read-only; kept for an hour."""
    try:
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await database_first(hass)
    except Exception as err:
        connection.send_error(msg["id"], "database_first_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/entity_recorder",
        vol.Required("entity_id"): vol.All(str, vol.Length(max=255)),
    }
)
@websocket_api.async_response
async def websocket_entity_recorder(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Rows and time span of one entity in the recorder tables. Read-only; kept for two minutes."""
    try:
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await entity_recorder(hass, msg["entity_id"])
    except Exception as err:
        connection.send_error(msg["id"], "entity_recorder_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/entity_space",
        vol.Optional("start", default=False): bool,
        vol.Optional("stop", default=False): bool,
    }
)
@websocket_api.async_response
@with_scanner
async def websocket_entity_space(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """The space per entity in states and attributes, measured on request in the background. Read-only."""
    try:
        if msg["stop"]:
            entity_space.stop(hass)
        elif msg["start"]:
            await entity_space.start(hass, scanner.replies)
        result = entity_space.status(hass, scanner.replies)
        if result["available"] and result["result"]:
            from homeassistant.components.recorder import get_instance

            recorded = getattr(get_instance(hass), "entity_filter", None)
            result = entity_space.with_usage(result, await scanner.async_get_snapshot(), recorded)
    except Exception as err:
        connection.send_error(msg["id"], "entity_space_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/entity_attributes",
        vol.Required("entity_id"): vol.All(str, vol.Length(max=255)),
    }
)
@websocket_api.async_response
async def websocket_entity_attributes(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """The attributes of one entity by the space they take. Read-only; kept for five minutes."""
    try:
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await entity_space.entity_attributes(hass, msg["entity_id"])
    except Exception as err:
        connection.send_error(msg["id"], "entity_attributes_failed", f"{type(err).__name__}: {err}")
        return
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/sensor_usage",
        vol.Required("statistic_id"): str,
        vol.Required("level"): vol.In((*counter_usage.LEVELS, "span")),
        vol.Required("at"): vol.All(finite_float, vol.Range(min=0, max=USAGE_LATEST)),
        vol.Optional("mode", default="hold"): vol.In(counter_repair.RANGE_MODES),
        vol.Optional("until"): vol.All(finite_float, vol.Range(min=0, max=USAGE_LATEST)),
        vol.Exclusive("range", "repair"): {**PERIOD, vol.Optional("fixed"): finite_float},
        vol.Exclusive("several", "repair"): vol.All(
            [PERIOD], vol.Length(max=counter_repair.EFFECT_FINDINGS)
        ),
        vol.Optional("whole", default=False): bool,
        vol.Optional("near"): PERIOD,
        vol.Optional("facts", default=False): bool,
    }
)
@websocket_api.async_response
async def websocket_sensor_usage(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Consumption (or lowest and highest value) per month, day or hour, and what a repair makes of it.

    With the points of the line, the hours around a finding and, if asked for, what is usual.

    Read-only: the repair itself still runs through a plan.
    """
    if not recorder_ready(hass):
        connection.send_result(msg["id"], _versioned({"error": "no_recorder", "slots": []}))
        return
    try:
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            found = await counter_repair.usage(
                hass,
                msg["statistic_id"],
                msg["level"],
                msg["at"],
                msg["mode"],
                msg.get("range"),
                msg["whole"],
                until=msg.get("until"),
                several=msg.get("several"),
                near=msg.get("near"),
                facts=msg["facts"],
            )
    except Exception as err:
        connection.send_error(msg["id"], "sensor_usage_failed", f"{type(err).__name__}: {err}")
        return
    if msg["facts"]:
        found["about"] = entity_about.about(hass, msg["statistic_id"])
    connection.send_result(msg["id"], _versioned(found))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/counter_scan",
        vol.Required("statistic_id"): str,
        vol.Optional("refresh", default=False): bool,
    }
)
@websocket_api.async_response
@with_scanner
async def websocket_counter_scan(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """Whether one sensor has wrong values or a sum that jumped, in all it recorded. Read-only."""
    if not recorder_ready(hass) or not counter_repair.schema_ok():
        connection.send_result(
            msg["id"], _versioned({"available": False, "busy": False, "items": [], "checked": 0})
        )
        return
    wanted = msg["statistic_id"]
    try:
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            found = await cached_query(
                hass,
                f"counter_scan:{wanted}",
                counter_repair.CACHE_SECONDS,
                lambda: counter_repair.scan_blocking(
                    hass, [wanted], counter_repair.SCAN_DAYS, counter_repair.MAX_SPAN, True
                ),
                refresh=msg["refresh"],
            )
    except Exception as err:
        connection.send_error(msg["id"], "counter_scan_failed", f"{type(err).__name__}: {err}")
        return
    if found.busy:
        result: dict[str, Any] = {"available": True, "busy": True, "items": [], "checked": 0}
    else:
        if not found.cached:
            # The list is about the last year; what is older shows only on the page of the sensor.
            recent = [
                {**i, "findings": [f for f in i["findings"] if not f.get("old")]}
                for i in found.raw["items"]
            ]
            scanner.sensor_watch.take_one(wanted, [i for i in recent if i["findings"]])
            scanner.sensor_watch.mark_seen(wanted)  # the person has this sensor open
        name = entity_about.full_name(hass, wanted) or wanted
        items = [scanner.sensor_watch.without_ignored(item) for item in found.raw["items"]]
        result = {
            "available": True,
            "busy": False,
            "items": [{**item, "name": name} for item in items if item["findings"]],
            "hidden": sum(item["hidden"] for item in items),
            "checked": found.raw["checked"],
            "cycles": found.raw["cycles"],
        }
    connection.send_result(msg["id"], _versioned(result))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/sensor_watch"})
@callback
@with_scanner
def websocket_sensor_watch(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """The last check of all sensors, a running one, the weekly switch and what is new. Read-only."""
    connection.send_result(msg["id"], _versioned(scanner.sensor_watch.public()))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/sensor_watch_do",
        vol.Required("action"): vol.In(("run", "stop", "seen", "on", "off", "ignore", "unignore")),
        vol.Optional("statistic_id", default=""): str,  # for ignore and unignore
    }
)
@callback
@with_scanner
def websocket_sensor_watch_do(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """Start or stop a check, note findings as seen or as no error, or flip the weekly switch."""
    if panel_session_only(hass, connection, msg):
        return
    watch, action = scanner.sensor_watch, msg["action"]
    if action == "run":
        watch.start()
    elif action == "stop":
        watch.stop()
    elif action == "seen":
        watch.mark_seen()
    elif action == "ignore":
        watch.ignore(msg["statistic_id"])
    elif action == "unignore":
        watch.unignore(msg["statistic_id"])
    else:
        watch.set_enabled(action == "on")
    connection.send_result(msg["id"], _versioned(watch.public()))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/storms",
        vol.Optional("window_days", default=1): vol.In(STORMS_WINDOWS),
        vol.Optional("refresh", default=False): bool,
    }
)
@websocket_api.async_response
@with_scanner
async def websocket_storms(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    scanner: InventoryScanner,
) -> None:
    """Recorder load per entity, integration and event type. Read-only; kept for ten minutes."""
    try:
        snapshot = await scanner.async_get_snapshot()
        async with asyncio.timeout(RELIABILITY_TIMEOUT):
            result = await storms(
                hass,
                snapshot,
                window_days=msg["window_days"],
                refresh=msg["refresh"],
                store=scanner.replies,
            )
    except Exception as err:
        connection.send_error(msg["id"], "storms_failed", f"{type(err).__name__}: {err}")
        return
    reply = mark_excluded(hass, dict(result))
    reply["keep_days"] = keep_days(hass)
    connection.send_result(msg["id"], _versioned(reply))


def keep_days(hass: HomeAssistant) -> int | None:
    """How many days the recorder keeps states; None without a recorder or with its purge off."""
    try:
        retention = recorder_retention(hass)
    except Exception:  # no recorder instance: the window stands as asked
        return None
    return retention["keep_days"] if retention["auto_purge"] is not False else None


def auto_purge(hass: HomeAssistant) -> bool | None:
    """Whether the recorder purges old data by itself; None when that is unknown."""
    try:
        return recorder_retention(hass)["auto_purge"]
    except Exception:  # no recorder instance
        return None


def async_register(hass: HomeAssistant) -> None:
    """Register the commands of this part."""
    websocket_api.async_register_command(hass, websocket_recorder_costs)
    websocket_api.async_register_command(hass, websocket_finding_chart)
    websocket_api.async_register_command(hass, websocket_reliability)
    websocket_api.async_register_command(hass, websocket_storms)
    websocket_api.async_register_command(hass, websocket_db_health)
    websocket_api.async_register_command(hass, websocket_statistics_last)
    websocket_api.async_register_command(hass, websocket_statistic_detail)
    websocket_api.async_register_command(hass, websocket_statistic_rows)
    websocket_api.async_register_command(hass, websocket_database_first)
    websocket_api.async_register_command(hass, websocket_entity_recorder)
    websocket_api.async_register_command(hass, websocket_entity_space)
    websocket_api.async_register_command(hass, websocket_entity_attributes)
    websocket_api.async_register_command(hass, websocket_counter_scan)
    websocket_api.async_register_command(hass, websocket_sensor_watch)
    websocket_api.async_register_command(hass, websocket_sensor_watch_do)
    websocket_api.async_register_command(hass, websocket_sensor_usage)
