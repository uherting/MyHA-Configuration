"""How urgent a finding is, in the words of the user: look now, when you get to it, or it can wait.

The urgency comes from what hangs on the object (``reach``), never from how long a fault has
lasted. The length of an outage only decides whether Housekeeper still waits (``watching``,
until ``watch_until``) and whether it is off for good (``long_off``, for the guided cleanup).

- ``reach``: ``safety`` (something critical, itself or what lives on it), ``active`` (an automation or
  script that is on uses it, also through a helper, group, scene or place, or a helper regulates with
  it), ``visible`` (only dashboards, things that are off, an automation that loses just one of several,
  the settings of an integration, a voice assistant or HomeKit) or ``none`` (no use found). A device,
  integration or app has at least the reach of the outages that hang on it, a device also that of its gone
  entities that are still needed.
- ``urgency``: ``now`` for safety and active use, ``soon`` for visible use, ``whenever`` when no use
  is found. A guess (``entity.stale``, a duplicate, a value that is normal at times) with active use
  is ``soon``, not ``now``; safety outweighs a guess. An integration that does not load and a stopped
  app are at least ``soon``: once their wait is over, they do not come back by themselves. What is
  left over (topic ``unneeded``) is always ``whenever``. What the user has put aside (ignored) lifts
  nothing above it. A safety sensor that is often unknown for a while (``pattern_kept``) is ``soon`` for its
  first day (the third threshold), and so is a device or integration that is safety only because of it.
- ``still_needed``: a gone entity (``GONE_RULES``) that something on uses (``now``), or that is safety and has no
  working twin (``soon``), is no leftover: its topic is ``down``.
- ``watching``: an outage that can come back by itself (an integration Home Assistant retries, an
  app its watchdog restarts) is watched for a while first, 4 hours (the second threshold) when
  something active hangs on it, a day (the third) otherwise; safety, a setup error and an
  integration paused on purpose are never watched. An entity not provided is watched a day: some
  integrations add their entities only with the first event after a start; one that is safety and still needed
  is watched 4 hours, the one exception to "safety is never watched". One that came back by itself
  after earlier restarts (``after_start``) is watched twice as long as the longest of those, at most the
  fourth threshold, and then carries ``waits_longer``.
- ``switch_off``: the device is of a kind people switch off (a TV, a computer, a printer, a washing machine, a
  device the router only sees while it is on: it has a device tracker and no firmware update, so the router and
  its repeaters do not count). Its outage is watched a day even when something active uses it,
  it calls for no one "now" (unless it is safety), and the guided cleanup asks about it in stage 2 when nothing
  uses it (one in use stays among those to look at). It counts only when all integrations of the device are on
  the list; an entity goes by its device.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timedelta
from typing import Any, Final

from .certainty import GUESSED, level_of
from .finding_topics import UNNEEDED, topic_for, topic_of
from .impact import APP_RULE, DEVICE_RULE, ENTITY_OUTAGE_RULES, OUTAGE_RULE, REAUTH_RULE
from .outage_levels import DIRECT_ENTRY_STATES, Levels

URGENCY_RANK: Final = {"none": 0, "whenever": 1, "soon": 2, "now": 3}
REACH_RANK: Final = {"none": 0, "visible": 1, "active": 2, "safety": 3}
# What it acts on; says nothing about safety while the automation or script is switched off.
ACTING_FACTS: Final = frozenset({"target_critical", "controls_critical"})
SAFETY_FACTS: Final = ACTING_FACTS | {"critical", "feeds_critical"}
ACTIVE_FACTS: Final = frozenset(
    {
        "used_by_active",
        "used_indirectly",
        "runs_active",
        "runs_failing",
        "rejected",
        "blueprint_shared",
        "no_restart",
    }
)
VISIBLE_FACTS: Final = frozenset(
    {
        "on_dashboards",
        "used_in_part",
        "shown_indirectly",
        "many_dependents",
        "runs_inactive",
        "voice",
        "in_integration",
        "silent_gap",
        "voice_assistant",
        "voice_devices",
        "voice_command",
    }
)
# An automation that does not fire breaks nothing: what it guards does not make it urgent.
IDLE_RULES: Final = frozenset({"automation.never_triggered", "automation.stale"})
# At least "soon": these do not heal by themselves and stop everything below them.
FLOOR_RULES: Final = frozenset({OUTAGE_RULE, REAUTH_RULE, APP_RULE})
# Outages that often come back by themselves: watched before they count.
HEALING_RULES: Final = frozenset({*ENTITY_OUTAGE_RULES, DEVICE_RULE, OUTAGE_RULE, APP_RULE})
NOT_PROVIDED_RULE: Final = "entity.not_provided"
# An entity that is gone for good: a leftover, unless something still needs it.
GONE_RULES: Final = frozenset(
    {
        NOT_PROVIDED_RULE,
        "entity.state_missing",
        "entity.device_missing",
        "entity.config_entry_missing",
    }
)
HINT_RULES: Final = frozenset(
    {"config_entry.missing_attribute", "device.not_seen", "device.mqtt_silent"}
)
# Integrations whose devices are switched off as a rule; kept short and named, a domain alone (media_player) says too
# little: a speaker is meant to run.
SWITCH_OFF_INTEGRATIONS: Final = frozenset(
    {
        # TVs, receivers and consoles
        "androidtv",
        "androidtv_remote",
        "apple_tv",
        "braviatv",
        "dlna_dmr",
        "enigma2",
        "kodi",
        "panasonic_viera",
        "philips_js",
        "playstation_network",
        "samsungtv",
        "vizio",
        "webostv",
        "xbox",
        # computers and printers, 3D printers included
        "bambu_lab",
        "brother",
        "moonraker",
        "octoprint",
        "prusalink",
        "hass_agent",
        "ipp",
        "lnxlink",
        "system_bridge",
        # household appliances
        "home_connect",
        "home_connect_alt",
        "homeconnect",
        "homeconnect_ws",
        "lg_thinq",
        "miele",
        "smartthinq_sensors",
        # devices a router only sees while they are on, see ``ROUTER_INTEGRATIONS``
        "fritz",
        "fritzbox_network",
    }
)
# These also bring the router and its repeaters, which are meant to run.
ROUTER_INTEGRATIONS: Final = frozenset({"fritz", "fritzbox_network"})
# A repeater that comes in through the router has no firmware entity of its own; its name is all that tells.
NETWORK_PARTS: Final = ("repeater", "powerline")


def _own_reach(finding: dict[str, Any]) -> str:
    if finding["rule_id"] in IDLE_RULES:
        return "none"
    facts = {fact["fact"] for fact in finding.get("impact_facts") or []}
    # Home Assistant exposes media players to Assist unasked: for a device people switch off that says nothing.
    if finding.get("switch_off"):
        facts.discard("voice")
    if any(fact.get("off") for fact in finding.get("impact_facts") or []):
        facts -= ACTING_FACTS
    if facts & SAFETY_FACTS:
        return "safety"
    if facts & ACTIVE_FACTS:
        return "active"
    if facts & VISIBLE_FACTS:
        return "visible"
    return "none"


def _in_use(finding: dict[str, Any]) -> bool:
    """Whether something on uses the object, directly or through a helper, group or scene."""
    return any(
        fact["fact"] in ("used_by_active", "used_indirectly")
        for fact in finding.get("impact_facts") or []
    )


def _still_needed(finding: dict[str, Any], by_key: dict[str, dict[str, Any]]) -> bool:
    """Whether a gone entity is missed. Beside a working twin only its use counts: else every old lock entry
    would ask for a look."""
    if finding["rule_id"] not in GONE_RULES:
        return False
    if _in_use(finding):
        return True
    entity = by_key.get(f"entity:{finding['object_id']}") or {}
    return finding["reach"] == "safety" and not entity.get("duplicate_of")


def _guess(finding: dict[str, Any]) -> bool:
    return level_of(finding) == GUESSED or bool(finding.get("value_at_times"))


def _heals(finding: dict[str, Any]) -> bool:
    if finding["rule_id"] not in HEALING_RULES:
        return False
    if finding["rule_id"] == OUTAGE_RULE:
        kind = ((finding.get("evidence") or [{}])[0]).get("kind")
        return kind not in DIRECT_ENTRY_STATES and kind != "paused"
    return True


def _since(finding: dict[str, Any]) -> datetime | None:
    try:
        return datetime.fromisoformat(finding.get("first_detected_at") or "")
    except (TypeError, ValueError):
        return None


def just_started(finding: dict[str, Any], now: datetime, hours: int) -> bool:
    """Whether a safety sensor that is often unknown for a while, as after a restart, has only just become so."""
    if finding["rule_id"] != "entity.state_unknown" or not finding.get("pattern_kept"):
        return False
    since = _since(finding)
    return since is not None and now - since < timedelta(hours=hours)


def linked_devices(devices: list[dict[str, Any]]) -> dict[str, list[str]]:
    """Per device the other devices of the same hardware: those that share a network address, over several steps.

    Home Assistant keeps one device per integration and only links them. Names say nothing here, Bluetooth is left
    out, and a disabled device takes no part. A device without such a twin has no entry.
    """
    groups: dict[str, set[str]] = {}
    by_mac: dict[str, str] = {}
    for device in devices:
        if device.get("disabled_by"):
            continue
        device_id = device["object_id"]
        for address in device.get("connections") or []:
            if not address.startswith("mac:"):
                continue
            other = by_mac.setdefault(address, device_id)
            if other == device_id:
                continue
            group = groups.get(other, {other}) | groups.get(device_id, {device_id})
            for member in group:
                groups[member] = group
    return {device_id: sorted(group - {device_id}) for device_id, group in groups.items()}


def _domains(device: dict[str, Any], by_key: dict[str, dict[str, Any]]) -> set[Any]:
    return {
        (by_key.get(f"config_entry:{entry}") or {}).get("domain")
        for entry in device.get("config_entry_ids") or []
    }


def _switch_off_device(
    device_id: str | None, by_key: dict[str, dict[str, Any]], parts: dict[str, set[str]]
) -> bool:
    """Whether a device is of a kind people switch off: every integration it belongs to is one of
    ``SWITCH_OFF_INTEGRATIONS``. A router integration also adds its entry to devices it merely sees (a smart plug of
    another integration with the same network address); such a device does not count."""
    device = by_key.get(f"device:{device_id}") or {}
    domains = _domains(device, by_key)
    if not domains or not domains <= SWITCH_OFF_INTEGRATIONS:
        return False
    if domains <= ROUTER_INTEGRATIONS:
        # What the router sees of a device another integration brings goes by that one: the twin of a smart sensor
        # or a server is no thing to switch off.
        twins = [
            found
            for twin in device.get("linked") or []
            if (found := _domains(by_key.get(f"device:{twin}") or {}, by_key))
            and not found <= ROUTER_INTEGRATIONS
        ]
        if twins:
            return any(found <= SWITCH_OFF_INTEGRATIONS for found in twins)
        # Only seen by the router: tracked, without a firmware of its own the router looks after, and not a part
        # of the network by its name.
        names = " ".join(
            str(device.get(k) or "") for k in ("name", "original_name", "model")
        ).lower()
        if any(part in names for part in NETWORK_PARTS):
            return False
        kinds = parts.get(device_id or "", set())
        return "device_tracker" in kinds and "update" not in kinds
    return True


def _switch_off(
    finding: dict[str, Any], by_key: dict[str, dict[str, Any]], parts: dict[str, set[str]]
) -> bool:
    """Whether the outage is one of a device people switch off; an entity goes by its device, so a device and the
    outages that hang on it are rated alike."""
    if finding["rule_id"] == DEVICE_RULE:
        return _switch_off_device(finding["object_id"], by_key, parts)
    if finding["rule_id"] in ENTITY_OUTAGE_RULES:
        entity = by_key.get(f"entity:{finding['object_id']}") or {}
        if entity.get("device_id"):
            return _switch_off_device(entity["device_id"], by_key, parts)
        return entity.get("platform") in SWITCH_OFF_INTEGRATIONS - ROUTER_INTEGRATIONS
    return False


def _lift_reach(
    findings: list[dict[str, Any]],
    by_key: dict[str, dict[str, Any]],
) -> None:
    """A device, integration or app reaches at least as far as the outages that hang on it, a device also as far as
    its gone entities that are still needed."""

    def owner_of(field: str) -> Callable[[dict[str, Any]], str | None]:
        return lambda f: (by_key.get(f"entity:{f['object_id']}") or {}).get(field)

    def own_id(f: dict[str, Any]) -> str | None:
        return str(f["object_id"])

    steps = (
        (ENTITY_OUTAGE_RULES, owner_of("device_id"), (DEVICE_RULE,), own_id),
        (ENTITY_OUTAGE_RULES, owner_of("config_entry_id"), (OUTAGE_RULE, REAUTH_RULE), own_id),
        ((OUTAGE_RULE, REAUTH_RULE), own_id, (APP_RULE,), lambda f: f.get("affected_object")),
    )
    for below_rules, below_owner, above_rules, above_owner in steps:
        worst: dict[str, str] = {}
        firm: set[str] = set()  # something safety below does not wait
        for finding in findings:
            below = finding["rule_id"] in below_rules
            # A gone entity its device is still missed for: a note on the device would hide it too.
            below = below or (above_rules == (DEVICE_RULE,) and bool(finding.get("still_needed")))
            below = below and not finding.get("ignored")
            owner = below_owner(finding) if below else None
            if owner and REACH_RANK[finding["reach"]] > REACH_RANK[worst.get(owner, "none")]:
                worst[owner] = finding["reach"]
            # Use by a neighbour is none of it: if it calls, the causes raise the device.
            # A gone entity nothing uses is worth a look, but no alarm: neither is its device.
            unused = finding.get("still_needed") and not _in_use(finding)
            if (
                owner
                and finding["reach"] == "safety"
                and not finding.get("just_started")
                and not unused
            ):
                firm.add(owner)
        for finding in findings:
            owner = above_owner(finding) if finding["rule_id"] in above_rules else None
            if owner and REACH_RANK[worst.get(owner, "none")] > REACH_RANK[finding["reach"]]:
                own_calls = REACH_RANK[finding["reach"]] >= REACH_RANK["active"]
                finding["reach"] = worst[owner]
                finding["reach_lifted"] = True
                if worst[owner] == "safety" and owner not in firm and not own_calls:
                    finding["just_started"] = True


def is_hint(finding: dict[str, Any]) -> bool:
    """Whether a finding is only an observation; a silent device with something hanging on it is more."""
    if finding["rule_id"] == "device.mqtt_silent" and finding.get("reach") in ("safety", "active"):
        return False
    return finding["rule_id"] in HINT_RULES


def _urgency(finding: dict[str, Any]) -> str:
    if (
        is_hint(finding)
        or finding.get("runtime_created")
        or finding.get("topic", topic_of(finding["rule_id"])) == UNNEEDED
    ):
        return "whenever"
    reach = finding["reach"]
    level = {"safety": "now", "active": "now", "visible": "soon", "none": "whenever"}[reach]
    # A gone lock or detector that nothing on uses is worth a look, but no alarm.
    if finding.get("still_needed") and not _in_use(finding):
        level = "soon"
    # A guess does not call for you now; a stopped app that only inherits from below is no guess.
    if (
        level == "now"
        and reach == "active"
        and ((finding["guess"] and not finding.get("reach_lifted")) or finding.get("switch_off"))
    ):
        level = "soon"
    # One option of an integration is missing, the rest still works: use of any of its entities is no "now".
    if (
        level == "now"
        and finding["rule_id"] == "config_entry.missing_entity"
        and ((finding.get("evidence") or [{}])[0]).get("integration_settings")
    ):
        level = "soon"
    if level == "now" and finding.get("just_started"):
        level = "soon"
    if finding["rule_id"] in FLOOR_RULES and URGENCY_RANK[level] < URGENCY_RANK["soon"]:
        level = "soon"
    return level


def apply_urgency(
    objects: list[dict[str, Any]],
    findings: list[dict[str, Any]],
    now: datetime,
    levels: Levels,
) -> None:
    """Set ``reach``, ``guess``, ``urgency``, ``watching``, ``watch_until`` and ``long_off``.

    Call it after ``apply_impact``: it reads the facts behind the impact.
    """
    by_key = {f"{o['object_type']}:{o['object_id']}": o for o in objects}
    _, active_hours, other_hours, long_hours = levels
    # What kinds of entities each device has: a router and what it only sees differ in them.
    parts: dict[str, set[str]] = {}
    for item in objects:
        if item["object_type"] == "entity" and item.get("device_id"):
            parts.setdefault(item["device_id"], set()).add(item["object_id"].partition(".")[0])
    for finding in findings:
        for key in (
            "reach_lifted",
            "watch_until",
            "long_off",
            "switch_off",
            "urgency_from",
            "waits_longer",
            "still_needed",
        ):
            finding.pop(key, None)
        if _switch_off(finding, by_key, parts):
            finding["switch_off"] = True
        if just_started(finding, now, other_hours):
            finding["just_started"] = True
        finding["reach"] = _own_reach(finding)
        finding["guess"] = _guess(finding)
        if finding["rule_id"] in GONE_RULES:
            if _still_needed(finding, by_key):
                finding["still_needed"] = True
            finding["topic"] = topic_for(finding)
    _lift_reach(findings, by_key)
    for finding in findings:
        finding["urgency"] = _urgency(finding)
        finding["watching"] = False
        since = _since(finding)
        heals = _heals(finding)
        if not (heals or finding["rule_id"] == NOT_PROVIDED_RULE) or since is None:
            continue
        age = now - since
        if heals and age >= timedelta(hours=long_hours):
            finding["long_off"] = True
        safety = finding["reach"] == "safety"
        if safety and not finding.get("still_needed"):
            continue
        short = safety or (heals and finding["reach"] == "active" and not finding.get("switch_off"))
        grace = timedelta(hours=active_hours if short else other_hours)
        # What came back by itself after earlier restarts is given the time it took then.
        learned = finding.get("after_start")
        if learned and not safety and learned["last"] < long_hours * 3600:
            longer = min(timedelta(seconds=2 * learned["longest"]), timedelta(hours=long_hours))
            if longer > grace:
                grace = longer
                finding["waits_longer"] = age < grace
        if age < grace:
            finding["watching"] = True
            finding["watch_until"] = (since + grace).isoformat()
    # An automation that does nothing because of an outage waits as long as the outage does, unless it guards
    # something: safety is never watched.
    waits = {
        f["object_id"]: f["watch_until"]
        for f in findings
        if f.get("watching") and f["rule_id"].startswith("entity.")
    }
    for finding in findings:
        finding.pop("reach_lifted", None)
        finding.pop("just_started", None)
        until = [waits[e] for e in finding.get("needs", ()) if e in waits]
        if until and finding["reach"] != "safety":
            finding["watching"], finding["watch_until"] = True, max(until)


def quiet(finding: dict[str, Any]) -> bool:
    """Whether a finding is no news yet: watched, still waiting before it counts, or only a hint."""
    return bool(
        finding.get("watching") or finding.get("waiting") or finding.get("runtime_created")
    ) or is_hint(finding)


def chain_keys(cause: dict[str, Any], causes: dict[str, dict[str, Any]]) -> list[str]:
    """Everything that hangs below a cause: its follow-ups, and the causes under it with theirs (a device
    under an integration, an integration under an app)."""
    keys = list(cause.get("follower_keys", []))
    for child_id in cause.get("child_ids", []):
        if child := causes.get(child_id):
            if child.get("finding_key"):
                keys.append(child["finding_key"])
            keys += chain_keys(child, causes)
    return keys


def follows_cause(finding: dict[str, Any], causes: dict[str, dict[str, Any]]) -> bool:
    """Whether a finding counts with a cause: its own or one further up has a finding of its own and is not
    only watched itself.

    A chain is one item to look at, as the panel counts it; while a cause is only watched, what hangs on it
    stands on its own, unless something further up takes it.
    """
    cause = causes.get(finding.get("cause_id") or "")
    for _ in range(len(causes)):
        if not cause:
            break
        if cause.get("finding_key") not in (None, finding["key"]) and not cause.get("watching"):
            return True
        cause = causes.get(cause.get("parent_id") or "")
    return False


def counts(finding: dict[str, Any]) -> bool:
    """Whether a finding asks for attention: shown, not watched, and more than "can wait"."""
    return (
        not finding.get("ignored")
        and not finding.get("watching")
        and finding.get("urgency") in ("now", "soon")
    )


def is_now(finding: dict[str, Any]) -> bool:
    """Whether a finding is "look now": shown, not watched, urgency ``now``."""
    return (
        not finding.get("ignored")
        and not finding.get("watching")
        and finding.get("urgency") == "now"
    )


def top_urgency(items: list[dict[str, Any]]) -> str:
    """The most urgent of these findings that are not watched."""
    return max(
        (f.get("urgency") or "none" for f in items if not f.get("watching")),
        default="none",
        key=URGENCY_RANK.__getitem__,
    )
