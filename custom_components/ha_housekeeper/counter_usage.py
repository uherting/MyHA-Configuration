"""What a sensor used per month, day and hour, and what a repair changes about it. Pure functions.

A counter's consumption in a period is the difference of its cumulated ``sum`` at both ends, the
same number the Energy dashboard shows. For a measurement the lowest and the highest value count.
Periods follow the time zone of Home Assistant.
"""

from __future__ import annotations

from datetime import datetime, timedelta, tzinfo
from typing import Any

HOUR = 3600
LEVELS = ("year", "month", "day")
FACT_GAPS = 3  # periods without values that are named, the latest ones
EFFECT_MONTHS = 3  # months shown for a repair that touches many of them, the largest change first


def _next_month(day: datetime) -> datetime:
    return day.replace(year=day.year + day.month // 12, month=day.month % 12 + 1)


def period(ts: float, level: str, tz: tzinfo) -> tuple[float, float]:
    """Start and end of the local year, month or day that holds ``ts``."""
    day = datetime.fromtimestamp(ts, tz).replace(hour=0, minute=0, second=0, microsecond=0, fold=0)
    if level == "year":
        start = day.replace(month=1, day=1)
        end = start.replace(year=start.year + 1)
    elif level == "month":
        start = day.replace(day=1)
        end = _next_month(start)
    else:
        start, end = day, day + timedelta(days=1)
    return start.timestamp(), end.timestamp()


def slots(ts: float, level: str, tz: tzinfo) -> list[tuple[float, float]]:
    """The months of a year, the days of a month or the hours of a day (23 or 25 at a clock change)."""
    start, end = period(ts, level, tz)
    below = {"year": "month", "month": "day"}.get(level)
    result = []
    at = start
    while at < end:
        stop = period(at, below, tz)[1] if below else at + HOUR
        result.append((at, stop))
        at = stop
    return result


def span(start: float, end: float, tz: tzinfo) -> list[tuple[float, float]]:
    """The whole months from the one that holds ``start`` to the one that holds ``end``."""
    at = period(start, "month", tz)[0]
    result = []
    while at <= end:
        stop = period(at, "month", tz)[1]
        result.append((at, stop))
        at = stop
    return result


def rewritten(rows: list[dict[str, Any]], block: dict[str, Any]) -> list[dict[str, Any]]:
    """The rows of one table as a repair leaves them (``tails`` first, then the rewritten rows)."""
    new = {
        row["id"]: dict(zip(block["cols"], row["new"], strict=True))
        for row in block.get("rows", [])
    }
    result = []
    for row in rows:
        item = dict(row)
        if item.get("sum") is not None:
            item["sum"] -= sum(
                t["offset"] for t in block.get("tails", []) if row["ts"] >= t["from"]
            )
        item.update(new.get(row["id"], {}))
        result.append(item)
    return result


def repaired(rows: list[dict[str, Any]], blocks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The rows after several repairs, each worked out from the rows as they are now."""
    result = [dict(row) for row in rows]
    for block in blocks:
        for item, old, new in zip(result, rows, rewritten(rows, block), strict=True):
            for key in ("state", "sum", "mean", "min", "max"):
                was, now = old.get(key), new.get(key)
                if was == now:
                    continue
                both = was is not None and now is not None and item[key] is not None
                item[key] = item[key] + now - was if both else now
    return result


def line(
    rows: list[dict[str, Any]],
    after: list[dict[str, Any]],
    start: float,
    end: float,
    hourly: bool,
    counter: bool,
    tz: tzinfo,
) -> list[list[float | None]]:
    """The points of the chart, as they are and as the repair leaves them.

    A counter: time, both sums since the start of the year ``start`` lies in, both readings. A day
    whose numbers change comes hour by hour, any other as one point. A measurement: start and end of
    the hour or day, then lowest, mean and highest value before and after.
    """
    if not counter:
        groups: dict[float, list[int]] = {}
        for i, row in enumerate(rows):
            if start <= row["ts"] < end and row.get("mean") is not None:
                at = row["ts"] if hourly else period(row["ts"], "day", tz)[0]
                groups.setdefault(at, []).append(i)
        result: list[list[float | None]] = []
        for at, found in groups.items():
            stop = at + HOUR if hourly else period(at, "day", tz)[1]
            values: list[float | None] = [at, stop]
            for source in (rows, after):
                part = [source[i] for i in found]
                low, high = extremes(part, start, end) or (None, None)
                means = [r["mean"] for r in part]
                values += [low, sum(means) / len(means), high]
            result.append(values)
        return result
    base = period(start, "year", tz)[0]
    zero = [0.0, 0.0]
    kept = [
        (a, b)
        for a, b in zip(rows, after, strict=True)
        if a["ts"] < end and a.get("sum") is not None and b.get("sum") is not None
    ]
    for a, b in kept:
        if a["ts"] < base:
            zero = [a["sum"], b["sum"]]
    days = [period(a["ts"], "day", tz)[0] for a, _ in kept]
    touched = set()
    last = zero
    for (a, b), day in zip(kept, days, strict=True):
        if _differs(a["sum"] - last[0], b["sum"] - last[1]) or _differs(a["state"], b["state"]):
            touched.add(day)
        last = [a["sum"], b["sum"]]
    points: list[list[float | None]] = []
    for i, ((a, b), day) in enumerate(zip(kept, days, strict=True)):
        values = [a["sum"] - zero[0], b["sum"] - zero[1], a["state"], b["state"]]
        if a["ts"] < start:
            points = [[start, *(values if a["ts"] >= base else [0.0, 0.0, *values[2:]])]]
        elif hourly or day in touched or i + 1 == len(kept) or days[i + 1] != day:
            points.append([min(a["ts"] + HOUR, end), *values])
    return points


def around(
    rows: list[dict[str, Any]], after: list[dict[str, Any]], start: float, counter: bool
) -> list[list[float | None]]:
    """The hours from ``start`` on, before and after a repair, for the table beside the chart.

    A counter: hour, both readings, both consumptions. A measurement: hour, then lowest, mean and
    highest value before and after.
    """
    result: list[list[float | None]] = []
    last: list[float] | None = None
    for a, b in zip(rows, after, strict=True):
        if counter:
            if a.get("sum") is None or b.get("sum") is None:
                continue
            rise = [a["sum"] - last[0], b["sum"] - last[1]] if last else [None, None]
            last = [a["sum"], b["sum"]]
            if a["ts"] >= start:
                result.append([a["ts"], a["state"], b["state"], *rise])
        elif a["ts"] >= start and a.get("mean") is not None:
            result.append([a["ts"], *(r[k] for r in (a, b) for k in ("min", "mean", "max"))])
    return result


def facts(rows: list[dict[str, Any]], counter: bool, tz: tzinfo) -> dict[str, Any]:
    """What is usual for a sensor, and the days without any value since its recording began."""
    key = "sum" if counter else "mean"
    ends: dict[float, dict[str, Any]] = {}
    for row in rows:
        if row.get(key) is not None:
            ends[period(row["ts"], "day", tz)[0]] = row
    gaps: list[list[float]] = []
    missing = 0
    days = list(ends)
    daily = []
    for day, following in zip(days, days[1:], strict=False):
        stop = period(day, "day", tz)[1]
        if following > stop:
            missing += round((following - stop) / 86400)
            gaps.append([stop, following])
        elif counter:
            daily.append(ends[following]["sum"] - ends[day]["sum"])
    usual = None
    if counter:
        recent = sorted(daily[-365:])
        usual = [recent[len(recent) // 2]] if recent else None
    elif ends:
        # One in a hundred hours stays out on either side: errors, and what is rare anyway.
        lows, highs = (
            sorted(r[k] if r.get(k) is not None else r["mean"] for r in rows if r[key] is not None)
            for k in ("min", "max")
        )
        usual = [lows[len(lows) // 100], highs[-1 - len(highs) // 100]]
    return {
        "usual": usual,
        "missing": missing,
        "gaps": gaps[-FACT_GAPS:],
        "more": len(gaps) > FACT_GAPS,
    }


def used(rows: list[dict[str, Any]], start: float, end: float) -> float | None:
    """Consumption between two times; None without a row in between. Nothing before counts as 0."""
    before: float = 0.0
    last: float | None = None
    for row in rows:
        if row.get("sum") is None:
            continue
        if row["ts"] < start:
            before = row["sum"]
        elif row["ts"] < end:
            last = row["sum"]
        else:
            break
    return None if last is None else last - before


def extremes(rows: list[dict[str, Any]], start: float, end: float) -> list[float] | None:
    """The lowest and the highest value of a measurement between two times."""
    inside = [r for r in rows if start <= r["ts"] < end and r.get("mean") is not None]
    if not inside:
        return None
    lows = [r["min"] if r.get("min") is not None else r["mean"] for r in inside]
    highs = [r["max"] if r.get("max") is not None else r["mean"] for r in inside]
    return [min(lows), max(highs)]


def _differs(a: float | None, b: float | None) -> bool:
    if a is None or b is None:
        return a is not b
    return abs(a - b) > max(1e-6, 1e-6 * max(abs(a), abs(b)))


def _entry(name: str, start: float, end: float, before: Any, after: Any) -> dict[str, Any]:
    return {"period": name, "start": start, "end": end, "before": before, "after": after}


def counter_effect(
    rows: list[dict[str, Any]], after: list[dict[str, Any]], tz: tzinfo, hours: bool = True
) -> list[dict[str, Any]]:
    """The consumption that changes: the hours themselves, their months and their years.

    ``rows`` and ``after`` are the same hourly rows before and after the repair, in order. ``hours``
    is off when several findings are repaired at once: the hours in between would mean nothing.
    """
    touched: list[float] = []
    old = new = 0.0
    for a, b in zip(rows, after, strict=True):
        if a.get("sum") is None or b.get("sum") is None:
            continue
        if _differs(a["sum"] - old, b["sum"] - new):
            touched.append(a["ts"])
        old, new = a["sum"], b["sum"]
    if not touched:
        return []

    def entries(name: str) -> list[dict[str, Any]]:
        found = []
        for start, end in sorted({period(ts, name, tz) for ts in touched}):
            was, now = used(rows, start, end), used(after, start, end)
            if _differs(was, now):
                found.append(_entry(name, start, end, was, now))
        return found

    months = sorted(entries("month"), key=lambda e: -abs(e["before"] - e["after"]))[:EFFECT_MONTHS]
    first, last = touched[0], touched[-1] + HOUR
    span = [_entry("range", first, last, used(rows, first, last), used(after, first, last))]
    return [
        *(span if hours else []),
        *sorted(months, key=lambda e: e["start"]),
        *entries("year")[:EFFECT_MONTHS],
    ]


def measurement_effect(
    rows: list[dict[str, Any]],
    after: list[dict[str, Any]],
    start: float,
    end: float,
    tz: tzinfo,
) -> list[dict[str, Any]]:
    """The highest and lowest value of the days a repair touches, where it changes."""
    first, last = period(start, "day", tz)[0], period(end, "day", tz)[1]
    was, now = extremes(rows, first, last), extremes(after, first, last)
    if was is None or now is None:
        return []
    return [
        _entry(name, first, last, was[i], now[i])
        for i, name in ((1, "max"), (0, "min"))
        if _differs(was[i], now[i])
    ]


def impact(entry: dict[str, Any] | None) -> float:
    """How much of the shown value is wrong, from 0 to 1, so findings of any unit can be compared."""
    if not entry or entry["before"] is None or entry["after"] is None:
        return 0.0
    top = max(abs(entry["before"]), abs(entry["after"]))
    return min(1.0, abs(entry["before"] - entry["after"]) / top) if top else 0.0
