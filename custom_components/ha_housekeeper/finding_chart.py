"""The chart beside an open finding: when it was down, how its runs went, or how its battery drained.

Only for the finding somebody looks at, and only for the entities that belong to it. The runs come from
Housekeeper's own daily numbers, the rest is read from the recorder. Without data there is no chart.
"""

from __future__ import annotations

import time
from datetime import UTC, date, datetime, timedelta
from typing import Any, Final

from homeassistant.core import HomeAssistant

from . import battery_trend
from .causes import counts
from .meter import recorder_ready
from .reliability import DAY, query_runs
from .run_health import WINDOW_DAYS
from .runs import ERROR, RUNS, run_key

OUTAGE_KINDS: Final = frozenset(
    {
        "config_entry.not_loaded",
        "config_entry.reauth",
        "device.down",
        "entity.state_unavailable",
    }
)
RUN_KINDS: Final = ("run_failing", "never_ok")
MEMBER_LIMIT: Final = 50  # entities of a device or an integration that are looked at
OUTAGE_DAYS: Final = 7
NONE: Final[dict[str, Any]] = {"kind": "none"}

Span = tuple[float, float]


def chart_kind(finding: dict[str, Any]) -> str:
    """Which chart a finding gets: ``battery``, ``outage``, ``runs`` or ``none``."""
    if (finding.get("battery_hint") or {}).get("entity_id"):
        return "battery"
    if finding["rule_id"] in OUTAGE_KINDS:
        return "outage"
    return "runs" if finding["rule_id"].partition(".")[2] in RUN_KINDS else "none"


def common_spans(members: list[list[Span]]) -> list[Span]:
    """The time in which every member was down at once."""
    if not members:
        return []
    common = sorted(members[0])
    for spans in members[1:]:
        common = [
            (max(a, c), min(b, d))
            for a, b in common
            for c, d in sorted(spans)
            if max(a, c) < min(b, d)
        ]
    return common


def _joined(spans: list[Span]) -> list[Span]:
    """Spans that touch or overlap as one."""
    result: list[Span] = []
    for start, end in sorted(spans):
        if result and start <= result[-1][1]:
            result[-1] = (result[-1][0], max(result[-1][1], end))
        else:
            result.append((start, end))
    return result


def down_spans(
    runs: dict[str, Any],
    members: dict[str, bool],
    before: dict[str, str],
    since: float | None,
    *,
    blank: bool = False,
) -> list[Span]:
    """When all ``members`` were down together; the value of each says whether it is down now.

    ``before`` holds the last state ahead of the window. Without one, an entity that is down is taken as down
    from when the finding came up: a restart writes a new row in the middle of a long outage, and an entity
    that is down writes none at all. One that works and has no row was never down.
    ``blank``: ``unknown`` counts as down as well.
    """
    start, end = runs["start"], runs["end"]
    states = ("unavailable", "unknown") if blank else ("unavailable",)
    found = max(start, since) if since is not None else None

    def spans(entity_id: str) -> list[Span]:
        own = list(runs["intervals"].get(entity_id, []))
        if blank:
            own += runs["blank"].get(entity_id, [])
        own = _joined(own)
        first = runs["seen"].get(entity_id)
        until = end if first is None else first
        begin: float | None = None
        if entity_id in before:
            begin = start if before[entity_id] in states else None
        elif first is None:
            begin = (start if found is None else found) if members[entity_id] else None
        elif own and own[0][0] <= first:
            begin = found
        return _joined([(begin, until), *own]) if begin is not None and begin < until else own

    return common_spans([spans(entity_id) for entity_id in members])


def _states_before(hass: HomeAssistant, entity_ids: list[str], start: float) -> dict[str, str]:
    """Blocking: the last recorded state of each entity ahead of ``start``."""
    from homeassistant.components.recorder.db_schema import States, StatesMeta
    from homeassistant.components.recorder.util import session_scope
    from sqlalchemy import and_, func, select

    with session_scope(hass=hass, read_only=True) as session:
        last = (
            select(States.metadata_id, func.max(States.last_updated_ts).label("ts"))
            .join(StatesMeta, States.metadata_id == StatesMeta.metadata_id)
            .where(StatesMeta.entity_id.in_(entity_ids), States.last_updated_ts < start)
            .group_by(States.metadata_id)
            .subquery()
        )
        rows = session.execute(
            select(StatesMeta.entity_id, States.state)
            .join(StatesMeta, States.metadata_id == StatesMeta.metadata_id)
            .join(
                last,
                and_(States.metadata_id == last.c.metadata_id, States.last_updated_ts == last.c.ts),
            )
        ).all()
    return {entity_id: str(state) for entity_id, state in rows}


