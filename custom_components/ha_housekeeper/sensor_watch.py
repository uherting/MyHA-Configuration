"""The check for sensor errors: once a week on its own, or when the person asks. It only reads.

A year of statistics takes long to look through, above all on a small device. So the sensors are
read in small portions, each under the lock of the slow recorder queries, so that a repair or
another view gets its turn in between. The weekly run also rests between two portions and waits
while the recorder is behind or something is being changed. The last result is kept, so the page
opens with it and the overview can name what is new.
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import Callable, Coroutine
from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import counter_repair
from .const import DOMAIN, SENSOR_WATCH_STORAGE_KEY, STORAGE_VERSION
from .entity_about import deleted_entities, full_name
from .meter import recorder_ready
from .writelock import write_holder

if TYPE_CHECKING:
    from .inventory import InventoryScanner

_LOGGER = logging.getLogger(__name__)
SAVE_DELAY = 10
EVERY = timedelta(days=7)
RETRY = timedelta(days=1)  # after a run that failed
PORTION = 10  # sensors read in one go: about half a second on a fast machine
REST_MAX = 10.0  # seconds; the weekly run rests as long as a portion took, at most this
WAIT = 60.0  # seconds between two looks whether the recorder is free again
WAIT_TIMES = 30  # looks before the weekly run gives up; the next hour tries again
BACKLOG = 100  # events the recorder may be behind before the weekly run waits
SAME = (
    2 * 3600
)  # an error may move this far when its 5-minute rows are gone and only hours are left
KEEP_FINDINGS = 200  # per sensor in the file; one probe that fails every hour must not fill it


class GaveUp(Exception):
    """The recorder was busy for too long."""


class SensorWatch:
    """The switch, the last result, what the person has seen, and the run itself."""

    def __init__(self, hass: HomeAssistant, scanner: InventoryScanner) -> None:
        self.hass = hass
        self.scanner = scanner
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, SENSOR_WATCH_STORAGE_KEY)
        self.enabled = True
        self.last: dict[str, Any] | None = None  # at, checked, cycles, items
        self.seen: dict[str, list[float]] = {}  # per sensor when the errors began that were shown
        self.ignored: dict[str, list[float]] = {}  # the same for errors that are none to the person
        self.recheck: set[str] = set()  # repaired or undone since: the kept result is stale there
        self.progress: dict[str, int] | None = None
        self.error = ""
        self._during: set[str] = set()  # changed while the running check may have read them already
        self._task: asyncio.Task[None] | None = None
        self._retry_at: datetime | None = None

    async def async_load(self) -> None:
        data = await self._store.async_load()
        if not isinstance(data, dict):
            return
        self.enabled = data.get("enabled") is not False
        self.last = _clean_last(data.get("last"))
        self.seen = _clean_times(data.get("seen"))
        self.ignored = _clean_times(data.get("ignored"))
        recheck = data.get("recheck")
        if isinstance(recheck, list):
            self.recheck = {i for i in recheck if isinstance(i, str)}

    def _save(self) -> None:
        self._store.async_delay_save(
            lambda: {
                "enabled": self.enabled,
                "last": self.last,
                "seen": self.seen,
                "ignored": self.ignored,
                "recheck": sorted(self.recheck),
            },
            SAVE_DELAY,
        )

    # -- what the panel sees -----------------------------------------------------------------

    def _items(self) -> list[dict[str, Any]]:
        return self.last["items"] if self.last else []

    def _is_new(self, statistic_id: str, finding: dict[str, Any]) -> bool:
        return not _among(finding, self.seen.get(statistic_id, []))

    def without_ignored(self, item: dict[str, Any]) -> dict[str, Any]:
        """The sensor with the errors that count, and how many the person took for none."""
        ignored = self.ignored.get(item["statistic_id"], [])
        # The list knows only the last year: what is older goes with the errors marked there.
        left = [
            f for f in item["findings"] if not _among(f, ignored) and not (ignored and f.get("old"))
        ]
        return {**item, "findings": left, "hidden": len(item["findings"]) - len(left)}

    def public(self) -> dict[str, Any]:
        items, new, names, hidden = [], 0, [], []
        deleted = deleted_entities(self.hass)
        for item in map(self.without_ignored, self._items()):
            name = full_name(self.hass, item["statistic_id"], deleted) or item["statistic_id"]
            if item["hidden"]:
                hidden.append(
                    {"statistic_id": item["statistic_id"], "name": name, "count": item["hidden"]}
                )
            if not item["findings"]:
                continue
            fresh = sum(self._is_new(item["statistic_id"], f) for f in item["findings"])
            if fresh:
                new += fresh
                names.append(name)
            items.append({**item, "name": name})
        return {
            "available": recorder_ready(self.hass) and counter_repair.schema_ok(),
            "enabled": self.enabled,
            "running": self.progress if self.running else None,
            "error": self.error,
            "last": {**self.last, "items": items} if self.last else None,
            "hidden": hidden,
            "new": new,
            "new_names": names,
        }

    def set_enabled(self, enabled: bool) -> None:
        self.enabled = enabled
        self._save()

    def mark_seen(self, statistic_id: str | None = None) -> None:
        """The person looked at the list, or at one sensor: nothing in it is new any more."""
        for item in self._items():
            if statistic_id in (None, item["statistic_id"]):
                self.seen[item["statistic_id"]] = [f["bad_first"] for f in item["findings"]]
        self._save()

    def ignore(self, statistic_id: str) -> None:
        """What was found at this sensor is no error to the person; one found later still counts."""
        for item in self._items():
            if item["statistic_id"] == statistic_id:
                self.ignored[statistic_id] = [f["bad_first"] for f in item["findings"]]
        self._save()

    def unignore(self, statistic_id: str) -> None:
        self.ignored.pop(statistic_id, None)
        self._save()

    # -- one sensor --------------------------------------------------------------------------

    def forget(self, statistic_id: str) -> None:
        """A repair or its undo changed this sensor; it is read again within the hour."""
        self.recheck.add(statistic_id)
        self._during.add(statistic_id)
        self._drop(statistic_id)
        self._save()

    def renamed(self, old: str, new: str) -> None:
        """An entity got another id; its statistics moved along, so its errors stay known."""
        for times in (self.seen, self.ignored):
            if old in times:
                times[new] = times.pop(old)
        if old in self.recheck:
            self.recheck.remove(old)
            self.recheck.add(new)
        if self.last:
            items = [
                {**i, "statistic_id": new} if i["statistic_id"] == old else i
                for i in self.last["items"]
            ]
            self.last = {**self.last, "items": items}
        if self.running:  # its list still holds the old id
            self._during |= {old, new}
        self._save()

    def _drop(self, statistic_id: str) -> None:
        if self.last:
            left = [i for i in self.last["items"] if i["statistic_id"] != statistic_id]
            self.last = {**self.last, "items": left}

    def take_one(self, statistic_id: str, items: list[dict[str, Any]]) -> None:
        """A check of a single sensor replaces what the last run said about it."""
        if not self.running:  # a running check may have read it before and would bring that back
            self.recheck.discard(statistic_id)
        self._put(statistic_id, items)

    def _put(self, statistic_id: str, items: list[dict[str, Any]]) -> None:
        if self.last:
            self._drop(statistic_id)
            self.last["items"].extend(_trim(items))
        self._save()

    # -- the run -----------------------------------------------------------------------------

    @property
    def running(self) -> bool:
        return self._task is not None and not self._task.done()

    def start(self, *, gentle: bool = False) -> bool:
        """Start a run in the background; False when one is running or nothing can be read."""
        if self.running and self.progress is None:
            self._cancel()  # only single sensors are read again; the whole run covers them
        if self.running or not recorder_ready(self.hass) or not counter_repair.schema_ok():
            return False
        self.progress, self.error = {"done": 0, "total": 0}, ""
        self._launch(lambda: self._run(gentle))
        return True

    def _launch(self, work: Callable[[], Coroutine[Any, Any, None]]) -> None:
        self._task = self.hass.async_create_background_task(
            self._guarded(work), name="ha_housekeeper sensor check"
        )

    def _cancel(self) -> asyncio.Task[None] | None:
        task, self._task, self.progress = self._task, None, None
        if task is not None:
            task.cancel()
        return task

    def stop(self) -> None:
        """The person cancels a run: the result before it stays, and the weekly one waits a day."""
        self._cancel()
        self._retry_at = datetime.now(UTC) + RETRY

    async def async_stop(self) -> None:
        """End a run before the integration is unloaded, so that nothing writes the file after it."""
        if (task := self._cancel()) is not None:
            await asyncio.wait([task])

    def due(self, now: datetime) -> bool:
        if not self.enabled or (self._retry_at and now < self._retry_at):
            return False
        at = dt_util.parse_datetime(self.last["at"]) if self.last else None
        return at is None or abs(now - at) >= EVERY  # a clock that was wrong does not block it

    async def async_tick(self, now: datetime) -> None:
        """Once an hour: read the changed sensors again, and start the weekly run when it is due."""
        if self.running or not recorder_ready(self.hass) or not counter_repair.schema_ok():
            return
        if self._occupied():
            return
        if self.due(now):
            self.start(gentle=True)
        elif self.recheck:
            self._launch(self._read_changed)

    def _occupied(self) -> bool:
        from homeassistant.components.recorder import get_instance

        if self.scanner.cleanup.running or write_holder(self.hass):
            return True
        return get_instance(self.hass).backlog > BACKLOG

    async def _guarded(self, work: Callable[[], Coroutine[Any, Any, None]]) -> None:
        task = asyncio.current_task()
        try:
            await work()
        except GaveUp:
            _LOGGER.debug("The recorder stayed busy, the weekly sensor check waits")
        except Exception as err:
            _LOGGER.warning("The check for sensor errors failed", exc_info=True)
            self.error = type(err).__name__
            self._retry_at = datetime.now(UTC) + RETRY
        finally:
            if self._task is task:  # a run that was stopped may have a successor already
                self.progress = None

    async def _read(self, job: Any) -> Any:
        """Run a blocking read in the recorder's pool, alone among the slow queries."""
        from homeassistant.components.recorder import get_instance

        store = self.hass.data.setdefault(DOMAIN, {})
        lock: asyncio.Lock = store.setdefault("reliability_lock", asyncio.Lock())
        async with lock:
            # A portion is short: another query waits for its turn instead of being told "busy".
            store["query_lock_short"] = True
            # A cancelled run still waits for its portion, so that the lock covers the whole read.
            work = asyncio.ensure_future(get_instance(self.hass).async_add_executor_job(job))
            try:
                return await asyncio.shield(work)
            except asyncio.CancelledError:
                await asyncio.wait([work])
                raise
            finally:
                store["query_lock_short"] = False

    async def _portion(self, ids: list[str]) -> dict[str, Any]:
        found: dict[str, Any] = await self._read(
            lambda: counter_repair.scan_blocking(
                self.hass, ids, counter_repair.SCAN_DAYS, counter_repair.MAX_SPAN
            )
        )
        return found

    async def _run(self, gentle: bool) -> None:
        self._during.clear()  # what was changed before the run is read by it
        ids: list[str] = await self._read(lambda: counter_repair.all_ids_blocking(self.hass))
        self.progress = {"done": 0, "total": len(ids)}
        items: list[dict[str, Any]] = []
        checked = cycles = 0
        for at in range(0, len(ids), PORTION):
            if gentle:
                await self._wait_until_free()
            began = time.monotonic()
            found = await self._portion(ids[at : at + PORTION])
            items += found["items"]
            checked += found["checked"]
            cycles += len(found["cycles"])
            self.progress = {"done": min(at + PORTION, len(ids)), "total": len(ids)}
            await asyncio.sleep(min(time.monotonic() - began, REST_MAX) if gentle else 0)
        self.last = {
            "rules": counter_repair.RULES,
            "at": datetime.now(UTC).isoformat(),
            "checked": checked,
            "cycles": cycles,
            "items": _trim(items),
        }
        self._retry_at = None
        self.recheck = set(self._during)
        present = {i["statistic_id"] for i in items} | self._during
        self.seen = {key: times for key, times in self.seen.items() if key in present}
        self.ignored = {key: times for key, times in self.ignored.items() if key in ids}
        self._save()
        if self.recheck:
            await self._read_changed()

    async def _wait_until_free(self) -> None:
        for _ in range(WAIT_TIMES):
            if not self._occupied():
                return
            await asyncio.sleep(WAIT)
        raise GaveUp

    async def _read_changed(self) -> None:
        for statistic_id in sorted(self.recheck):
            self._during.discard(statistic_id)
            found = await self._portion([statistic_id])
            if statistic_id not in self._during:  # not changed again while it was read
                self.recheck.discard(statistic_id)
                self._put(statistic_id, found["items"])


