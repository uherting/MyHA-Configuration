"""A message to the phone when something that matters for safety is out. Off until you switch it on.

Told is what stands under "look now": an outage with a safety reach (a smoke detector, a lock, what feeds
them), and an automation that watches over such a thing and does not work. One that only switches it is not
told. A chain is one message, at its cause. The message goes to the phones chosen in the settings and always
to Home Assistant too: the notify action of a phone does not say whether the push arrived.

What was told is kept per object, not per finding: an outage that changes its kind (unavailable, unknown, not
provided after a restart) is still the same one.
"""

from __future__ import annotations

import asyncio
import copy
import logging
import re
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from typing import Any, Final
from urllib.parse import quote

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from homeassistant.util import slugify

from .automation_blocked import dead_entities
from .causes import counts as says_something
from .const import DOMAIN, PANEL_URL, SAFETY_NOTIFY_STORAGE_KEY, STORAGE_VERSION
from .entry_name import entry_name
from .impact import APP_RULE, DEVICE_RULE, ENTITY_OUTAGE_RULES, OUTAGE_RULE, REAUTH_RULE
from .monitor import MONITOR_REASONS
from .texts import localize, pick
from .urgency import GONE_RULES, chain_keys, follows_cause, is_now

_LOGGER = logging.getLogger(__name__)

SAVE_DELAY = 5
COOLDOWN: Final = timedelta(hours=4)  # what comes and goes is told again after this at the earliest
LISTED = 5
# Out, whether a finding says so right now or not: some are raised only a while after a restart.
DOWN: Final = frozenset({"unavailable", "unknown", "orphaned", "problem"})
TAG = f"{DOMAIN}_safety"  # one message on the phone: a later one takes its place
CLEAR: Final[dict[str, Any]] = {"message": "clear_notification", "data": {"tag": TAG}}
PHONE_DOMAIN = "mobile_app"
OUTAGES: Final = frozenset(
    {*ENTITY_OUTAGE_RULES, *GONE_RULES, DEVICE_RULE, OUTAGE_RULE, REAUTH_RULE, APP_RULE}
    | {"device.mqtt_silent"}
)
# An automation that does not do its job; it counts when it watches over something safety-related.
WATCHER_RULES: Final = frozenset(
    f"automation.{rule}"
    for rule in (
        "rejected",
        "blocked",
        "dead_actions",
        "dead_condition",
        "never_ok",
        "run_failing",
        "missing_service",
    )
)
TEXTS: dict[str, dict[str, str]] = {
    "de": {
        "title_down": "Sicherheitsrelevantes ausgefallen",
        "title_broken": "Automation funktioniert nicht",
        "title_back": "Wieder da",
        "title_works": "Funktioniert wieder",
        "title_test": "Testmeldung von Housekeeper",
        "test": "So sieht eine Meldung aus, wenn etwas Sicherheitsrelevantes ausfällt.",
        "down": "{names} ist ausgefallen.",
        "down_many": "Ausgefallen: {names}.",
        "cause": "{cause} ist ausgefallen. Betroffen: {names}.",
        "broken": "{names}: {reason}.",
        "open": "Weiterhin offen: {names}.",
        "back": "Wieder da: {names}.",
        "works": "Funktioniert wieder: {names}.",
        "more": "{names} und {n} weitere",
        "link": "In Housekeeper öffnen",
    },
    "en": {
        "title_down": "Something safety-related is down",
        "title_broken": "Automation does not work",
        "title_back": "Back again",
        "title_works": "Works again",
        "title_test": "Test message from Housekeeper",
        "test": "This is what a message looks like when something safety-related goes down.",
        "down": "{names} is down.",
        "down_many": "Down: {names}.",
        "cause": "{cause} is down. Affected: {names}.",
        "broken": "{names}: {reason}.",
        "open": "Still open: {names}.",
        "back": "Back again: {names}.",
        "works": "Works again: {names}.",
        "more": "{names} and {n} more",
        "link": "Open in Housekeeper",
    },
}
localize("safety_notify.TEXTS", TEXTS)


