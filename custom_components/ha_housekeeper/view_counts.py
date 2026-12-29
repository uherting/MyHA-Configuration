"""What each cheap view of the menu has to look at, counted at the scan for the numbers in the bar.

Twice: as the classic pages count (``view_counts``), and what the rebuilt pages of the panel ask for
(``view_todo``), that is their levels "look at now" and "when you have time" over all tabs. The rules
of the second are those of the panel: 74-exposure-new.js, 74-dataflow-new.js, 74-secrets-new.js and
80-persons-new.js.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import Any

from homeassistant.core import HomeAssistant

from .access import access_automations, access_report
from .exposure import exposure
from .run_health import report as runs_report
from .sensitive_fields import sensitive_fields

_LOGGER = logging.getLogger(__name__)


def _credentials(data: dict[str, Any]) -> int:
    """Entries with a login to renew, an empty field or values kept while switched off."""
    entries = 0
    for row in data["entries"]:
        values = [f.get("set") for f in row["fields"]]
        kept = row["disabled"] and any(values)
        if row["reauth"] or (not row["disabled"] and not all(values)) or kept:
            entries += 1
    return entries


def _dataflow(data: dict[str, Any]) -> int:
    """Integrations and apps with a high risk, and what is open in how Home Assistant is reached."""
    apps = sum(1 for a in data["apps"] if a.get("risk") == "high")
    return int(data["high"]) + apps + sum(1 for i in data["inbound"] if i["state"] == "unsafe")


def _persons(data: dict[str, Any]) -> int:
    """Persons something stands out about; admins without a second factor; tokens that are old or
    whose account is switched off; dashboard views nobody sees any more."""
    people = sum(1 for p in data["persons"] if p["flags"])
    users = data.get("accounts") or []
    no_mfa = sum(1 for u in users if u.get("active") and u.get("admin") and not u.get("mfa"))
    tokens = sum(1 for t in data.get("tokens") or [] if t.get("old") or not t.get("account_active"))
    return people + no_mfa + tokens + len(data["hidden_views"])


def _exposure_todo(data: dict[str, Any]) -> int:
    """Findings that are not meant so: locks without a PIN, warnings, and what was added since."""
    return sum(
        1
        for f in data["findings"]
        if not f["known"]
        and (f["kind"] == "google_without_pin" or f["level"] == "warn" or f["added"])
    )


def _dataflow_todo(data: dict[str, Any]) -> int:
    """What is new or may do more, what is switched off but still set up, and open ways in."""

    def entry(e: dict[str, Any]) -> bool:
        reaches = e.get("access") or e.get("gps") or e.get("camera") or e.get("presence")
        return not e.get("known") and bool(e.get("change") or (e.get("disabled") and reaches))

    apps = sum(1 for a in data["apps"] if a.get("change") and not a.get("known"))
    ways = sum(1 for i in data["inbound"] if i["state"] == "unsafe" and i.get("kind") != "webhooks")
    hooks = sum(
        1 for w in data["webhooks"] if not w["local_only"] and w.get("enabled") is not False
    )
    return sum(map(entry, data["entries"])) + apps + ways + hooks


def _credentials_todo(data: dict[str, Any]) -> int:
    """A login to renew, values kept while switched off, newly stored ones, empty fields not meant so."""

    def due(row: dict[str, Any]) -> bool:
        values = [bool(f.get("set")) for f in row["fields"]]
        if row["reauth"] or row.get("secret_new") or (row["disabled"] and any(values)):
            return True
        return not row["disabled"] and not all(values) and not row.get("gap_known")

    return sum(map(due, data["entries"]))


def _persons_todo(data: dict[str, Any]) -> int:
    """Persons and accounts something does not fit about, each once, the views and the tokens."""
    tokens = [t for t in data.get("tokens") or [] if t.get("old") or not t.get("account_active")]
    stale = {t.get("account_id") for t in tokens}

    def off(user: dict[str, Any] | None) -> bool:
        if user is None:
            return False
        no_mfa = user.get("active") and user.get("admin") and not user.get("mfa")
        unused = user.get("inactive") and (user.get("admin") or user.get("token_count"))
        return bool(no_mfa or unused)

    users = {u["id"]: u for u in data.get("accounts") or []}
    linked = {p["account_id"] for p in data["persons"] if p["account_id"]}
    people = sum(
        1
        for p in data["persons"]
        if p["flags"]
        or off(users.get(p["account_id"]))
        or (p["account_id"] and p["account_id"] in stale)
    )
    alone = sum(1 for key, u in users.items() if key not in linked and (off(u) or key in stale))
    return people + alone + len(tokens) + len(data["hidden_views"])


async def view_counts(
    scanner: Any, hass: HomeAssistant, snapshot: dict[str, Any]
) -> tuple[dict[str, int], dict[str, int]]:
    """Counts by view id, for the classic and for the rebuilt pages; a view that cannot be read is
    left out, so the bar shows no number. What is new or meant so is only looked at."""
    counts: dict[str, int] = {}
    todo: dict[str, int] = {}
    now = datetime.now(UTC)
    state = scanner.access_state.peek()

    async def one(name: str, read: Any) -> None:
        try:
            found = await read()
        except Exception as err:  # noqa: BLE001 - one view never fails the scan
            _LOGGER.debug("Count of %s skipped: %s", name, type(err).__name__)
            return
        counts[name] = found[0]
        if found[1] is not None:
            todo[name] = found[1]

    async def exposure_count() -> tuple[int, int]:
        found = exposure(hass, snapshot)
        scanner.exposure_known.annotate(found, now)
        return len(found["findings"]), _exposure_todo(found)

    async def dataflow_count() -> tuple[int, int]:
        data = await access_report(hass, scanner.ignored, access_automations(scanner, snapshot))
        state.annotate(data["entries"], now)
        state.annotate_apps(data["apps"], now)
        return _dataflow(data), _dataflow_todo(data)

    async def credentials_count() -> tuple[int, int]:
        data = await sensitive_fields(hass)
        state.annotate_secrets(data["entries"], now)
        return _credentials(data), _credentials_todo(data)

    async def persons_count() -> tuple[int, int]:
        data = await scanner.persons_report(snapshot)
        return _persons(data), _persons_todo(data)

    async def runs_count() -> tuple[int, None]:
        data = await runs_report(scanner, snapshot)
        return sum(1 for row in data.get("items", []) if row["findings"]), None

    await one("exposure", exposure_count)
    await one("dataflow", dataflow_count)
    await one("secrets", credentials_count)
    await one("persons", persons_count)
    await one("runs", runs_count)
    return counts, todo