def _among(finding: dict[str, Any], times: list[float]) -> bool:
    return any(abs(finding["bad_first"] - t) <= SAME for t in times)


def _clean_times(data: Any) -> dict[str, list[float]]:
    if not isinstance(data, dict):
        return {}
    return {
        key: [t for t in times if isinstance(t, int | float)]
        for key, times in data.items()
        if isinstance(times, list)
    }


def _trim(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The largest effects first when a sensor has more errors than the file should hold."""
    return [
        {
            **i,
            "findings": sorted(i["findings"], key=lambda f: -(f.get("impact") or 0))[
                :KEEP_FINDINGS
            ],
        }
        for i in items
    ]


def _aware(text: str) -> bool:
    at = dt_util.parse_datetime(text)
    return at is not None and at.tzinfo is not None


def _clean_last(last: Any) -> dict[str, Any] | None:
    """The kept result, or None when the file holds something else or a result of older rules."""
    if isinstance(last, dict) and last.get("rules") != counter_repair.RULES:
        return None  # the next check starts within the hour
    if not isinstance(last, dict) or not isinstance(last.get("items"), list):
        return None
    if not isinstance(last.get("at"), str) or not _aware(last["at"]):
        return None
    items = [
        i
        for i in last["items"]
        if isinstance(i, dict)
        and isinstance(i.get("statistic_id"), str)
        and isinstance(i.get("findings"), list)
        and all(
            isinstance(f, dict) and isinstance(f.get("bad_first"), int | float)
            for f in i["findings"]
        )
    ]
    checked, cycles = last.get("checked"), last.get("cycles")
    return {
        "rules": last["rules"],
        "at": last["at"],
        "checked": checked if isinstance(checked, int) else 0,
        "cycles": cycles if isinstance(cycles, int) else 0,
        "items": items,
    }