@dataclass
class Change:
    """What to tell: objects as ``type:id``. With nothing in ``new`` and ``back`` something was only put aside."""

    new: list[str] = field(default_factory=list)
    back: list[str] = field(default_factory=list)
    open: list[str] = field(default_factory=list)
    heads: dict[str, str] = field(default_factory=dict)  # object -> key of the finding to name


def _object_key(finding: dict[str, Any]) -> str:
    return f"{finding['rule_id'].partition('.')[0]}:{finding['object_id']}"


def concerns_safety(finding: dict[str, Any]) -> bool:
    """Whether a finding is an outage that matters for safety, or an automation that watches over such a
    thing and does not work."""
    if finding["rule_id"] in OUTAGES:
        return finding.get("reach") == "safety"
    if finding["rule_id"] not in WATCHER_RULES:
        return False
    return bool(finding.get("guards_safety")) or any(
        fact["fact"] == "critical" for fact in finding.get("impact_facts") or []
    )


def _held(findings: list[dict[str, Any]], ignored: bool = False) -> set[str]:
    """The objects with such a finding, whatever its urgency is right now."""
    return {
        _object_key(f) for f in findings if bool(f.get("ignored")) == ignored and concerns_safety(f)
    }


def _heads_above(finding: dict[str, Any], causes: dict[str, dict[str, Any]]) -> set[str]:
    """The findings of the causes a finding hangs on, up to the top."""
    keys: set[str] = set()
    cause = causes.get(finding.get("cause_id") or "")
    for _ in range(len(causes)):
        if not cause:
            break
        if cause.get("finding_key") and not cause.get("watching"):
            keys.add(cause["finding_key"])
        cause = causes.get(cause.get("parent_id") or "")
    return keys - {finding["key"]}


def _conditions(snapshot: dict[str, Any]) -> dict[str, str]:
    """Object -> its status. A device counts as active as long as it has entities, so it takes theirs."""
    raised = _raised(snapshot["findings"])
    used: set[str | None] = set()
    alive: set[str | None] = set()
    for item in snapshot["objects"]:
        if item["object_type"] != "entity":
            continue
        if says_something(item):
            used.add(item.get("device_id"))
            if item.get("status") == "active":
                alive.add(item.get("device_id"))
        elif item.get("status") == "orphaned" and item["object_id"] not in raised:
            used.add(item.get("device_id"))  # not provided yet after a restart
    result = {}
    for item in snapshot["objects"]:
        status, object_id = item.get("status") or "", item["object_id"]
        if item.get("state") == "unavailable" and status != "disabled":
            status = "unavailable"
        elif item["object_type"] == "device" and status == "active" and object_id not in alive:
            status = "unavailable" if object_id in used else "disabled"
        result[f"{item['object_type']}:{object_id}"] = status
    return result


def _waits_for(findings: list[dict[str, Any]]) -> dict[str, list[list[str]]]:
    """Object -> what it needs to work, for those whose own status does not tell: of each group one is enough."""
    result: dict[str, list[list[str]]] = {}
    for finding in findings:
        if finding["rule_id"] in WATCHER_RULES and finding.get("needs"):
            group = [f"entity:{entity_id}" for entity_id in finding["needs"]]
        elif finding["rule_id"] == APP_RULE and finding.get("affected_object"):
            group = [f"{OUTAGE_RULE.partition('.')[0]}:{finding['affected_object']}"]
        else:
            continue
        result.setdefault(_object_key(finding), []).append(group)
    return {key: sorted(groups) for key, groups in result.items()}


def _raised(findings: list[dict[str, Any]]) -> set[str]:
    """The entities with a finding of their own; right after a restart some have none yet."""
    return {f["object_id"] for f in findings if f["rule_id"].startswith("entity.")}


