"""What is new on the access page, and what was meant to be so.

Stored by Housekeeper only, per integration entry: the level it was given, when it was first seen
(empty for the first look: that is "before tracking", never new) and, when somebody said so, that
its access is meant to be so. Never a value, a detail of an access or a name, only the entry id and
a level. A level that rises lifts the decision, and a rise is shown for a while like a new entry.
The apps are kept apart in the same way (``app_seen``, ``app_known``); one the Supervisor does not
answer for has no level and changes nothing.
The credentials page keeps its own decisions apart (``secret_known``): the empty fields of an entry
that are meant to be so, with how many were empty then; more of them lifts the decision.
"""

from __future__ import annotations

import copy
from datetime import datetime, timedelta
from typing import Any, Literal

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import ACCESS_STATE_STORAGE_KEY, STORAGE_VERSION

SAVE_DELAY = 10
NEW_DAYS = 14  # how long an entry counts as new, or as risen
ITEM_LIMIT = 2000
REASON_LIMIT = 200  # characters
RANK = {"low": 0, "medium": 1, "high": 2}


def _text(value: Any) -> str:
    return value if isinstance(value, str) else ""


def _stamp(value: Any) -> str:
    """A stored time; one that cannot be compared (damaged, or without a zone) counts as none."""
    try:
        return value if datetime.fromisoformat(value).tzinfo else ""
    except (TypeError, ValueError):
        return ""


