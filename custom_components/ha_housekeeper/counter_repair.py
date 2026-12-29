"""Counter glitches: find a short wrong reading of a meter and repair what it left in the recorder.

A counter (``total`` or ``total_increasing``) must never fall. When a sensor reports a wrong value
for a while, Home Assistant treats a drop of more than 10 % as a reset: the value that comes back
is then counted as new consumption, and the cumulated ``sum`` carries that error from then on.

The repair touches the three recorder tables that hold the reading:

* ``states``: the raw values (the history graph). Only values outside the good range are replaced.
* ``statistics_short_term``: the 5-minute rows (the more-info graph).
* ``statistics``: the hourly rows (dashboards, Energy).

In the two statistics tables the ``state`` of the wrong rows is replaced and the ``sum`` is rebuilt:
rows between the last good row ``b`` and the first good row ``e`` get ``sum_b + (state - state_b)``,
every row from ``e`` on loses the offset ``(sum_e - sum_b) - (state_e - state_b)``, which is exactly
what the glitch added (zero for a ``total`` sensor, whose sum simply follows the readings).

A jump is the other trace of the same mistake: the hourly readings are fine, but the ``sum`` rose by
the whole reading, because Home Assistant took a gap or a very short zero for a reset. It is found
from the two columns together (``find_sum_jumps``) and repaired as a range.

The functions up to ``build_changes`` are pure; the ones below read and write the recorder. The
write runs as a recorder task, so it is serialised with the recorder's own compile and writes.
"""

from __future__ import annotations

import hashlib
import json
from bisect import bisect_left, bisect_right
from collections.abc import Callable, Sequence
from datetime import tzinfo
from functools import partial
from typing import Any, cast

from homeassistant.core import HomeAssistant

from . import counter_usage

MAX_SPAN = 48 * 3600  # seconds; a wrong reading that lasts longer is treated as a real change
MIN_DEPTH = 0.001  # relative to the level; smaller wobble is noise, not a glitch
MAX_ROWS = 5000  # rows one repair may rewrite; more is refused, never cut
SCAN_DAYS = 365
RULES = 3  # raised when the search finds something else: a kept result of older rules is dropped
CACHE_SECONDS = 300
MODES = ("hold", "interpolate")
RANGE_MODES = ("hold", "interpolate", "fixed")
RANGE_MAX_SPAN = 31 * 86400  # seconds; a longer range is refused
RANGE_LOOKBACK = 7 * 86400  # rows loaded before the range, to find the good reading in front of it
SLOT = {"short_term": 300, "long_term": 3600}
REF = {"short_term": 0, "long_term": 3300}  # where in its slot a row's state was last read
PREVIEW_POINTS = 120
AROUND_HOURS = 24  # hours in the table of one finding
USUAL_DAYS = 15  # days on both sides of an outlier that say what is usual there
SPIKE_FENCE = 3.0  # spreads beyond the 5 % / 95 % readings; a spike lies outside everything normal
SPIKE_MIN_POINTS = 30
SPIKE_USUAL = 3  # a load that leaves its band more often than this does so by itself (a washer)
# Readings that move slowly, and how far from the usual one must be at least. Only these are looked
# through for spikes: a power, a data rate or a brightness leaps by itself.
STEADY_UNITS = {"°C": 10.0, "K": 10.0, "°F": 18.0, "hPa": 50.0, "mbar": 50.0, "inHg": 1.5}
# What a common probe reports when it fails; an error however often it comes, unlike a sauna.
FAULT_READINGS = {
    "°C": (85.0, -127.0, 0.0),
    "°F": (185.0, -196.6, 32.0),
    "hPa": (0.0,),
    "mbar": (0.0,),
    "inHg": (0.0,),
}
FAULT_BRIEF = 0.1  # one reading in its row: the mean stays this close to the normal side
CYCLE_MIN_RUNS = 3  # this many "glitches" that all start near zero are a counter that resets
CYCLE_LEVEL = 0.05  # near zero: below this share of the highest reading in the glitches
JUMP_TOLERANCE = 0.1  # how far the surplus may be from a multiple of the reading before it
JUMP_BACK = 3  # rows in which Home Assistant may take a jump back by itself
RESTART_LEVEL = 0.01  # at zero: below this share of the highest reading in between
UP_DOWN_USUAL = 3  # a sum that follows the reading down more often than this belongs to no meter
JUMP_LEVEL = 0.01  # a jump below this share of the highest reading is not worth a finding
JUMP_CYCLE = 3  # this many falls of the reading are a counter that resets on schedule
JUMP_SURE = 7 * 86400  # a counter that never fell for this long does not reset on schedule
EFFECT_FINDINGS = 50  # findings of one sensor whose effect is worked out
CYCLE_STEP = 0.5  # a sensor error regains at least this share of its fall in one step
CYCLE_FALLS = 0.1  # share of falling rows above which the readings are no rising counter at all
EPS = 1e-9


def tolerance(lo: float, hi: float) -> float:
    return max(EPS, 1e-6 * max(abs(lo), abs(hi)))


def fmt(value: float) -> str:
    return format(value, ".12g")


# -- finding ---------------------------------------------------------------------------------


def _non_decreasing(values: list[float]) -> set[int]:
    """Indices of one longest non-decreasing subsequence (the readings that can be trusted)."""
    tails: list[float] = []
    tail_index: list[int] = []
    prev = [-1] * len(values)
    for i, value in enumerate(values):
        k = bisect_right(tails, value)
        if k == len(tails):
            tails.append(value)
            tail_index.append(i)
        else:
            tails[k] = value
            tail_index[k] = i
        prev[i] = tail_index[k - 1] if k else -1
    good: set[int] = set()
    i = tail_index[-1] if tail_index else -1
    while i != -1:
        good.add(i)
        i = prev[i]
    return good


def find_runs(
    points: list[tuple[float, float]], max_span: float = MAX_SPAN, min_depth: float = MIN_DEPTH
) -> list[dict[str, Any]]:
    """Runs of readings that break the order and come back: bounded by good readings on both sides.

    A reading that stays low (a reset, a replaced meter) is never a run: it is longer than
    ``max_span``, or the series simply ends in it.
    """
    if len(points) < 3:
        return []
    good = _non_decreasing([value for _, value in points])
    runs: list[dict[str, Any]] = []
    i = 0
    while i < len(points):
        if i in good:
            i += 1
            continue
        j = i
        while j + 1 < len(points) and j + 1 not in good:
            j += 1
        if i > 0 and j + 1 < len(points) and points[j + 1][0] - points[i - 1][0] <= max_span:
            gb, ga = points[i - 1][1], points[j + 1][1]
            tol = tolerance(gb, ga)
            bad = [v for _, v in points[i : j + 1] if v < gb - tol or v > ga + tol]
            depth = max([gb - min(bad, default=gb), max(bad, default=ga) - ga, 0.0])
            if bad and depth > max(min_depth * max(abs(gb), abs(ga)), EPS):
                outside = [t for t, v in points[i : j + 1] if v < gb - tol or v > ga + tol]
                runs.append(
                    {
                        "b_ts": points[i - 1][0],
                        "a_ts": points[j + 1][0],
                        "gb": gb,
                        "ga": ga,
                        "first": outside[0],
                        "last": outside[-1],
                        "low": min(bad),
                        "high": max(bad),
                        "count": len(bad),
                    }
                )
        i = j + 1
    return runs


def ref_points(rows: list[dict[str, Any]], table: str) -> list[tuple[float, float]]:
    return [(row["ts"] + REF[table], row["state"]) for row in rows if row.get("state") is not None]


def merge_runs(by_table: dict[str, list[dict[str, Any]]]) -> list[dict[str, Any]]:
    """Runs of every table that overlap in time become one finding."""
    runs = sorted(
        ((table, run) for table, found in by_table.items() for run in found),
        key=lambda item: item[1]["b_ts"],
    )
    findings: list[dict[str, Any]] = []
    for table, run in runs:
        current = findings[-1] if findings else None
        if current is None or run["b_ts"] > current["end"]:
            findings.append(
                {
                    "start": run["b_ts"],
                    "end": run["a_ts"],
                    "lo": run["gb"],
                    "hi": run["ga"],
                    "bad_first": run["first"],
                    "bad_last": run["last"],
                    "low": run["low"],
                    "high": run["high"],
                    "count": {table: run["count"]},
                    "bracket": (run["b_ts"], run["gb"], run["a_ts"], run["ga"]),
                }
            )
            continue
        current["end"] = max(current["end"], run["a_ts"])
        current["lo"] = min(current["lo"], run["gb"])
        current["hi"] = max(current["hi"], run["ga"])
        current["bad_first"] = min(current["bad_first"], run["first"])
        current["bad_last"] = max(current["bad_last"], run["last"])
        current["low"] = min(current["low"], run["low"])
        current["high"] = max(current["high"], run["high"])
        current["count"][table] = current["count"].get(table, 0) + run["count"]
        narrowest = current["bracket"]
        if run["a_ts"] - run["b_ts"] < narrowest[2] - narrowest[0]:
            current["bracket"] = (run["b_ts"], run["gb"], run["a_ts"], run["ga"])
    for finding in findings:
        finding["bracket"] = list(finding["bracket"])
    return findings


def is_cycle(runs: list[dict[str, Any]]) -> bool:
    """A counter that falls back to about zero again and again (a daily meter) has no glitches.

    Every cycle looks like a run: good low reading, readings that rise above it, the next
    cycle's low reading. A real glitch sits on a high level, so it never passes this.
    """
    if len(runs) < CYCLE_MIN_RUNS:
        return False
    top = max(run["high"] for run in runs)
    return top > 0 and all(max(run["gb"], run["ga"]) <= CYCLE_LEVEL * top for run in runs)