def _read_outage(
    hass: HomeAssistant, entity_ids: list[str], start: float, end: float
) -> tuple[dict[str, Any], dict[str, str]]:
    """Blocking: the intervals of the window and the states ahead of it."""
    runs = query_runs(hass, start, end, only=entity_ids)
    return runs, _states_before(hass, entity_ids, start)


def run_days(
    items: dict[str, dict[str, Any]], key: str, today: date, changed: str | None
) -> list[dict[str, Any]]:
    """The runs of the last seven days; those before the last change of the automation were not judged."""
    days = (items.get(key) or {}).get("days") or {}
    result = []
    for back in range(WINDOW_DAYS - 1, -1, -1):
        day = (today - timedelta(days=back)).isoformat()
        tally = days.get(day, {}).get("c") if not changed or day > changed else None
        result.append(
            {
                "day": day,
                "runs": tally[RUNS] if tally else 0,
                "errors": tally[ERROR] if tally else 0,
            }
        )
    return result


def _members(finding: dict[str, Any], objects: list[dict[str, Any]]) -> dict[str, bool]:
    """The entities whose outage is the outage of the finding, and whether each is down now.

    As the finding itself is judged: what says nothing about its device (a button never pressed) is left out.
    """
    kind, object_id = finding["rule_id"].partition(".")[0], finding["object_id"]
    if kind == "entity":
        return {object_id: True}
    field = "device_id" if kind == "device" else "config_entry_id"
    found = sorted(
        (o["object_id"], o["status"] != "active")
        for o in objects
        if o["object_type"] == "entity" and o.get(field) == object_id and counts(o)
    )
    return dict(found[:MEMBER_LIMIT])


async def async_finding_chart(
    hass: HomeAssistant, scanner: Any, snapshot: dict[str, Any], finding_key: str
) -> dict[str, Any]:
    """The data of the chart for one finding of the last scan."""
    finding = next((f for f in snapshot["findings"] if f.get("key") == finding_key), None)
    kind = chart_kind(finding) if finding else "none"
    if finding is None or kind == "none":
        return NONE
    if kind == "runs":
        item = next(
            (
                o
                for o in snapshot["objects"]
                if o["object_id"] == finding["object_id"]
                and o["object_type"] in ("automation", "script")
            ),
            None,
        )
        if item is None:
            return NONE
        changed = (scanner.config_changes.changed_days() or {}).get(finding["object_id"])
        days = run_days(scanner.runs.items, run_key(item), datetime.now(UTC).date(), changed)
        return {"kind": "runs", "days": days} if any(d["runs"] for d in days) else NONE
    if not recorder_ready(hass):
        return NONE
    from homeassistant.components.recorder import get_instance

    recorder, now = get_instance(hass), time.time()
    if kind == "battery":
        entity_id = finding["battery_hint"]["entity_id"]
        series = await recorder.async_add_executor_job(
            battery_trend.read_series,
            hass,
            [entity_id],
            now - battery_trend.WINDOW_DAYS * DAY,
            now,
        )
        if len(series.get(entity_id, [])) > 1:
            return {
                "kind": "battery",
                "points": series[entity_id],
                "limit": scanner.low_battery_percent,
            }
        if finding["rule_id"] not in OUTAGE_KINDS:
            return NONE
    members = _members(finding, snapshot["objects"])
    if not members:
        return NONE
    runs, before = await recorder.async_add_executor_job(
        _read_outage, hass, list(members), now - OUTAGE_DAYS * DAY, now
    )
    since = finding.get("first_detected_at")
    spans = down_spans(
        runs,
        members,
        before,
        datetime.fromisoformat(since).timestamp() if since else None,
        blank=finding["rule_id"] == "device.down",
    )
    if not spans:
        return NONE
    return {"kind": "outage", "start": runs["start"], "end": runs["end"], "spans": spans}