class AccessState:
    """Remember the level and first sight of each integration entry, and what is meant to be so."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, ACCESS_STATE_STORAGE_KEY)
        self._seen: dict[str, dict[str, str]] = {}
        self._known: dict[str, dict[str, str]] = {}
        self._app_seen: dict[str, dict[str, str]] = {}
        self._app_known: dict[str, dict[str, str]] = {}
        self._app_tracking = False  # until a first look at the apps
        self._secret_known: dict[str, dict[str, Any]] = {}
        self._secret_seen: dict[str, str] = {}  # first look at an entry that stores credentials
        self._secret_tracking = False  # until a first look at the credentials: nothing is new
        self._secret_empty: dict[str, int] = {}  # what the last look found; not saved
        self._tracking = False  # until a first look: what is found is "before tracking"
        self._peeking = False

    def peek(self) -> AccessState:
        """A copy to look with: it says what is new and what is meant so, and keeps nothing of it."""
        twin = copy.copy(self)
        for name in (
            "_seen",
            "_known",
            "_app_seen",
            "_app_known",
            "_secret_known",
            "_secret_seen",
            "_secret_empty",
        ):
            setattr(twin, name, copy.deepcopy(getattr(self, name)))
        twin._peeking = True
        return twin

    async def async_load(self) -> None:
        data = await self._store.async_load()
        if not isinstance(data, dict):
            return
        self._load(data.get("seen"), data.get("known"), self._seen, self._known, set(RANK))
        # An app may be seen without a level: the Supervisor did not answer for it yet.
        self._load(
            data.get("app_seen"),
            data.get("app_known"),
            self._app_seen,
            self._app_known,
            {"", *RANK},
        )
        self._app_tracking = data.get("app_tracking") is True
        raw = data.get("secret_known")
        for key, entry in (raw if isinstance(raw, dict) else {}).items():
            if (
                isinstance(key, str)
                and isinstance(entry, dict)
                and isinstance(entry.get("empty"), int)
            ):
                self._secret_known[key] = {"at": _stamp(entry.get("at")), "empty": entry["empty"]}
        seen = data.get("secret_seen")
        for key, at in (seen if isinstance(seen, dict) else {}).items():
            if isinstance(key, str):
                self._secret_seen[key] = _stamp(at)
        self._secret_tracking = data.get("secret_tracking") is True
        self._tracking = bool(self._seen)

    @staticmethod
    def _load(
        raw_seen: Any,
        raw_known: Any,
        seen: dict[str, dict[str, str]],
        known: dict[str, dict[str, str]],
        levels: set[str],
    ) -> None:
        for key, entry in (raw_seen if isinstance(raw_seen, dict) else {}).items():
            level = entry.get("level") if isinstance(entry, dict) else None
            if isinstance(key, str) and isinstance(level, str) and level in levels:
                seen[key] = {
                    "level": level,
                    "first": _stamp(entry.get("first")),
                    "raised": _stamp(entry.get("raised")),
                }
        for key, entry in (raw_known if isinstance(raw_known, dict) else {}).items():
            level = entry.get("level") if isinstance(entry, dict) else None
            if isinstance(key, str) and isinstance(level, str) and level in RANK:
                known[key] = {
                    "level": level,
                    "at": _stamp(entry.get("at")),
                    "reason": _text(entry.get("reason"))[:REASON_LIMIT],
                }

    def annotate(self, entries: list[dict[str, Any]], now: datetime) -> None:
        """Add ``change`` ("new" or "raised"), ``change_at`` and ``known`` to each entry, and note them."""
        rated = [(e["entry_id"], e) for e in entries if isinstance(e.get("entry_id"), str)]
        rated = [(key, e) for key, e in rated if e.get("risk") in RANK]
        changed = self._note(rated, self._seen, self._known, self._tracking, now)
        if not self._tracking or changed:
            self._tracking = True
            self._save()

    def annotate_apps(self, apps: list[dict[str, Any]], now: datetime) -> None:
        """The same for the apps. An empty list is no look: the Supervisor may just not answer."""
        if not apps:
            return
        changed = self._note(
            [(a["slug"], a) for a in apps], self._app_seen, self._app_known, self._app_tracking, now
        )
        if not self._app_tracking or changed:
            self._app_tracking = True
            self._save()

    def _note(
        self,
        rated: list[tuple[str, dict[str, Any]]],
        all_seen: dict[str, dict[str, str]],
        all_known: dict[str, dict[str, str]],
        tracking: bool,
        now: datetime,
    ) -> bool:
        """Compare each entry with what was seen, note it and say whether anything is to be saved."""
        changed = False
        for key, entry in rated:
            level = entry["risk"] or ""
            seen = all_seen.get(key)
            if seen is None:
                if len(all_seen) >= ITEM_LIMIT:
                    entry["change"] = entry["change_at"] = entry["known"] = None
                    continue
                seen = all_seen[key] = {
                    "level": level,
                    "first": now.isoformat() if tracking else "",
                    "raised": "",
                }
                changed = True
            elif level and level != seen["level"]:
                if seen["level"] and RANK[level] > RANK[seen["level"]]:
                    seen["raised"] = now.isoformat()
                seen["level"] = level
                changed = True
            known = all_known.get(key)
            if known and level and RANK[level] > RANK[known["level"]]:
                del all_known[key]
                known = None
                changed = True
            entry["known"] = {"at": known["at"], "reason": known["reason"]} if known else None
            entry["change"], entry["change_at"] = self._change(seen, level, now)
        present = {key for key, _ in rated}
        if present:
            for key in all_seen.keys() - present:
                del all_seen[key]
                all_known.pop(key, None)
                changed = True
        return changed

    @staticmethod
    def _recent(stamp: str, now: datetime) -> bool:
        try:
            return now - datetime.fromisoformat(stamp) <= timedelta(days=NEW_DAYS)
        except ValueError:
            return False

    @staticmethod
    def _change(seen: dict[str, str], level: str, now: datetime) -> tuple[str | None, str | None]:
        if level in ("", "low"):
            return None, None
        for kind, stamp in (("new", seen["first"]), ("raised", seen["raised"])):
            if stamp:
                try:
                    if now - datetime.fromisoformat(stamp) <= timedelta(days=NEW_DAYS):
                        return kind, stamp
                except ValueError:
                    continue
        return None, None

    def set_known(
        self,
        key: str,
        known: bool,
        reason: str,
        now: datetime,
        kind: Literal["entry", "app"] = "entry",
    ) -> bool:
        """Say that the access of an entry or app is meant to be so, or take that back; False for
        one that is unknown or was never rated."""
        store = self._app_known if kind == "app" else self._known
        seen = (self._app_seen if kind == "app" else self._seen).get(key)
        if seen is None or not seen["level"]:
            return False
        if known:
            store[key] = {
                "level": seen["level"],
                "at": now.isoformat(),
                "reason": reason[:REASON_LIMIT],
            }
        else:
            store.pop(key, None)
        self._save()
        return True

    def annotate_secrets(self, entries: list[dict[str, Any]], now: datetime) -> None:
        """Add ``gap_known`` (when its empty fields were said to be meant so) and ``secret_new``
        (since when it stores credentials, for ``NEW_DAYS``) to each credential entry."""
        changed = not self._secret_tracking
        tracking = self._secret_tracking  # the first look is before tracking: nothing is new
        self._secret_tracking = True
        for entry in entries:
            key, fields = entry.get("entry_id"), entry.get("fields")
            if not isinstance(key, str) or not isinstance(fields, list):
                continue
            empty = sum(1 for f in fields if f.get("set") is False)
            self._secret_empty[key] = empty
            known = self._secret_known.get(key)
            if known and empty > known["empty"]:
                del self._secret_known[key]
                known = None
                changed = True
            entry["gap_known"] = {"at": known["at"]} if known else None
            if fields and key not in self._secret_seen and len(self._secret_seen) < ITEM_LIMIT:
                self._secret_seen[key] = now.isoformat() if tracking else ""
                changed = True
            first = self._secret_seen.get(key, "")
            entry["secret_new"] = first if first and self._recent(first, now) else None
        present = {e.get("entry_id") for e in entries}
        if present:
            for key in self._secret_known.keys() - present:
                del self._secret_known[key]
                changed = True
            for key in self._secret_seen.keys() - present:
                del self._secret_seen[key]
                changed = True
        if changed:
            self._save()

    def set_secret_known(self, key: str, known: bool, now: datetime) -> bool:
        """Say that the empty fields of an entry are meant so, or take that back; False for an unknown entry."""
        empty = self._secret_empty.get(key)
        if empty is None:
            return False
        if known:
            self._secret_known[key] = {"at": now.isoformat(), "empty": empty}
        else:
            self._secret_known.pop(key, None)
        self._save()
        return True

    def _save(self) -> None:
        if self._peeking:
            return
        self._store.async_delay_save(
            lambda: {
                "seen": self._seen,
                "known": self._known,
                "app_seen": self._app_seen,
                "app_known": self._app_known,
                "app_tracking": self._app_tracking,
                "secret_known": self._secret_known,
                "secret_seen": self._secret_seen,
                "secret_tracking": self._secret_tracking,
            },
            SAVE_DELAY,
        )