def resets_often(points: list[tuple[float, float]], max_span: float = MAX_SPAN) -> bool:
    """A daily or hourly meter: it falls again and again and climbs back up step by step.

    A sensor error comes back in one step, close to where it was. So a fall counts as a reset when
    the old level is reached within ``max_span`` without such a step, or not before the next fall. A
    reading that falls in every tenth row (an hourly meter) is no meter with a few errors either. A
    monthly meter does not count: its resets never look like a short error.
    """
    falls = resets = 0
    for i in range(1, len(points)):
        level, low = points[i - 1][1], points[i][1]
        if not low < 0.9 * level:
            continue
        falls += 1
        if resets >= CYCLE_MIN_RUNS:
            continue
        step, again, back = 0.0, False, False
        for j in range(i + 1, len(points)):
            if points[j][0] - points[i - 1][0] > max_span:
                break
            step = max(step, points[j][1] - points[j - 1][1])
            again = again or points[j][1] < 0.9 * points[j - 1][1]
            if points[j][1] >= level - tolerance(level, low):
                back = True
                break
        if step < CYCLE_STEP * (level - low) and (back or again):
            resets += 1
    return resets >= CYCLE_MIN_RUNS or (
        falls >= CYCLE_MIN_RUNS and falls > CYCLE_FALLS * len(points)
    )


def is_restart(points: list[tuple[float, float]], run: dict[str, Any]) -> bool:
    """The counter began again at zero, as after a restart of its device; no reading was wrong.

    Either it was at zero before and after, or it climbed step by step: a sensor error leaves the
    true level, or comes back to it, in one step.
    """
    level = RESTART_LEVEL * run["high"]
    if run["gb"] <= level and run["ga"] <= level:
        return True
    first = bisect_left(points, run["b_ts"], key=lambda p: p[0])
    last = bisect_right(points, run["a_ts"], key=lambda p: p[0])
    inside = [v for _, v in points[first:last]]
    step = max(b - a for a, b in zip(inside[:-1], inside[1:], strict=True))
    away = max(run["high"] - run["ga"], run["gb"] - run["low"])
    return step < CYCLE_STEP * away


def without_up_and_down(
    runs: list[dict[str, Any]], rows: list[dict[str, Any]], table: str, unitless: bool
) -> list[dict[str, Any]]:
    """The runs without those of a number that goes up and down, such as how many lamps there are.

    Home Assistant lets the ``sum`` of such a sensor follow it down, so nothing is counted wrong.
    A meter may do that once in a while; a number without a unit, or one that does it often, is none.
    """
    by_ts = {row["ts"] + REF[table]: row for row in rows}

    def follows(run: dict[str, Any]) -> bool:
        b, e = by_ts[run["b_ts"]], by_ts[run["a_ts"]]
        if b.get("sum") is None or e.get("sum") is None:
            return False
        off = (e["sum"] - b["sum"]) - (run["ga"] - run["gb"])
        return bool(abs(off) <= tolerance(b["sum"], e["sum"]) + tolerance(run["gb"], run["ga"]))

    wrong = [run for run in runs if not follows(run)]
    return wrong if unitless or len(runs) - len(wrong) > UP_DOWN_USUAL else runs


def analyse_cycle(
    short_rows: list[dict[str, Any]],
    long_rows: list[dict[str, Any]],
    max_span: float = MAX_SPAN,
    *,
    unitless: bool = False,
) -> tuple[list[dict[str, Any]], bool]:
    """Findings of one counter and whether it is a resetting one (then it has no findings)."""
    points = {
        "short_term": ref_points(short_rows, "short_term"),
        "long_term": ref_points(long_rows, "long_term"),
    }
    runs = {table: find_runs(found, max_span) for table, found in points.items()}
    if any(is_cycle(runs[t]) or (runs[t] and resets_often(points[t], max_span)) for t in points):
        return [], True
    for table, rows in (("short_term", short_rows), ("long_term", long_rows)):
        real = [run for run in runs[table] if not is_restart(points[table], run)]
        runs[table] = without_up_and_down(real, rows, table, unitless)
    return merge_runs(runs), False


def analyse(
    short_rows: list[dict[str, Any]],
    long_rows: list[dict[str, Any]],
    max_span: float = MAX_SPAN,
) -> list[dict[str, Any]]:
    """Findings of one counter from its 5-minute and hourly rows (``ts``, ``state``, ``sum``)."""
    return analyse_cycle(short_rows, long_rows, max_span)[0]


def find_spikes(
    points: list[tuple[float, float]], max_span: float = MAX_SPAN, apart: float = 0.0
) -> list[dict[str, Any]]:
    """Runs of a measurement far outside everything the sensor normally reports, that come back.

    The band is the range between the 5 % and the 95 % reading, widened by three times
    its width on both sides and by ``apart`` at least, so a value inside what the sensor does now and then (a pulse of a power
    sensor, rain) is never a spike. Like for counters, a run needs a reading inside the band on
    both sides and must be over within ``max_span``; one that stays out (a defect, a new unit) is
    left alone. A constant series has no band and is skipped.
    """
    if len(points) < SPIKE_MIN_POINTS:
        return []
    values = sorted(v for _, v in points)
    last = len(values) - 1
    q_low, q_high = values[round(0.05 * last)], values[round(0.95 * last)]
    spread = q_high - q_low
    if spread <= EPS:
        return []
    room = max(SPIKE_FENCE * spread, apart)
    low, high = q_low - room, q_high + room
    return _runs_of(points, [not low <= v <= high for _, v in points], max_span)


def _runs_of(
    points: list[tuple[float, float]], out: list[bool], max_span: float
) -> list[dict[str, Any]]:
    """The stretches marked in ``out`` that have a reading on both sides and end in time."""
    runs: list[dict[str, Any]] = []
    i = 0
    while i < len(points):
        if not out[i]:
            i += 1
            continue
        j = i
        while j + 1 < len(points) and out[j + 1]:
            j += 1
        if i > 0 and j + 1 < len(points) and points[j + 1][0] - points[i - 1][0] <= max_span:
            bad = [v for _, v in points[i : j + 1]]
            runs.append(
                {
                    "b_ts": points[i - 1][0],
                    "a_ts": points[j + 1][0],
                    "gb": points[i - 1][1],
                    "ga": points[j + 1][1],
                    "first": points[i][0],
                    "last": points[j][0],
                    "low": min(bad),
                    "high": max(bad),
                    "count": len(bad),
                }
            )
        i = j + 1
    return runs


def find_sum_jumps(
    rows: list[dict[str, Any]], findings: Sequence[dict[str, Any]] = ()
) -> list[dict[str, Any]]:
    """Hours in which the ``sum`` rose by the whole reading although the reading hardly moved.

    That is what a reset leaves that never happened. ``findings`` are the dips of the same counter:
    their hours are left to them. A counter that falls again and again resets on schedule (a daily
    meter), and there the same trace is right, so it has no jumps. The last row is never a jump: a
    repair needs a good hour after it.
    """
    ordered = [r for r in rows if r.get("state") is not None and r.get("sum") is not None]
    if len(ordered) < 3:
        return []
    top = max(row["state"] for row in ordered)
    ref = REF["long_term"]
    falls = 0
    dips = sorted(findings, key=lambda f: f["start"])  # none overlaps the next
    starts = [f["start"] for f in dips]
    jumps: list[dict[str, Any]] = []
    for i, (b, e) in enumerate(zip(ordered[:-1], ordered[1:], strict=True), 2):
        dip = bisect_left(starts, e["ts"] + ref) - 1
        if dip >= 0 and b["ts"] + ref < dips[dip]["end"]:
            continue
        right = e["state"] - b["state"]
        if right < -tolerance(b["state"], e["state"]):
            falls += (
                e["state"] < 0.9 * b["state"]
            )  # Home Assistant takes no smaller fall for a reset
            continue
        counted = e["sum"] - b["sum"]
        extra = counted - right
        if b["state"] <= JUMP_LEVEL * top or extra <= 0 or e is ordered[-1]:
            continue
        times = round(extra / b["state"])
        if times < 1 or abs(extra - times * b["state"]) > JUMP_TOLERANCE * b["state"]:
            continue
        if any(
            abs((n["sum"] - b["sum"]) - (n["state"] - b["state"])) <= JUMP_TOLERANCE * extra
            for n in ordered[i : i + JUMP_BACK]
        ):
            continue  # Home Assistant took it back itself: the day and the month are right
        end = e["ts"] + SLOT["long_term"]
        gap = b["ts"] + SLOT["long_term"]
        jumps.append(
            {
                "bad_first": e["ts"],
                "bad_last": end - 1,
                "good_before": b["state"],
                "good_after": e["state"],
                "counted": counted,
                "right": right,
                "gap": max(0, round((e["ts"] - gap) / SLOT["long_term"])),
                # The hours without values belong to it: a wrong raw value may lie in there.
                "suggest": {
                    "from": gap if end - gap <= RANGE_MAX_SPAN else e["ts"],
                    "to": end - 1,
                },
            }
        )
    span = ordered[-1]["ts"] - ordered[0]["ts"]
    often = len(jumps) > CYCLE_FALLS * len(ordered)  # an hourly meter under a constant load
    if falls >= JUMP_CYCLE or (len(jumps) >= JUMP_CYCLE and (falls or often or span < JUMP_SURE)):
        return []
    return jumps


def suggest_range(finding: dict[str, Any]) -> dict[str, float]:
    """The period to clean for a finding: whole rows of the coarsest table that saw it."""
    pad = SLOT["long_term"] / 2 if "long_term" in finding["count"] else SLOT["short_term"] / 2
    return {"from": finding["bad_first"] - pad, "to": finding["bad_last"] + pad - 1}