def _works(
    groups: list[list[str]] | None, conditions: dict[str, str], snapshot: dict[str, Any]
) -> bool | None:
    """Whether what an object needs is there again; ``None`` when nobody can tell any more."""
    if groups is None:  # noted by a version that did not write it down
        return None
    findings = snapshot["findings"]
    # A scan looks for dead entities before it knows what is put aside.
    dead = dead_entities([{**f, "ignored": False} for f in findings], snapshot["objects"])
    raised = _raised(findings)
    result: bool | None = True
    for group in groups:
        ids = {key.partition(":")[2] for key in group}
        # All of them are known to be out, and still the object has no finding: it was changed.
        if any(conditions.get(key) == "active" for key in group) or ids <= dead:
            continue
        if any(
            conditions.get(key) in DOWN and key.partition(":")[2] not in raised for key in group
        ):
            return False
        result = None  # removed, switched off, or waiting for a value
    return result


def _late_owners(snapshot: dict[str, Any]) -> set[str]:
    """What has an entity that is out but has no finding yet: how far it reaches is not known so far."""
    raised = _raised(snapshot["findings"])
    late = {
        f"{kind}:{item[field]}"
        for item in snapshot["objects"]
        if item["object_type"] == "entity"
        and item.get("status") in DOWN
        and says_something(item)
        and item["object_id"] not in raised
        for kind, field in (("device", "device_id"), ("config_entry", "config_entry_id"))
        if item.get(field)
    }
    apps = {
        _object_key(f)
        for f in snapshot["findings"]
        if f["rule_id"] == APP_RULE and f"config_entry:{f.get('affected_object')}" in late
    }
    return late | apps


def alarms(snapshot: dict[str, Any]) -> dict[str, str]:
    """Object -> the finding to name it under: its own, or that of the cause it hangs on."""
    findings = snapshot["findings"]
    causes = {c["id"]: c for c in snapshot.get("causes", [])}
    heads = {c["finding_key"]: c for c in causes.values() if c.get("finding_key")}
    by_key = {f["key"]: f for f in findings}
    held = _held(findings)
    result: dict[str, str] = {}
    urgent = [f for f in findings if is_now(f) and concerns_safety(f)]
    # From the top down, so a cause comes before what hangs on it. That stands on its own when no cause
    # above it is told.
    for finding in sorted(urgent, key=lambda f: len(_heads_above(f, causes))):
        if follows_cause(finding, causes) and _heads_above(finding, causes) & set(result.values()):
            continue
        needs = finding.get("needs") or []
        if (
            finding["rule_id"] == "automation.blocked"
            and needs
            and all(f"entity:{entity_id}" in held for entity_id in needs)
        ):
            continue  # the detector itself is told, that says it all
        cause = heads.get(finding["key"])
        below = [by_key[k] for k in chain_keys(cause, causes) if k in by_key] if cause else []
        members = [
            _object_key(f)
            for f in below
            if f["rule_id"].startswith("entity.") and is_now(f) and concerns_safety(f)
        ]
        for key in members or [_object_key(finding)]:
            result.setdefault(key, finding["key"])
    return result


def _groups(item: dict[str, Any]) -> list[list[str]] | None:
    """The stored ``needs``; ``None`` when a version wrote them that did not know them all."""
    groups = item.get("needs")
    if "known" not in item or not isinstance(groups, list):
        return None
    return [[k for k in group if isinstance(k, str)] for group in groups if isinstance(group, list)]