# -- changes ---------------------------------------------------------------------------------


def fixed_value(finding: dict[str, Any], ts: float, mode: str) -> float:
    if mode == "fixed":
        return finding["fixed"]
    b_ts, gb, a_ts, ga = finding["bracket"]
    if mode == "interpolate" and a_ts > b_ts:
        share = min(1.0, max(0.0, (ts - b_ts) / (a_ts - b_ts)))
        return gb + (ga - gb) * share
    return gb


def _is_good(finding: dict[str, Any], value: float) -> bool:
    tol = tolerance(finding["lo"], finding["hi"])
    return finding["lo"] - tol <= value <= finding["hi"] + tol


def stats_changes(
    rows: list[dict[str, Any]],
    table: str,
    findings: list[dict[str, Any]],
    mode: str,
    carried: dict[int, float] | None = None,
) -> dict[str, Any]:
    """New ``state``/``sum`` for the wrong rows of one statistics table, and the sum offsets.

    ``skipped`` lists the findings this table cannot repair on its own (no good row before or after
    in its retention); the other tables are still repaired.

    ``carried`` holds the offsets the hourly table found, by finding. The 5-minute table has no good
    row before an old finding, so it cannot work out the offset itself, but its sums must drop by the
    same amount: Home Assistant builds the next hourly sum from the last 5-minute sum, so left alone
    the offset would come back in the hour of the repair.
    """
    ref = REF[table]
    ordered = sorted(rows, key=lambda row: row["ts"])
    times = [row["ts"] + ref for row in ordered]
    new: dict[int, dict[str, Any]] = {}
    tails: list[dict[str, Any]] = []
    skipped: list[dict[str, Any]] = []
    shift = 0.0  # what the earlier findings already take off every later row
    for index, finding in enumerate(findings):
        first = bisect_left(times, finding["bad_first"])
        last = bisect_right(times, finding["bad_last"])
        b = ordered[first - 1] if first else None
        e = ordered[last] if last < len(ordered) else None
        reason = None
        if b is None or e is None:
            reason = "no_before" if b is None else "no_after"
        elif b.get("state") is None or e.get("state") is None:
            reason = "no_state"
        elif b.get("sum") is None or e.get("sum") is None:
            reason = "no_sum"
        elif b["state"] > e["state"] + tolerance(b["state"], e["state"]):
            reason = "bracket_not_good"
        if reason:
            offset = (carried or {}).get(index)
            start = next((r for r in ordered[last:] if r.get("sum") is not None), None)
            if reason != "no_before" or offset is None or start is None:
                skipped.append({"finding": index, "reason": reason})
                continue
            tails.append(
                {"from": start["ts"], "offset": offset, "probe": start["id"], "finding": index}
            )
            shift += offset
            continue
        if b is None or e is None:  # told apart by ``reason`` above
            continue
        for row, ts in zip(ordered[first:last], times[first:last], strict=True):
            if row.get("state") is None:
                continue
            state = row["state"]
            tol = tolerance(b["state"], e["state"])
            if not (b["state"] - tol <= state <= e["state"] + tol):
                state = min(max(fixed_value(finding, ts, mode), b["state"]), e["state"])
            total = (b["sum"] - shift) + (state - b["state"])
            new[row["id"]] = {"state": state, "sum": total}
        offset = (e["sum"] - b["sum"]) - (e["state"] - b["state"])
        if abs(offset) > tolerance(b["sum"], e["sum"]):
            tails.append({"from": e["ts"], "offset": offset, "probe": e["id"], "finding": index})
            shift += offset
    by_id = {row["id"]: row for row in rows}
    changed = [
        {
            "id": row_id,
            "old": [by_id[row_id].get("state"), by_id[row_id].get("sum")],
            "new": [values["state"], values["sum"]],
        }
        for row_id, values in new.items()
        if by_id[row_id].get("state") != values["state"]
        or abs((by_id[row_id].get("sum") or 0.0) - values["sum"]) > EPS
    ]
    return {"cols": ["state", "sum"], "rows": changed, "tails": tails, "skipped": skipped}


def state_changes(
    rows: list[dict[str, Any]], findings: list[dict[str, Any]], mode: str
) -> list[dict[str, Any]]:
    """The raw state rows inside a finding whose value lies outside the good range."""
    changed = []
    starts = [finding["start"] for finding in findings]  # in order of time, none overlaps the next
    for row in rows:
        index = bisect_left(starts, row["ts"]) - 1
        if index < 0 or row["ts"] >= findings[index]["end"]:
            continue
        finding = findings[index]
        try:
            value = float(row["state"])
        except (TypeError, ValueError):
            continue
        if not _is_good(finding, value):
            changed.append(
                {
                    "id": row["id"],
                    "old": row["state"],
                    "new": fmt(fixed_value(finding, row["ts"], mode)),
                }
            )
    return changed


def build_changes(
    findings: list[dict[str, Any]],
    short_rows: list[dict[str, Any]],
    long_rows: list[dict[str, Any]],
    state_rows: list[dict[str, Any]],
    mode: str,
) -> dict[str, Any]:
    hourly = stats_changes(long_rows, "long_term", findings, mode)
    carried = {tail["finding"]: tail["offset"] for tail in hourly["tails"]}
    changes: dict[str, Any] = {
        "states": state_changes(state_rows, findings, mode),
        "short_term": stats_changes(short_rows, "short_term", findings, mode, carried),
        "long_term": hourly,
    }
    changes["counts"] = {
        "states": len(changes["states"]),
        "short_term": len(changes["short_term"]["rows"]),
        "long_term": len(changes["long_term"]["rows"]),
        "tail_short_term": _tail_rows(short_rows, changes["short_term"]["tails"]),
        "tail_long_term": _tail_rows(long_rows, changes["long_term"]["tails"]),
    }
    return changes


def _tail_rows(rows: list[dict[str, Any]], tails: list[dict[str, Any]]) -> int:
    if not tails:
        return 0
    first = min(tail["from"] for tail in tails)
    return sum(1 for row in rows if row["ts"] >= first and row.get("sum") is not None)


def reading_changes(changes: dict[str, Any]) -> bool:
    """Whether a repair replaces readings, or only recalculates the sum."""
    return bool(changes["states"]) or any(
        not _same(old, new)
        for table in ("short_term", "long_term")
        for row in changes[table]["rows"]
        for name, old, new in zip(changes[table]["cols"], row["old"], row["new"], strict=True)
        if name != "sum"
    )