class SafetyNotify:
    """The switch, the chosen phones and what was told already."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, SAFETY_NOTIFY_STORAGE_KEY)
        self.enabled = False
        self.phones: list[str] = []
        self._sending = asyncio.Lock()  # an older message must not take the place of a newer one
        # object -> {"at": when it was noted, "open": still so, "told": a message named it,
        # "known": there when the message was switched on, "needs": see _waits_for}
        self.items: dict[str, dict[str, Any]] = {}
        self._primed = True  # False: what the next full scan finds was there before

    async def async_load(self) -> None:
        data = await self._store.async_load()
        if not isinstance(data, dict):
            return
        self.enabled = data.get("enabled") is True
        self._primed = data.get("primed") is not False
        phones, items = data.get("phones"), data.get("items")
        self.phones = [
            phone
            for phone in (phones if isinstance(phones, list) else [])
            if isinstance(phone, str) and phone.startswith(f"notify.{PHONE_DOMAIN}_")
        ]
        for key, item in items.items() if isinstance(items, dict) else ():
            at = item.get("at") if isinstance(item, dict) else None
            when = dt_util.parse_datetime(at) if isinstance(at, str) else None
            if when is not None and when.tzinfo is not None:
                self.items[key] = {
                    "at": at,
                    "open": item.get("open") is True,
                    "told": item.get("told") is True,
                    "known": item.get("known") is True,
                    "needs": _groups(item),
                }

    @property
    def open(self) -> list[str]:
        return [key for key, item in self.items.items() if item["open"]]

    @property
    def existing(self) -> int:
        """How many were out already when the message was switched on."""
        return sum(item["open"] and item["known"] for item in self.items.values())

    def set(self, enabled: bool, phones: list[str], snapshot: dict[str, Any] | None) -> None:
        """Switch the message and choose the phones; switching it on tells nothing about what is there."""
        if enabled != self.enabled:
            self.items = {}
            self._primed = True
            if enabled:
                self._primed = snapshot is not None and not snapshot["meta"].get("preliminary")
                if snapshot is not None and self._primed:
                    self._note_existing(snapshot, datetime.now(UTC))
        self.enabled = enabled
        self.phones = list(dict.fromkeys(phones))
        self._save()

    def _note_existing(self, snapshot: dict[str, Any], now: datetime) -> None:
        waits_for = _waits_for(snapshot["findings"])
        for key in alarms(snapshot):
            self.items[key] = self._item(now, waits_for.get(key, []), known=True)

    @staticmethod
    def _item(now: datetime, needs: list[list[str]], *, known: bool = False) -> dict[str, Any]:
        return {"at": now.isoformat(), "open": True, "told": False, "known": known, "needs": needs}

    def observe(
        self,
        snapshot: dict[str, Any],
        now: datetime,
        unread: Callable[[str], bool] = lambda key: False,
    ) -> Change | None:
        """What is new or back since the last scan; ``None`` when there is nothing to tell.

        A finding that is missing says little: right after a restart some are not raised yet. So an outage ends
        with its object, not with its finding. ``unread`` tells which objects this scan could not judge.
        """
        if not self.enabled:
            return None
        if not self._primed:
            self._primed = True
            self._note_existing(snapshot, now)
            self._save()
            return None
        findings = snapshot["findings"]
        held, hidden = _held(findings), _held(findings, ignored=True)
        # Still out, but no safety matter any more (a label was taken away, say).
        demoted = {
            _object_key(f) for f in findings if f["rule_id"] in OUTAGES | WATCHER_RULES
        } - held
        demoted -= _late_owners(snapshot)
        waits_for, conditions = _waits_for(findings), _conditions(snapshot)
        before = copy.deepcopy(self.items)
        change, dropped = Change(heads=alarms(snapshot)), False
        for key, item in list(self.items.items()):
            condition = conditions.get(key)
            if key in held:
                item["needs"] = waits_for.get(key, [])
            aside = key in hidden or key in demoted
            # An automation is switched on all the time and an app may stay stopped: what they need tells.
            asks = key.startswith("automation:") or (
                key.startswith("app:") and condition != "active"
            )
            works = _works(item["needs"], conditions, snapshot) if asks else True
            ended = aside or not (condition in DOWN or works is False or unread(key))
            if item["open"] and key not in held and ended:
                item["open"] = False
                # Put aside, removed or switched off is over, but not "back".
                if item["told"] and condition == "active" and works and not aside:
                    change.back.append(key)
                else:
                    dropped = dropped or item["told"]
            over = now - datetime.fromisoformat(item["at"]) >= COOLDOWN
            # Out again so soon that no message named it: now it is new.
            unnamed = key in change.heads and not item["told"] and not item["known"]
            if over and (not item["open"] or unnamed):
                del self.items[key]
        for key in change.heads:
            if key not in self.items:  # neither open nor told about a short while ago
                self.items[key] = self._item(now, waits_for.get(key, []))
                change.new.append(key)
            elif not self.items[key]["open"]:
                needs = waits_for.get(key, [])
                self.items[key] |= {"open": True, "told": False, "known": False, "needs": needs}
        change.open = [key for key in self.open if key not in change.new]
        tell = bool(change.new or change.back or dropped)
        for key in (*change.new, *change.open) if tell else ():
            self.items[key]["told"] = True
        if self.items != before:
            self._save()
        return change if tell else None

    async def async_tell(
        self, hass: HomeAssistant, change: Change, snapshot: dict[str, Any]
    ) -> None:
        """Send a change, one after the other."""
        targets = list(self.phones)
        async with self._sending:
            await async_send(hass, change, snapshot, targets)

    async def async_clear(self, hass: HomeAssistant, targets: list[str]) -> None:
        """Take the message back from phones that are not chosen any more."""
        async with self._sending:
            await _push(hass, targets, CLEAR)

    @callback
    def renamed(self, old: str, new: str) -> None:
        """An entity got another id: it is the same outage."""
        for kind in ("entity", "automation"):
            if (item := self.items.pop(f"{kind}:{old}", None)) is not None:
                self.items[f"{kind}:{new}"] = item
                self._save()
        for item in self.items.values():
            for group in item["needs"] or []:
                if f"entity:{old}" in group:
                    group[group.index(f"entity:{old}")] = f"entity:{new}"
                    self._save()

    def _data(self) -> dict[str, Any]:
        return {
            "enabled": self.enabled,
            "phones": self.phones,
            "items": self.items,
            "primed": self._primed,
        }

    def _save(self) -> None:
        self._store.async_delay_save(self._data, SAVE_DELAY)


def phones(hass: HomeAssistant, chosen: list[str]) -> list[dict[str, Any]]:
    """The phones with the companion app that take messages, and chosen ones that are gone."""
    found: dict[str, dict[str, Any]] = {}
    for entry in hass.config_entries.async_entries(PHONE_DOMAIN):
        action = slugify(f"{PHONE_DOMAIN}_{entry.data.get('device_name') or entry.title}")
        if hass.services.has_service("notify", action):
            key = f"notify.{action}"
            found[key] = {"id": key, "name": entry_name(hass, entry), "available": True}
    for key in chosen:
        name = key.removeprefix(f"notify.{PHONE_DOMAIN}_").replace("_", " ")
        found.setdefault(key, {"id": key, "name": name, "available": False})
    return [{**phone, "chosen": phone["id"] in chosen} for phone in found.values()]


def _names(keys: list[str], snapshot: dict[str, Any], texts: dict[str, str]) -> str:
    """The names a person knows: an entity goes by its device, its own name is often only "Smoke"."""
    objects = {f"{o['object_type']}:{o['object_id']}": o for o in snapshot["objects"]}
    names: dict[str, None] = {}
    for key in keys:
        item = objects.get(key) or {}
        device = (
            objects.get(f"device:{item.get('device_id')}") if key.startswith("entity:") else None
        )
        name = (device or {}).get("name") or item.get("name") or key.partition(":")[2]
        names[" ".join(str(name).split())] = None
    listed = ", ".join(list(names)[:LISTED])
    more = len(names) - LISTED
    return texts["more"].format(names=listed, n=more) if more > 0 else listed


def compose(hass: HomeAssistant, change: Change, snapshot: dict[str, Any]) -> tuple[str, str]:
    """Title and text of a change."""
    texts, reasons = pick(hass, TEXTS), pick(hass, MONITOR_REASONS)
    findings = {f["key"]: f for f in snapshot["findings"]}
    lines: list[str] = []
    single: list[str] = []  # outages without a cause above them go into one sentence
    broken: list[str] = []
    grouped: dict[str, list[str]] = {}
    for key in change.new:
        grouped.setdefault(change.heads[key], []).append(key)
    for head, keys in grouped.items():
        finding = findings[head]
        own, names = _object_key(finding), _names(keys, snapshot, texts)
        if own.startswith("automation:"):
            reason = reasons.get(finding["rule_id"], reasons["broken_reference"])
            broken.append(texts["broken"].format(names=names, reason=reason))
        elif keys == [own] or names == _names([own], snapshot, texts):
            single += keys
        else:
            cause = _names([own], snapshot, texts)
            lines.append(texts["cause"].format(cause=cause, names=names))
    if single:
        names = _names(single, snapshot, texts)
        many = len({_names([key], snapshot, texts) for key in single}) > 1
        lines.append(texts["down_many" if many else "down"].format(names=names))
    title = texts["title_down"] if lines else texts["title_broken"]
    lines += broken
    back = [k for k in change.back if not k.startswith("automation:")]
    works = [k for k in change.back if k.startswith("automation:")]
    if not lines and (back or works):
        title = texts["title_back" if back else "title_works"]
    elif not lines and not all(k.startswith("automation:") for k in change.open):
        title = texts["title_down"]
    if back:
        lines.append(texts["back"].format(names=_names(back, snapshot, texts)))
    if works:
        lines.append(texts["works"].format(names=_names(works, snapshot, texts)))
    if change.open:
        lines.append(texts["open"].format(names=_names(change.open, snapshot, texts)))
    return title, " ".join(lines)


async def _push(hass: HomeAssistant, targets: list[str], payload: dict[str, Any]) -> list[str]:
    """Hand a message to each phone; returns those that could not even be asked."""

    async def one(target: str) -> bool:
        domain, _, action = target.partition(".")
        try:
            async with asyncio.timeout(30):
                await hass.services.async_call(domain, action, payload, blocking=True)
        except Exception as err:  # noqa: BLE001 - one phone must not keep the others from it
            _LOGGER.debug("A phone could not be told: %s", type(err).__name__)  # never its name
            return False
        return True

    done = await asyncio.gather(*(one(target) for target in targets))
    return [target for target, ok in zip(targets, done, strict=True) if not ok]


def _payload(title: str, message: str, path: str, *, urgent: bool) -> dict[str, Any]:
    data: dict[str, Any] = {"tag": TAG, "url": path, "clickAction": path}
    if urgent:  # at once also while the phone sleeps, but never through the silent switch
        data |= {"ttl": 0, "priority": "high", "push": {"interruption-level": "time-sensitive"}}
    return {"title": title, "message": message, "data": data}


async def async_send(
    hass: HomeAssistant, change: Change, snapshot: dict[str, Any], targets: list[str]
) -> list[str]:
    """Tell Home Assistant and the phones; returns the phones that could not be asked."""
    from homeassistant.components import persistent_notification

    if not (change.new or change.back or change.open):
        persistent_notification.async_dismiss(hass, TAG)
        return await _push(hass, targets, CLEAR)
    title, message = compose(hass, change, snapshot)
    path = f"/{PANEL_URL}?view=findingsNav"
    heads = {change.heads[key] for key in change.new}
    if len(heads) == 1:
        path += f"&finding={quote(heads.pop(), safe='')}"
    link = pick(hass, TEXTS)["link"]
    text = re.sub(r"([\\`*_\[\]()<>#|~!])", r"\\\1", message)
    persistent_notification.async_create(
        hass, f"{text} [{link}]({path})", title=title, notification_id=TAG
    )
    if not (change.new or change.back):
        return []  # something was put aside: no reason to let the phone ring again
    return await _push(hass, targets, _payload(title, message, path, urgent=bool(change.new)))


async def async_test(hass: HomeAssistant, targets: list[str]) -> list[str]:
    """Send the test message; returns the phones that could not be asked."""
    texts = pick(hass, TEXTS)
    payload = _payload(texts["title_test"], texts["test"], f"/{PANEL_URL}", urgent=True)
    payload["data"]["tag"] = f"{TAG}_test"  # it must not take the place of a real one
    return await _push(hass, targets, payload)