def fingerprint(findings: list[dict[str, Any]], counts: dict[str, int], mode: str) -> str:
    """Changes when the data under the preview changed.

    The ``tail_*`` counts are left out: a running counter gets a new row every few minutes, and
    the backup before a plan takes minutes, so they would differ almost every time. The tail is
    read afresh when the plan writes, and it is shifted as a whole, so a longer tail is harmless.
    """
    counts = {name: value for name, value in counts.items() if not name.startswith("tail_")}
    shape = [
        [
            round(f["start"]),
            round(f["end"]),
            round(f["lo"], 6),
            round(f["hi"], 6),
            round(f["low"], 6),
            round(f["high"], 6),
        ]
        for f in findings
    ]
    text = json.dumps([shape, sorted(counts.items()), mode], sort_keys=True)
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def preview_series(
    finding: dict[str, Any],
    short_rows: list[dict[str, Any]],
    long_rows: list[dict[str, Any]],
    mode: str,
) -> list[list[float]]:
    """``[ts, original, repaired]`` around one finding from the finest table that covers it."""
    for table, rows in (("short_term", short_rows), ("long_term", long_rows)):
        ref = REF[table]
        span = SLOT[table] * 2
        first = bisect_left(rows, finding["start"] - span - ref, key=lambda r: r["ts"])
        last = bisect_right(rows, finding["end"] + span - ref, key=lambda r: r["ts"])
        window = [r for r in rows[first:last] if r.get("state") is not None]
        if len(window) >= 3:
            step = max(1, len(window) // PREVIEW_POINTS)
            return [
                [
                    r["ts"] + ref,
                    r["state"],
                    r["state"]
                    if _is_good(finding, r["state"])
                    else fixed_value(finding, r["ts"] + ref, mode),
                ]
                for r in window[::step]
            ]
    return []


def public_finding(finding: dict[str, Any]) -> dict[str, Any]:
    return {
        "start": finding["start"],
        "end": finding["end"],
        "bad_first": finding["bad_first"],
        "bad_last": finding["bad_last"],
        "low": finding["low"],
        "high": finding["high"],
        "good_before": finding["lo"],
        "good_after": finding["hi"],
        "rows": finding["count"],
    }


# -- a range the person picked ---------------------------------------------------------------


def range_bracket(
    sources: list[list[tuple[float, float]]], start: float, end: float
) -> list[float] | None:
    """The last good reading before and the first after the range, from the finest source with both."""
    for points in sources:
        before = [p for p in points if p[0] < start]
        after = [p for p in points if p[0] > end]
        if before and after:
            return [before[-1][0], before[-1][1], after[0][0], after[0][1]]
    return None


def _same_all(old: Sequence[float | None], new: Sequence[float | None]) -> bool:
    return all(
        (a is None and b is None)
        or (a is not None and b is not None and abs(a - b) <= max(1e-9, 1e-9 * max(abs(a), abs(b))))
        for a, b in zip(old, new, strict=True)
    )


def measurement_changes(
    short_rows: list[dict[str, Any]],
    long_rows: list[dict[str, Any]],
    state_rows: list[dict[str, Any]],
    finding: dict[str, Any],
    mode: str,
) -> dict[str, Any]:
    """Replace the readings of a measurement inside the range.

    The 5-minute rows get the replacement value. An hourly row is rebuilt from its (corrected)
    5-minute rows; where those are gone it gets the replacement value instead and is counted as an
    estimate, because its mean, minimum and maximum cannot be recomputed.
    """
    start, end = finding["bad_first"], finding["bad_last"]
    cols = ["mean", "min", "max"]
    new_short: dict[int, list[float | None]] = {}
    short_block: list[dict[str, Any]] = []
    for row in short_rows:
        if row["ts"] + SLOT["short_term"] <= start or row["ts"] > end or row.get("mean") is None:
            continue
        value = fixed_value(finding, row["ts"] + SLOT["short_term"] / 2, mode)
        new_short[row["id"]] = [value, value, value]
        old = [row["mean"], row["min"], row["max"]]
        if not _same_all(old, new_short[row["id"]]):
            short_block.append({"id": row["id"], "old": old, "new": new_short[row["id"]]})
    current: dict[int, list[float | None]] = {
        row["id"]: new_short.get(row["id"], [row["mean"], row["min"], row["max"]])
        for row in short_rows
    }
    hours: dict[float, list[list[float | None]]] = {}
    for row in short_rows:
        if current[row["id"]][0] is not None:
            hours.setdefault(row["ts"] // SLOT["long_term"], []).append(current[row["id"]])
    long_block: list[dict[str, Any]] = []
    estimated = 0
    for row in long_rows:
        if row["ts"] + SLOT["long_term"] <= start or row["ts"] > end or row.get("mean") is None:
            continue
        inside = hours.get(row["ts"] // SLOT["long_term"], [])
        if len(inside) >= SLOT["long_term"] // SLOT["short_term"] - 2:
            means = cast(list[float], [v[0] for v in inside])
            lows = cast(list[float], [v[1] for v in inside if v[1] is not None])
            highs = cast(list[float], [v[2] for v in inside if v[2] is not None])
            new = [sum(means) / len(means), min(lows or means), max(highs or means)]
        else:
            value = fixed_value(finding, row["ts"] + SLOT["long_term"] / 2, mode)
            new = [value, value, value]
            estimated += 1
        old = [row["mean"], row["min"], row["max"]]
        if not _same_all(old, new):
            long_block.append({"id": row["id"], "old": old, "new": new})
    states = []
    for row in state_rows:
        try:
            number = float(row["state"])
        except (TypeError, ValueError):
            continue
        value = fixed_value(finding, row["ts"], mode)
        if abs(number - value) > max(1e-9, 1e-9 * abs(number)):
            states.append({"id": row["id"], "old": row["state"], "new": fmt(value)})
    block = {"cols": cols, "tails": [], "skipped": []}
    changes = {
        "states": states,
        "short_term": {**block, "rows": short_block},
        "long_term": {**block, "rows": long_block},
    }
    changes["counts"] = {
        "states": len(states),
        "short_term": len(short_block),
        "long_term": len(long_block),
        "tail_short_term": 0,
        "tail_long_term": 0,
        "estimated_long_term": estimated,
    }
    return changes


def range_detail(
    changes: dict[str, Any],
    state_rows: list[dict[str, Any]],
    short_rows: list[dict[str, Any]],
    long_rows: list[dict[str, Any]],
    limit: int = 60,
) -> dict[str, Any]:
    """The first rows of every table with the time, the old and the new value."""
    times = {
        "states": {r["id"]: r["ts"] for r in state_rows},
        "short_term": {r["id"]: r["ts"] for r in short_rows},
        "long_term": {r["id"]: r["ts"] for r in long_rows},
    }
    detail: dict[str, Any] = {
        "states": [
            [times["states"].get(r["id"]), r["old"], r["new"]] for r in changes["states"][:limit]
        ]
    }
    for table in ("short_term", "long_term"):
        block = changes[table]
        detail[table] = {
            "cols": block["cols"],
            "rows": [
                [times[table].get(r["id"]), r["old"], r["new"]] for r in block["rows"][:limit]
            ],
            "tails": [{"from": t["from"], "offset": t["offset"]} for t in block["tails"]],
        }
    return detail


def range_series(
    finding: dict[str, Any],
    changes: dict[str, Any],
    state_rows: list[dict[str, Any]],
    short_rows: list[dict[str, Any]],
    long_rows: list[dict[str, Any]],
    counter: bool,
) -> list[list[float]]:
    """``[ts, original, repaired]`` around the range from the finest table that has rows there."""
    start, end = finding["bad_first"], finding["bad_last"]
    pad = max((end - start) / 2, 3 * 3600)
    key = "state" if counter else "mean"
    new_state = {r["id"]: r["new"] for r in changes["states"]}
    points: list[list[float]] = []
    for row in state_rows:
        try:
            number = float(row["state"])
        except (TypeError, ValueError):
            continue
        points.append([row["ts"], number, float(new_state.get(row["id"], row["state"]))])
    if len(points) >= 3 and finding.get("bracket"):
        b_ts, gb, a_ts, ga = finding["bracket"]
        points = [[b_ts, gb, gb], *points, [a_ts, ga, ga]]
    if len(points) < 3:
        for table, rows in (("short_term", short_rows), ("long_term", long_rows)):
            new = {r["id"]: r["new"] for r in changes[table]["rows"]}
            window = [
                r for r in rows if r.get(key) is not None and start - pad <= r["ts"] <= end + pad
            ]
            if len(window) >= 3:
                points = [
                    [
                        r["ts"] + SLOT[table] / 2,
                        r[key],
                        new[r["id"]][0] if r["id"] in new else r[key],
                    ]
                    for r in window
                ]
                break
    step = max(1, len(points) // PREVIEW_POINTS)
    return points[::step]


# -- recorder --------------------------------------------------------------------------------


def schema_ok() -> bool:
    """The tables and columns this module writes exist as it expects them."""
    try:
        from homeassistant.components.recorder.db_schema import (
            States,
            StatesMeta,
            Statistics,
            StatisticsMeta,
            StatisticsShortTerm,
        )
        from homeassistant.components.recorder.tasks import RecorderTask  # noqa: F401
    except Exception:
        return False
    needs = {
        States: ("state_id", "state", "metadata_id", "last_updated_ts"),
        StatesMeta: ("metadata_id", "entity_id"),
        Statistics: ("id", "metadata_id", "start_ts", "state", "sum"),
        StatisticsShortTerm: ("id", "metadata_id", "start_ts", "state", "sum"),
        StatisticsMeta: ("id", "statistic_id", "source", "has_sum"),
    }
    return all(hasattr(model, name) for model, names in needs.items() for name in names)


def _zone() -> tzinfo:
    from homeassistant.util import dt as dt_util

    return dt_util.get_default_time_zone()


def _models() -> dict[str, Any]:
    from homeassistant.components.recorder.db_schema import (
        States,
        StatesMeta,
        Statistics,
        StatisticsMeta,
        StatisticsShortTerm,
    )

    return {
        "states": States,
        "states_meta": StatesMeta,
        "short_term": StatisticsShortTerm,
        "long_term": Statistics,
        "meta": StatisticsMeta,
    }


def _load_stats(
    session: Any,
    table: str,
    meta_id: int,
    since: float | None,
    measure: bool = False,
    until: float | None = None,
) -> list[dict]:
    from sqlalchemy import select

    model = _models()[table]
    columns = [model.id, model.start_ts, model.state, model.sum]
    if measure:
        columns += [model.mean, model.min, model.max]
    query = select(*columns).where(model.metadata_id == meta_id)
    if since is not None:
        query = query.where(model.start_ts >= since)
    if until is not None:
        query = query.where(model.start_ts <= until)
    rows = []
    for row in session.execute(query.order_by(model.start_ts)).all():
        item = {"id": row.id, "ts": row.start_ts, "state": row.state, "sum": row.sum}
        if measure:
            item.update(mean=row.mean, min=row.min, max=row.max)
        rows.append(item)
    return rows


def _row_before(
    session: Any, table: str, meta_id: int, ts: float, measure: bool = False
) -> dict[str, Any] | None:
    """The last statistics row that starts before ``ts``."""
    from sqlalchemy import func, select

    model = _models()[table]
    last = session.execute(
        select(func.max(model.start_ts)).where(model.metadata_id == meta_id, model.start_ts < ts)
    ).scalar()
    if last is None:
        return None
    return _load_stats(session, table, meta_id, last, measure, last)[0]


def _load_states(
    session: Any, entity_id: str, start: float, end: float, limit: int | None = None
) -> list[dict]:
    from sqlalchemy import select

    models = _models()
    states, meta = models["states"], models["states_meta"]
    query = (
        select(states.state_id, states.state, states.last_updated_ts)
        .join(meta, states.metadata_id == meta.metadata_id)
        .where(meta.entity_id == entity_id)
        .where(states.last_updated_ts > start, states.last_updated_ts < end)
        .order_by(states.last_updated_ts)
    )
    if limit:
        query = query.limit(limit)
    return [
        {"id": row.state_id, "state": row.state, "ts": row.last_updated_ts}
        for row in session.execute(query).all()
    ]


def _meta(session: Any, statistic_id: str) -> tuple[int, str | None] | None:
    """The metadata ID and unit of a recorder statistic that holds a sum, or None."""
    from sqlalchemy import select

    meta = _models()["meta"]
    row = session.execute(
        select(meta.id, meta.unit_of_measurement, meta.has_sum, meta.source).where(
            meta.statistic_id == statistic_id
        )
    ).first()
    if row is None or not row.has_sum or row.source != "recorder":
        return None
    return row.id, row.unit_of_measurement


def _meta_any(session: Any, statistic_id: str) -> tuple[int, str | None, bool, bool] | None:
    """Metadata ID, unit and whether it holds a sum or an arithmetic mean, for a recorder statistic.

    A circular mean (an angle such as the wind direction) cannot be rebuilt by averaging: refused.
    """
    from sqlalchemy import select

    meta = _models()["meta"]
    kind = getattr(meta, "mean_type", None)
    columns = [meta.id, meta.unit_of_measurement, meta.has_sum, meta.has_mean, meta.source]
    row = session.execute(
        select(*columns, *([kind] if kind is not None else [])).where(
            meta.statistic_id == statistic_id
        )
    ).first()
    if row is None or row.source != "recorder":
        return None
    mean_type = int(row.mean_type) if kind is not None and row.mean_type is not None else None
    has_mean = bool(row.has_mean) if mean_type is None else mean_type == 1
    if not (row.has_sum or has_mean):
        return None
    return row.id, row.unit_of_measurement, bool(row.has_sum), has_mean


def _state_edge(
    session: Any, entity_id: str, ts: float, before: bool
) -> tuple[float, float] | None:
    """The nearest numeric raw reading before or after ``ts`` as ``(time, value)``."""
    from sqlalchemy import select

    models = _models()
    states, meta = models["states"], models["states_meta"]
    query = (
        select(states.state, states.last_updated_ts)
        .join(meta, states.metadata_id == meta.metadata_id)
        .where(meta.entity_id == entity_id)
    )
    if before:
        query = query.where(states.last_updated_ts < ts).order_by(states.last_updated_ts.desc())
    else:
        query = query.where(states.last_updated_ts > ts).order_by(states.last_updated_ts)
    for row in session.execute(query.limit(20)).all():
        try:
            return row.last_updated_ts, float(row.state)
        except (TypeError, ValueError):
            continue
    return None


def _prepare_range(
    session: Any, statistic_id: str, mode: str, rng: dict[str, Any]
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    """What cleaning one range of a counter or a measurement would change."""
    import time

    start, end = float(rng["from"]), float(rng["to"])
    fixed = rng.get("fixed") if mode == "fixed" else None
    info = _meta_any(session, statistic_id)
    if info is None:
        return {"error": "no_range_statistics"}, None
    meta_id, unit, counter, _ = info
    if (
        not start < end
        or end - start > RANGE_MAX_SPAN
        or end > time.time() + 60
        or (mode == "fixed" and fixed is None)
    ):
        return {"error": "bad_range"}, None
    measure = not counter
    since = start - RANGE_LOOKBACK
    short_rows = _load_stats(session, "short_term", meta_id, since, measure)
    if counter:
        # The whole year, for its consumption, and the row before it: there the year starts to count,
        # and it is the good row before the range when the gap in front of it is longer than that.
        since = min(since, counter_usage.period(start, "year", _zone())[0])
        if row := _row_before(session, "long_term", meta_id, since):
            since = row["ts"]
    long_rows = _load_stats(session, "long_term", meta_id, since, measure)
    state_rows = _load_states(session, statistic_id, start - 1e-6, end + 1e-6, MAX_ROWS + 1)
    sources: list[list[tuple[float, float]]] = []
    before = _state_edge(session, statistic_id, start, True)
    after = _state_edge(session, statistic_id, end, False)
    if before and after:
        sources.append([before, after])
    for table, rows in (("short_term", short_rows), ("long_term", long_rows)):
        if counter:
            sources.append(ref_points(rows, table))
        else:
            sources.append(
                [
                    (r["ts"] + SLOT[table] / 2, r["mean"])
                    for r in rows
                    if r.get("mean") is not None
                    and (r["ts"] + SLOT[table] <= start or r["ts"] > end)
                ]
            )
    bracket = range_bracket(sources, start, end)
    values = []
    for row in state_rows:
        try:
            values.append(float(row["state"]))
        except (TypeError, ValueError):
            continue
    finding: dict[str, Any] = {
        "start": bracket[0] if bracket else start,
        "end": bracket[2] if bracket else end,
        "lo": bracket[1] if bracket else None,
        "hi": bracket[3] if bracket else None,
        "bad_first": start,
        "bad_last": end,
        "low": min(values) if values else None,
        "high": max(values) if values else None,
        "count": {},
        "bracket": bracket,
        "fixed": fixed,
    }
    base: dict[str, Any] = {
        "kind": "counter" if counter else "measurement",
        "unit": unit,
        "mode": mode,
        "range": {"from": start, "to": end, "fixed": fixed},
        "bracket": bracket,
        "findings": [],
    }
    if bracket is None and (counter or mode != "fixed"):
        return {**base, "error": "no_bracket"}, None
    if (
        counter
        and bracket is not None
        and bracket[1] > bracket[3] + tolerance(bracket[1], bracket[3])
    ):
        return {**base, "error": "bracket_not_good"}, None
    if counter and bracket is not None and mode == "fixed":
        tol = tolerance(bracket[1], bracket[3])
        if not bracket[1] - tol <= cast(float, fixed) <= bracket[3] + tol:
            return {**base, "error": "fixed_outside"}, None
    if counter:
        changes = build_changes([finding], short_rows, long_rows, state_rows, mode)
    else:
        changes = measurement_changes(short_rows, long_rows, state_rows, finding, mode)
    counts = changes["counts"]
    total = sum(counts[t] for t in ("states", "short_term", "long_term"))
    checksum = round(
        sum(
            v
            for block in (changes["short_term"]["rows"], changes["long_term"]["rows"])
            for row in block
            for v in row["old"]
            if v is not None
        ),
        6,
    )
    available = {
        "states": len(state_rows),
        "short_term": sum(
            1 for r in short_rows if r["ts"] + SLOT["short_term"] > start and r["ts"] <= end
        ),
        "long_term": sum(
            1 for r in long_rows if r["ts"] + SLOT["long_term"] > start and r["ts"] <= end
        ),
    }
    error = None
    if len(state_rows) > MAX_ROWS or total > MAX_ROWS:
        error = "too_many_rows"
    elif total == 0:
        error = "nothing_found"
    # Without the ``tail_*`` counts, for the reason ``fingerprint`` gives.
    fixed_counts = sorted((k, v) for k, v in counts.items() if not k.startswith("tail_"))
    shape = [round(start), round(end), mode, fixed, fixed_counts, checksum]
    repaired = counter_usage.rewritten(long_rows, changes["long_term"])
    result = {
        **base,
        "effect": counter_usage.counter_effect(long_rows, repaired, _zone())
        if counter
        else counter_usage.measurement_effect(long_rows, repaired, start, end, _zone()),
        "reading": reading_changes(changes),
        "low": finding["low"],
        "high": finding["high"],
        "available": available,
        "counts": counts,
        "skipped": {
            t: changes[t]["skipped"] for t in ("short_term", "long_term") if changes[t]["skipped"]
        },
        "detail": range_detail(changes, state_rows, short_rows, long_rows),
        "series": range_series(finding, changes, state_rows, short_rows, long_rows, counter),
        "fingerprint": hashlib.sha256(json.dumps(shape).encode()).hexdigest()[:16],
        "error": error,
    }
    return result, {"meta_id": meta_id, "changes": changes, "counter": counter}


def extreme_points(rows: list[dict[str, Any]], table: str) -> list[tuple[float, float]]:
    """Per row the lowest or highest reading, whichever is further from the mean.

    One wild reading hardly moves the mean of an hour, but it is what the chart shows.
    """
    points = []
    for row in rows:
        mean = row.get("mean")
        if mean is None:
            continue
        value = mean
        for other in (row.get("min"), row.get("max")):
            if other is not None and abs(other - mean) > abs(value - mean):
                value = other
        points.append((row["ts"] + SLOT[table] / 2, value))
    return points


def _overlap(a: dict[str, Any], b: dict[str, Any]) -> bool:
    return bool(a["first"] <= b["last"] and b["first"] <= a["last"])


def fault_runs(
    rows: list[dict[str, Any]], table: str, unit: str, apart: float, max_span: float
) -> list[dict[str, Any]]:
    """Readings a failing sensor is known for, however often they come and however wide its band is.

    The value alone proves nothing: water in winter is at 0 °C, a sauna at 85 °C. It counts when the
    sensor never comes near it otherwise, or when it was one single reading: nothing warms up or
    cools down by that much and back while the mean of the hour stays where it was.
    """
    points = extreme_points(rows, table)
    if len(points) < SPIKE_MIN_POINTS:
        return []
    rows = [row for row in rows if row.get("mean") is not None]
    result: list[dict[str, Any]] = []
    for fault in FAULT_READINGS.get(unit, ()):
        hit = [abs(value - fault) < 0.06 for _, value in points]
        if not any(hit):
            continue
        near = any(
            not h and abs(value - fault) <= apart for h, (_, value) in zip(hit, points, strict=True)
        )
        if near:
            hit = [h and _is_brief(row, fault) for h, row in zip(hit, rows, strict=True)]
        runs = [
            run
            for run in _runs_of(points, hit, max_span)
            if min(abs(run["gb"] - fault), abs(run["ga"] - fault)) >= apart
        ]
        if not near or len(runs) <= SPIKE_USUAL:
            result += runs
    return sorted(result, key=lambda run: run["b_ts"])


def _is_brief(row: dict[str, Any], fault: float) -> bool:
    low, high = row.get("min"), row.get("max")
    if low is None or high is None:
        return False
    normal = low if abs(low - fault) > abs(high - fault) else high
    return bool(abs(row["mean"] - normal) <= FAULT_BRIEF * abs(fault - normal))


def measurement_findings(
    short_rows: list[dict[str, Any]],
    long_rows: list[dict[str, Any]],
    unit: str | None,
    max_span: float = MAX_SPAN,
) -> list[dict[str, Any]]:
    """Wild readings of a measurement that moves slowly. A sauna, hot every week, is not an error."""
    apart = STEADY_UNITS.get(unit or "")
    if apart is None:
        return []
    sure: dict[str, list[dict[str, Any]]] = {}
    maybe: dict[str, list[dict[str, Any]]] = {}
    for table, rows in (("short_term", short_rows), ("long_term", long_rows)):
        found = find_spikes(extreme_points(rows, table), max_span, apart)
        faults = fault_runs(rows, table, unit or "", apart, max_span)
        hit = [any(_overlap(r, f) for f in faults) for r in found]
        sure[table] = [r for r, known in zip(found, hit, strict=True) if known]
        sure[table] += [f for f in faults if not any(_overlap(r, f) for r in found)]
        maybe[table] = [r for r, known in zip(found, hit, strict=True) if not known]
    if not any(len(found) > SPIKE_USUAL for found in maybe.values()):
        sure = {table: sure[table] + maybe[table] for table in sure}
    return merge_runs(sure)


def _gather(
    session: Any, statistic_id: str, since: float | None, max_span: float
) -> dict[str, Any] | None:
    meta = _meta(session, statistic_id)
    if meta is None:
        return None
    meta_id, unit = meta
    short_rows = _load_stats(session, "short_term", meta_id, since)
    long_rows = _load_stats(session, "long_term", meta_id, since)
    findings, cycle = analyse_cycle(short_rows, long_rows, max_span, unitless=not unit)
    return {
        "meta_id": meta_id,
        "unit": unit,
        "short": short_rows,
        "long": long_rows,
        "findings": findings,
        "cycle": cycle,
        "jumps": [] if cycle else find_sum_jumps(long_rows, findings),
    }


def _gather_measure(
    session: Any, statistic_id: str, since: float | None, max_span: float
) -> dict[str, Any] | None:
    info = _meta_any(session, statistic_id)
    if info is None or info[2] or info[1] not in STEADY_UNITS:
        return None  # not counted as checked either
    meta_id, unit = info[0], info[1]
    short_rows = _load_stats(session, "short_term", meta_id, since, True)
    long_rows = _load_stats(session, "long_term", meta_id, since, True)
    findings = measurement_findings(short_rows, long_rows, unit, max_span)
    return {
        "meta_id": meta_id,
        "unit": unit,
        "short": short_rows,
        "long": long_rows,
        "findings": findings,
    }


def _gather_whole(
    session: Any, statistic_id: str, max_span: float
) -> tuple[dict[str, Any] | None, str]:
    """The whole recording of one sensor, checked by the rules made for a year.

    How often a sensor does something decides whether it is an error, so a measurement is checked
    year by year. A counter is read in one go, as its repair is; the jumps of the last year stay.
    """
    import time

    now = time.time()
    data = _gather(session, statistic_id, None, max_span)
    if data is not None:
        known = [j["bad_first"] for j in data["jumps"]]
        year = _gather(session, statistic_id, now - SCAN_DAYS * 86400, max_span)
        data["jumps"] += [j for j in (year or {}).get("jumps", []) if j["bad_first"] not in known]
        return data, "counter"
    data = _gather_measure(session, statistic_id, None, max_span)
    if data is None:
        return None, "measurement"
    firsts = [rows[0]["ts"] for rows in (data["short"], data["long"]) if rows]
    findings: list[dict[str, Any]] = []
    end = now + SLOT["long_term"]
    while firsts and end > min(firsts):
        start = end - SCAN_DAYS * 86400
        part = [[r for r in data[t] if start <= r["ts"] < end] for t in ("short", "long")]
        findings = measurement_findings(part[0], part[1], data["unit"], max_span) + findings
        end = start
    data["findings"] = findings
    return data, "measurement"


def _finding_effect(
    session: Any, data: dict[str, Any], finding: dict[str, Any], kind: str
) -> dict[str, Any] | None:
    """What one finding does to the month of a counter, or to the day of a measurement."""
    zone = _zone()
    if kind == "measurement":
        start, end = finding["bad_first"], finding["bad_last"]
        rows = data["long"] if "long_term" in finding["count"] else data["short"]
        slot = SLOT["long_term"] if "long_term" in finding["count"] else SLOT["short_term"]
        first = counter_usage.period(start, "day", zone)[0]
        last = counter_usage.period(end, "day", zone)[1]
        day = [r for r in rows if first <= r["ts"] < last]
        good = [r for r in day if r["ts"] + slot <= start or r["ts"] > end]
        was = counter_usage.extremes(day, first, last)
        now = counter_usage.extremes(good, first, last)
        if was is None:
            return None
        normal = finding["bracket"][1]
        now = now or [normal, normal]
        high = finding["high"] - normal >= normal - finding["low"]
        return {
            "period": "max" if high else "min",
            "start": first,
            "end": last,
            "before": was[1] if high else was[0],
            "after": now[1] if high else now[0],
        }
    rows = data["long"]
    month = counter_usage.period(finding["bad_last"], "month", zone)
    # The rows of the months around it are enough, however long the recording is.
    times = [r["ts"] for r in rows]
    first = counter_usage.period(finding["bad_first"], "month", zone)[0]
    rows = rows[max(0, bisect_left(times, first) - 1) : bisect_left(times, month[1]) + 1]
    block = stats_changes(rows, "long_term", [finding], "hold")
    if rows and month[0] < rows[0]["ts"]:
        # The rows of the check start inside this month: take the rest of it as well.
        head = _row_before(session, "long_term", data["meta_id"], month[0])
        since = head["ts"] if head else month[0]
        rows = _load_stats(session, "long_term", data["meta_id"], since)
    after = counter_usage.rewritten(rows, block)
    months = [e for e in counter_usage.counter_effect(rows, after, zone) if e["period"] == "month"]
    return max(months, key=lambda e: abs(e["before"] - e["after"]), default=None)


def _usual(data: dict[str, Any], finding: dict[str, Any]) -> list[float] | None:
    """Lowest and highest value of the days around an outlier, without any outlier."""
    first, last = finding["bad_first"], finding["bad_last"]
    room, slot = USUAL_DAYS * 86400, SLOT["long_term"]
    rows = [
        r
        for r in data["long"]
        if first - room <= r["ts"] < last + room
        and not any(
            r["ts"] <= f["bad_last"] and f["bad_first"] < r["ts"] + slot for f in data["findings"]
        )
    ]
    return counter_usage.extremes(rows, first - room, last + room)


def _public(session: Any, data: dict[str, Any], kind: str) -> list[dict[str, Any]]:
    """The findings of one sensor for the panel, each with its type, its period and its effect."""
    result = [
        {
            **public_finding(f),
            # A counter may also report too much for a while.
            "type": "spike"
            if kind == "measurement" or f["high"] - f["bracket"][3] > f["bracket"][1] - f["low"]
            else "dip",
            "suggest": suggest_range(f),
            "effect": _finding_effect(session, data, f, kind) if i < EFFECT_FINDINGS else None,
            **({"usual": _usual(data, f)} if kind == "measurement" and i < EFFECT_FINDINGS else {}),
        }
        for i, f in enumerate(data["findings"])
    ]
    for jump in data.get("jumps", [])[:EFFECT_FINDINGS]:
        span = {
            "bad_first": jump["suggest"]["from"],
            "bad_last": jump["suggest"]["to"],
            "bracket": (0, jump["good_before"], 0, jump["good_after"]),
        }
        effect = _finding_effect(session, data, span, kind)
        result.append({**jump, "type": "jump", "effect": effect})
    for finding in result:
        finding["impact"] = counter_usage.impact(finding["effect"])
    return result


def all_ids_blocking(hass: HomeAssistant) -> list[str]:
    """Blocking: every statistic of the recorder, counters first: their errors stay in the Energy dashboard."""
    from homeassistant.components.recorder.util import session_scope
    from sqlalchemy import func, select

    meta = _models()["meta"]
    with session_scope(hass=hass, read_only=True) as session:
        return list(
            session.execute(
                select(meta.statistic_id)
                .where(meta.source == "recorder")
                .order_by(func.coalesce(meta.has_sum, False).desc(), meta.statistic_id)
            ).scalars()
        )


def scan_blocking(
    hass: HomeAssistant,
    statistic_ids: list[str] | None,
    days: int | None,
    max_span: float,
    whole: bool = False,
) -> dict[str, Any]:
    """Blocking: counters with glitches and measurements with spikes (statistics of the recorder).

    Without IDs all are read in one go, which takes long; ``sensor_watch`` reads them in portions.
    ``whole`` is for a sensor that is opened: everything recorded, and what lies before ``days`` is
    marked as ``old``, so that the list keeps to the period it is about.
    """
    from datetime import UTC, datetime, timedelta

    from homeassistant.components.recorder.util import session_scope

    if statistic_ids is None:
        statistic_ids = all_ids_blocking(hass)
    since = (datetime.now(UTC) - timedelta(days=days)).timestamp() if days else None
    items: list[dict[str, Any]] = []
    cycles: list[str] = []
    checked = 0
    with session_scope(hass=hass, read_only=True) as session:
        for statistic_id in statistic_ids:
            if whole:
                data, kind = _gather_whole(session, statistic_id, max_span)
            else:
                data = _gather(session, statistic_id, since, max_span)
                kind = "counter"
                if data is None:
                    data = _gather_measure(session, statistic_id, since, max_span)
                    kind = "measurement"
            if data is None:
                continue
            checked += 1
            if data.get("cycle"):
                cycles.append(statistic_id)
            if data["findings"] or data.get("jumps"):
                findings = _public(session, data, kind)
                if whole and since is not None:
                    findings = [{**f, "old": f["bad_last"] < since} for f in findings]
                items.append(
                    {
                        "statistic_id": statistic_id,
                        "unit": data["unit"],
                        "kind": kind,
                        "findings": findings,
                    }
                )
    return {"items": items, "checked": checked, "cycles": cycles}


def usage_blocking(
    hass: HomeAssistant,
    statistic_id: str,
    level: str,
    at: float,
    mode: str = "hold",
    rng: dict[str, Any] | None = None,
    whole: bool = False,
    *,
    until: float | None = None,
    several: list[dict[str, Any]] | None = None,
    near: dict[str, float] | None = None,
    facts: bool = False,
) -> dict[str, Any]:
    """Blocking: what a sensor used in the months of a year, the days of a month or the hours of a day.

    With ``rng``, or ``whole`` for every dip the check found, each slot also carries its value after
    that repair, and ``fix`` says what it changes or why it cannot run. Nothing is written.
    ``level`` "span" shows the months from ``at`` to ``until``. ``several`` periods, with or without
    ``whole``, are shown corrected together although each is repaired on its own (``fix.each``).
    ``near`` adds the hours around a period, ``facts`` what is usual for the sensor.
    """
    from homeassistant.components.recorder.util import session_scope
    from sqlalchemy import func, select

    zone = _zone()
    with session_scope(hass=hass, read_only=True) as session:
        info = _meta_any(session, statistic_id)
        if info is None:
            return {"error": "no_range_statistics", "slots": []}
        meta_id, unit, counter, _ = info
        fix: dict[str, Any] | None = None
        blocks: list[dict[str, Any]] = []
        if several is not None:
            plans = [_prepare_range(session, statistic_id, "hold", r) for r in several]
            if whole:
                plans.append(_prepare(session, statistic_id, "hold", MAX_SPAN))
            good = [data for found, data in plans if data is not None and not found.get("error")]
            blocks = [data["changes"]["long_term"] for data in good]
            fix = {"error": None, "each": True, "findings": len(several) + int(whole)}
        elif rng or whole:
            found, data = (
                _prepare_range(session, statistic_id, mode, rng)
                if rng
                else _prepare(session, statistic_id, mode if mode in MODES else "hold", MAX_SPAN)
            )
            fix = {
                key: found.get(key)
                for key in ("error", "effect", "reading", "counts", "skipped", "bracket")
            }
            fix["findings"] = len(found.get("findings") or [])
            if data is not None and not found.get("error"):
                blocks = [data["changes"]["long_term"]]
        if level == "span":
            slots = counter_usage.span(at, max(at, until or at), zone)
        else:
            slots = counter_usage.slots(at, level, zone)
        start, end = slots[0][0], slots[-1][1]
        # The sum of a counter is shown from the start of its year on.
        since = counter_usage.period(start, "year", zone)[0] if counter else start

        def load(first: float, last: float) -> list[dict[str, Any]]:
            found = _load_stats(session, "long_term", meta_id, first, not counter, last)
            if head := _row_before(session, "long_term", meta_id, first, not counter):
                found.insert(0, head)
            return found

        rows = load(since, end)
        close: list[list[float | None]] = []
        if near:
            first = near["from"] // 3600 * 3600 - 3600
            last = min(near["to"] + 2 * 3600, first + AROUND_HOURS * 3600)
            found_rows = load(first, last)
            close = counter_usage.around(
                found_rows, counter_usage.repaired(found_rows, blocks), first, counter
            )
        known = None
        if facts:
            every = _load_stats(session, "long_term", meta_id, None, not counter)
            known = counter_usage.facts(every, counter, zone)
        models = _models()
        spans = {}
        for table in ("long_term", "short_term"):
            model = models[table]
            spans[table] = session.execute(
                select(func.min(model.start_ts), func.max(model.start_ts)).where(
                    model.metadata_id == meta_id
                )
            ).one()
        first, last = spans["long_term"]
        states = models["states"]
        own = select(models["states_meta"].metadata_id).where(
            models["states_meta"].entity_id == statistic_id
        )
        raw = session.execute(
            select(func.min(states.last_updated_ts)).where(
                states.metadata_id == own.scalar_subquery()
            )
        ).scalar()
    after = counter_usage.repaired(rows, blocks) if blocks else None
    value = counter_usage.used if counter else counter_usage.extremes
    return {
        "error": None,
        "kind": "counter" if counter else "measurement",
        "unit": unit,
        "level": level,
        "start": start,
        "end": end,
        "first": first,
        "last": last,
        # How far each kind of data goes back; the last two are deleted after some days.
        "since": {"long_term": first, "short_term": spans["short_term"][0], "states": raw},
        "slots": [
            [a, b, value(rows, a, b), value(after, a, b) if after is not None else None]
            for a, b in slots
        ],
        "line": counter_usage.line(
            rows, after if after is not None else rows, start, end, level == "day", counter, zone
        ),
        "near": close,
        "facts": known,
        "fix": fix,
    }


def prepare_blocking(
    hass: HomeAssistant,
    statistic_id: str,
    mode: str,
    max_span: float,
    rng: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Blocking: what a repair of this counter would change, without writing anything."""
    from homeassistant.components.recorder.util import session_scope

    with session_scope(hass=hass, read_only=True) as session:
        if rng:
            return _prepare_range(session, statistic_id, mode, rng)[0]
        return _prepare(session, statistic_id, mode, max_span)[0]


def _prepare(
    session: Any, statistic_id: str, mode: str, max_span: float
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    data = _gather(session, statistic_id, None, max_span)
    if data is None:
        return {"error": "no_counter_statistics", "findings": []}, None
    findings = data["findings"]
    if not findings:
        return {"error": "nothing_found", "findings": [], "unit": data["unit"]}, None
    state_rows = _load_states(
        session,
        statistic_id,
        min(f["start"] for f in findings),
        max(f["end"] for f in findings),
    )
    changes = build_changes(findings, data["short"], data["long"], state_rows, mode)
    total = sum(changes["counts"][t] for t in ("states", "short_term", "long_term"))
    result: dict[str, Any] = {
        "findings": [
            {
                **public_finding(f),
                "series": preview_series(f, data["short"], data["long"], mode),
            }
            for f in findings
        ],
        "counts": changes["counts"],
        "skipped": {
            t: changes[t]["skipped"] for t in ("short_term", "long_term") if changes[t]["skipped"]
        },
        "effect": counter_usage.counter_effect(
            data["long"],
            counter_usage.rewritten(data["long"], changes["long_term"]),
            _zone(),
            hours=len(findings) == 1,
        ),
        "reading": reading_changes(changes),
        "unit": data["unit"],
        "mode": mode,
        "fingerprint": fingerprint(findings, changes["counts"], mode),
        "error": "too_many_rows" if total > MAX_ROWS else None,
    }
    return result, {**data, "changes": changes}


def _moved_with(
    session: Any,
    meta_id: int,
    others: Sequence[dict[str, Any]],
    moves: list[tuple[str, float, float]],
) -> list[tuple[dict[str, Any], int | None, float]]:
    """What other repairs of the same counter keep in the journal that ``moves`` shift.

    A repair moves every later ``sum``, also the rows an earlier repair left or a later one wrote.
    What the journal holds of them has to move along, or their undo takes it for a foreign change.
    ``moves`` are ``(table, from, by)``; ``_move`` carries them out once the database is written.
    """
    from sqlalchemy import select

    found: list[tuple[dict[str, Any], int | None, float]] = []
    for table in {move[0] for move in moves}:
        model = _models()[table]
        for other in others:
            block = (other.get("tables") or {}).get(table) or {}
            rows, cols = block.get("rows") or [], block.get("cols") or ["state", "sum"]
            if rows and "sum" in cols:
                query = select(model.id, model.start_ts).where(
                    model.metadata_id == meta_id, model.id.in_([row["id"] for row in rows])
                )
                times = {row.id: row.start_ts for row in session.execute(query).all()}
            else:
                rows, times = [], {}
            for _, start, by in (move for move in moves if move[0] == table):
                found += [
                    (row, cols.index("sum"), by)
                    for row in rows
                    if times.get(row["id"], start - 1) >= start
                ]
                found += [(t, None, by) for t in block.get("tails") or [] if t["from"] >= start]
    return found


def _move(found: list[tuple[dict[str, Any], int | None, float]]) -> None:
    for item, column, by in found:
        if column is None:
            if item["after"] is not None:
                item["after"] += by
            continue
        for key in ("old", "new"):
            values = list(item[key])
            if values[column] is not None:
                values[column] += by
                item[key] = values


def _same_series(written: dict[str, Any], meta_id: int, statistic_id: str) -> bool:
    known = written.get("meta_id")
    return known == meta_id if known is not None else written.get("statistic_id") == statistic_id


def apply_blocking(
    instance: Any,
    statistic_id: str,
    mode: str,
    max_span: float,
    expected: str,
    rng: dict[str, Any] | None = None,
    others: Sequence[dict[str, Any]] = (),
) -> dict[str, Any]:
    """In the recorder thread: check the preview still holds, write, read back, return the undo.

    ``others`` are the results of all repairs in the journal, see ``_moved_with``.
    """
    from homeassistant.components.recorder.util import session_scope
    from sqlalchemy import select, update

    models = _models()
    with session_scope(session=instance.get_session()) as session:
        if rng:
            preview, data = _prepare_range(session, statistic_id, mode, rng)
        else:
            preview, data = _prepare(session, statistic_id, mode, max_span)
        if data is None or preview.get("error"):
            return {"error": preview.get("error") or "nothing_found"}
        if preview["fingerprint"] != expected:
            return {"error": "counter_changed"}
        changes, meta_id = data["changes"], data["meta_id"]
        written: dict[str, Any] = {
            "statistic_id": statistic_id,
            "meta_id": meta_id,  # stays when the entity gets another ID
            "mode": mode,
            "tables": {},
        }
        for table in ("short_term", "long_term"):
            model = models[table]
            block = changes[table]
            for tail in block["tails"]:
                session.execute(
                    update(model)
                    .where(
                        model.metadata_id == meta_id,
                        model.start_ts >= tail["from"],
                        model.sum.is_not(None),
                    )
                    .values(sum=model.sum - tail["offset"])
                )
            if block["rows"]:
                session.execute(
                    update(model),
                    [
                        {"id": row["id"], **dict(zip(block["cols"], row["new"], strict=True))}
                        for row in block["rows"]
                    ],
                )
            session.flush()
            written["tables"][table] = {
                "cols": block["cols"],
                "rows": block["rows"],
                "tails": [
                    {
                        **tail,
                        "after": session.execute(
                            select(model.sum).where(model.id == tail["probe"])
                        ).scalar(),
                    }
                    for tail in block["tails"]
                ],
            }
        if changes["states"]:
            session.execute(
                update(models["states"]),
                [{"state_id": row["id"], "state": row["new"]} for row in changes["states"]],
            )
        written["states"] = changes["states"]
        # Read it back before committing: what the series says now must be clean.
        if rng:
            session.flush()
            clean = (
                _prepare_range(session, statistic_id, mode, rng)[0].get("error") == "nothing_found"
            )
        else:
            after = _gather(session, statistic_id, None, max_span)
            clean = after is not None and not after["findings"]
        if not clean:
            session.rollback()
            return {"error": "verify_failed"}
        written["counts"] = changes["counts"]
        written["fingerprint"] = expected
        moved = _moved_with(
            session,
            meta_id,
            [o for o in others if _same_series(o, meta_id, statistic_id)],
            [
                (table, tail["from"], -tail["offset"])
                for table in ("short_term", "long_term")
                for tail in changes[table]["tails"]
            ],
        )
    _move(moved)
    return written


def undo_blocking(
    instance: Any, written: dict[str, Any], others: Sequence[dict[str, Any]] = ()
) -> str:
    """In the recorder thread: put the old values back, row by row, where the row is still as left.

    A row somebody changed afterwards is not touched. ``written`` loses what was put back, so a
    second try only sees the rest. Result: ``undone``, ``conflict_partial`` (some rows put back,
    some changed since), ``conflict_changed`` (nothing could be put back) or ``conflict_gone``.
    """
    from homeassistant.components.recorder.util import session_scope
    from sqlalchemy import select, update

    models = _models()
    restored = skipped = 0
    remaining: dict[str, Any] = {"tables": {}}
    with session_scope(session=instance.get_session()) as session:
        meta_id = written.get("meta_id")
        if meta_id is None:  # written by an older version
            info = _meta_any(session, written["statistic_id"])
            meta_id = info[0] if info else None
        else:
            series = models["meta"]
            meta_id = session.execute(select(series.id).where(series.id == meta_id)).scalar()
        if meta_id is None:
            return "conflict_gone"
        moves: list[tuple[str, float, float]] = []
        for table in ("short_term", "long_term"):
            model = models[table]
            block = written["tables"].get(table) or {}
            cols = block.get("cols") or ["state", "sum"]
            rows = block.get("rows", [])
            current = {}
            if rows:
                current = {
                    r[0]: tuple(r[1:])
                    for r in session.execute(
                        select(model.id, *[getattr(model, c) for c in cols]).where(
                            model.id.in_([row["id"] for row in rows])
                        )
                    ).all()
                }
            # The five-minute rows are purged after about ten days: a row of the repair that is gone
            # from that table was purged, it is not a change somebody made. Nothing is left to put back.
            purged = table == "short_term"
            fine = [
                row
                for row in rows
                if (now := current.get(row["id"])) is not None
                and all(_same(a, b) for a, b in zip(now, row["new"], strict=True))
            ]
            kept = [
                row for row in rows if row not in fine and not (purged and row["id"] not in current)
            ]
            tails_fine: list[dict[str, Any]] = []
            tails_kept: list[dict[str, Any]] = []
            for tail in block.get("tails", []):
                probe = session.execute(select(model.sum).where(model.id == tail["probe"])).scalar()
                if probe is None and purged:
                    # Its probe row is gone: if every older row is gone too, it was purged, and the
                    # rows after it still carry the offset and must lose it with the hourly ones.
                    older = session.execute(
                        select(model.id)
                        .where(model.metadata_id == meta_id, model.start_ts <= tail["from"])
                        .limit(1)
                    ).scalar()
                    (tails_fine if older is None else tails_kept).append(tail)
                    continue
                (
                    tails_fine if probe is not None and _same(probe, tail["after"]) else tails_kept
                ).append(tail)
            for tail in tails_fine:
                session.execute(
                    update(model)
                    .where(
                        model.metadata_id == meta_id,
                        model.start_ts >= tail["from"],
                        model.sum.is_not(None),
                    )
                    .values(sum=model.sum + tail["offset"])
                )
            if fine:
                session.execute(
                    update(model),
                    [{"id": row["id"], **dict(zip(cols, row["old"], strict=True))} for row in fine],
                )
            moves += [(table, tail["from"], tail["offset"]) for tail in tails_fine]
            restored += len(fine) + len(tails_fine)
            skipped += len(kept) + len(tails_kept)
            remaining["tables"][table] = {"cols": cols, "rows": kept, "tails": tails_kept}
        states = written.get("states") or []
        fine_states: list[dict[str, Any]] = []
        kept_states: list[dict[str, Any]] = []
        if states:
            model = models["states"]
            current_states = {
                r.state_id: r.state
                for r in session.execute(
                    select(model.state_id, model.state).where(
                        model.state_id.in_([row["id"] for row in states])
                    )
                ).all()
            }
            for row in states:
                if row["id"] not in current_states:
                    continue  # purged by the recorder: nothing is left to put back
                same = current_states[row["id"]] == row["new"]
                (fine_states if same else kept_states).append(row)
            if fine_states:
                session.execute(
                    update(model),
                    [{"state_id": row["id"], "state": row["old"]} for row in fine_states],
                )
        restored += len(fine_states)
        skipped += len(kept_states)
        remaining["states"] = kept_states
        moved = _moved_with(
            session,
            meta_id,
            [
                o
                for o in others
                if o is not written and _same_series(o, meta_id, written["statistic_id"])
            ],
            moves,
        )
    _move(moved)
    written["tables"] = remaining["tables"]
    written["states"] = remaining["states"]
    if not skipped:
        return "undone"
    return "conflict_partial" if restored else "conflict_changed"


def _same(a: float | None, b: float | None) -> bool:
    if a is None or b is None:
        return a is b
    return abs(a - b) <= max(1e-6, 1e-9 * max(abs(a), abs(b)))


async def run_in_recorder(hass: HomeAssistant, work: Callable[[Any], Any]) -> Any:
    """Run ``work(instance)`` as a recorder task and wait for its result."""
    import asyncio
    from dataclasses import dataclass

    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.tasks import RecorderTask

    instance = get_instance(hass)
    future: asyncio.Future[Any] = hass.loop.create_future()

    def finish(value: Any, error: BaseException | None) -> None:
        if future.done():
            return
        if error is not None:
            future.set_exception(error)
        else:
            future.set_result(value)

    @dataclass(slots=True)
    class RepairTask(RecorderTask):
        def run(self, instance: Any) -> None:  # runs in the recorder thread
            try:
                value = work(instance)
            except BaseException as err:  # noqa: BLE001 - handed to the waiting coroutine
                hass.loop.call_soon_threadsafe(finish, None, err)
            else:
                hass.loop.call_soon_threadsafe(finish, value, None)

    instance.queue_task(RepairTask())
    try:
        return await future
    finally:
        await instance.async_block_till_done()


async def prepare(
    hass: HomeAssistant,
    statistic_id: str,
    mode: str = "hold",
    max_span: float = MAX_SPAN,
    rng: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """What a repair of this counter would change; ``error`` says why it cannot run.

    With ``rng`` (``from``, ``to``, optionally ``fixed``) the range is cleaned that the person
    picked, for a counter or a measurement, instead of what the detection found.
    """
    from homeassistant.components.recorder import get_instance

    if mode not in (RANGE_MODES if rng else MODES):
        return {"error": "nothing_to_do", "findings": []}
    if not schema_ok():
        return {"error": "schema_unknown", "findings": []}
    return await get_instance(hass).async_add_executor_job(
        prepare_blocking, hass, statistic_id, mode, max_span, rng
    )


async def usage(
    hass: HomeAssistant,
    statistic_id: str,
    level: str,
    at: float,
    mode: str = "hold",
    rng: dict[str, Any] | None = None,
    whole: bool = False,
    **more: Any,
) -> dict[str, Any]:
    """``more`` are the keyword arguments of ``usage_blocking``."""
    from homeassistant.components.recorder import get_instance

    if not schema_ok():
        return {"error": "schema_unknown", "slots": []}
    return await get_instance(hass).async_add_executor_job(
        partial(usage_blocking, hass, statistic_id, level, at, mode, rng, whole, **more)
    )


async def apply(
    hass: HomeAssistant,
    statistic_id: str,
    mode: str,
    expected: str,
    max_span: float = MAX_SPAN,
    rng: dict[str, Any] | None = None,
    others: Sequence[dict[str, Any]] = (),
) -> dict[str, Any]:
    """Write the repair in the recorder thread; ``error`` is set when nothing was written."""
    if not schema_ok():
        return {"error": "schema_unknown"}
    return await run_in_recorder(
        hass,
        lambda instance: apply_blocking(
            instance, statistic_id, mode, max_span, expected, rng, others
        ),
    )


async def undo(
    hass: HomeAssistant, written: dict[str, Any], others: Sequence[dict[str, Any]] = ()
) -> str:
    if not schema_ok():
        return "conflict_unrestorable"
    return await run_in_recorder(hass, lambda instance: undo_blocking(instance, written, others))
