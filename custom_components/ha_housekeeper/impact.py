"""How much a finding matters, from what depends on the object and whether it is critical.

Only reads the objects and edges of the last scan. The answer is a level (high, medium, low, info)
with the facts behind it (an outage that has lasted under an hour is "info"), never a score: "used by 3 automations", "critical area". A missing target
of a lock automation ranks above an orphaned temperature sensor nobody uses.

An object is critical when it carries the label ``housekeeper_critical`` (itself, its device or
its area) or by its kind: locks, alarm panels, valves, sirens, garage doors and gates, and the
sensors for smoke, gas, carbon monoxide, water leaks and safety.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any, NamedTuple

from .usage import (
    CONSUMERS,
    CRITICAL_CLASSES,  # noqa: F401 - still importable from here
    CRITICAL_COVERS,  # noqa: F401 - still importable from here
    CRITICAL_DOMAINS,  # noqa: F401 - still importable from here
    USAGE,
    CallTarget,
    Use,
    _active_users,
    _kind_critical,
    aimed_at,
    critical_entities,
    critical_reason,
    indirect_use,
    settings_use,
)

MANY = 5  # this many dependents make a finding high on their own
FACT_LIMIT = 5
RANK = {"none": 0, "info": 1, "low": 2, "medium": 3, "high": 4}
OUTAGE_RULE = "config_entry.not_loaded"
REAUTH_RULE = "config_entry.reauth"
DEVICE_RULE = "device.down"
APP_RULE = "app.stopped_in_use"
ENTITY_OUTAGE_RULES = ("entity.state_unavailable", "entity.state_unknown")
# An automation that does not fire is not broken: guarding something critical (an alarm, a leak
# warning) is a reason for it to stay quiet, so criticality and many dependents do not raise these.
# References of things no object of the installation uses: what they break is known from the rule.
LOOSE_RULES = {
    "config_file.missing_file": ("high", "no_restart"),
    "config_file.missing_folder": ("medium", "silent_gap"),
    "assistant.missing_engine": ("medium", "voice_assistant"),
    "intent.missing_target": ("medium", "voice_command"),
}
DASHBOARD_RULES = frozenset(
    {"dashboard.missing_entity", "dashboard.missing_card", "dashboard.missing_service"}
)
IDLE_RULES = ("automation.never_triggered", "automation.stale")
# Facts a fact from indirect use goes behind, so that ``_limited`` does not cut it.
_AHEAD = ("critical", "feeds_critical", "target_critical", "controls_critical", "used_by_active")


class DeviceWeight(NamedTuple):
    """Why a device matters: what hangs on it directly or through its entities."""

    why: str | None  # why it counts as critical, see ``critical_reason``
    users: tuple[str, ...]  # the automations and scripts that are on and use it
    entities: frozenset[str]  # the entities that are critical or in use
    through: tuple[str, ...]  # what else uses it, through helpers, groups and scenes, or regulates
    via: str | None  # the first link to the first of ``through``
    steady: str  # its level without indirect use, which is no change for a "later"


def device_weights(
    objects: list[dict[str, Any]],
    edges: list[dict[str, Any]],
    indirect: dict[str, Use] | None = None,
) -> dict[str, DeviceWeight]:
    """Per device that is critical or in active use, what makes it so; the others have no entry.

    What an entity is used for in full counts, directly or indirectly; in part or on a dashboard not.
    """
    if indirect is None:
        indirect = indirect_use(objects, edges)
    by_key = {f"{o['object_type']}:{o['object_id']}": o for o in objects}
    users: dict[str, list[str]] = {}
    for edge in edges:
        if edge["relation"] in USAGE:
            users.setdefault(edge["target"], []).append(edge["source"])
    critical = critical_entities(objects)
    devices = {o["object_id"]: o for o in objects if o["object_type"] == "device"}
    areas = {o["object_id"]: o for o in objects if o["object_type"] == "area"}
    # Per device: whys, users, entities, indirect users with their via, whether something lives on it.
    found: dict[str, tuple[list[str], list[str], list[str], dict[str, str | None], list[str]]] = {}
    for o in objects:
        kind, object_id = o["object_type"], o["object_id"]
        device_id = {"device": object_id, "entity": o.get("device_id")}.get(kind)
        # What is switched off matters to nobody.
        if not device_id or (kind == "entity" and o.get("status") == "disabled"):
            continue
        # A device carries the critical label itself, entities or not.
        why = critical.get(object_id) if kind == "entity" else critical_reason(o, devices, areas)
        active = _active_users(users.get(f"{kind}:{object_id}", []), by_key)
        use = indirect.get(object_id) if kind == "entity" else None
        through = use.full + use.controls if use else ()
        feeds = use is not None and use.critical is not None
        if not why and not active and not through and not feeds:
            continue
        whys, sources, entities, others, fed = found.setdefault(device_id, ([], [], [], {}, []))
        whys += [why] if why else []
        sources += active
        entities += [object_id] if kind == "entity" else []
        fed += [object_id] if feeds else []
        for source in through:
            others.setdefault(source, use.via if use else None)
    weights: dict[str, DeviceWeight] = {}
    for device_id, (whys, sources, entities, others, fed) in found.items():
        through = tuple(source for source in others if source not in sources)
        weights[device_id] = DeviceWeight(
            next(iter(whys), "feeds" if fed else None),
            tuple(dict.fromkeys(sources)),
            frozenset(entities),
            through,
            others[through[0]] if through else None,
            "high" if whys else "medium" if sources else "low",
        )
    return weights


def important_devices(objects: list[dict[str, Any]], edges: list[dict[str, Any]]) -> frozenset[str]:
    """Devices that are critical themselves or through an entity, or that an active automation or script
    uses, directly or through an entity."""
    return frozenset(device_weights(objects, edges))


def apply_impact(
    objects: list[dict[str, Any]],
    edges: list[dict[str, Any]],
    findings: list[dict[str, Any]],
    weights: dict[str, DeviceWeight] | None = None,
    indirect: dict[str, Use] | None = None,
    aimed: list[CallTarget] | None = None,
) -> None:
    """Set ``impact`` and ``impact_facts`` on every finding. ``weights``: ``device_weights``,
    ``indirect``: ``indirect_use``, ``aimed``: ``aimed_at``, if known."""
    by_key = {f"{o['object_type']}:{o['object_id']}": o for o in objects}
    critical = critical_entities(objects)
    for o in objects:  # cleanup asks for a separate confirmation of critical objects
        o.pop("critical", None)
        if o["object_type"] == "entity" and o["object_id"] in critical:
            o["critical"] = critical[o["object_id"]]
    users: dict[str, list[str]] = {}
    controls: dict[str, list[str]] = {}
    provided: dict[str, list[str]] = {}
    for edge in edges:
        if edge["relation"] == "PROVIDES":
            provided.setdefault(edge["source"], []).append(edge["target"])
        if edge["relation"] not in USAGE:
            continue
        users.setdefault(edge["target"], []).append(edge["source"])
        if edge["relation"] == "TARGETS":
            controls.setdefault(edge["source"], []).append(edge["target"])
    if aimed is None:
        aimed = aimed_at(objects)
    through: dict[str, list[str]] = {}  # "lock the doors of the floor" controls its locks
    for reached in aimed:
        if reached.acts:
            through.setdefault(reached.user, []).append(f"entity:{reached.entity_id}")
    acted = controls | {user: controls.get(user, []) + found for user, found in through.items()}
    sharing: dict[tuple[str, str], int] = {}
    for o in objects:  # active users of one blueprint file
        path = o.get("blueprint")
        if (
            o["object_type"] in CONSUMERS
            and isinstance(path, str)
            and path
            and o.get("status") == "active"
        ):
            key = (o["object_type"], path)
            sharing[key] = sharing.get(key, 0) + 1
    if indirect is None:
        indirect = indirect_use(objects, edges, aimed)
    if weights is None:
        weights = device_weights(objects, edges, indirect)
    configured = settings_use(objects, edges)
    for finding in findings:
        used = users
        helper = f"config_entry:{finding['object_id']}"
        if finding["rule_id"] == "config_entry.missing_service" or (
            # The same for a gone entity in its settings, while the entry runs: it counts as far as what it
            # provides is used. An entry that is off or not loaded has no use.
            finding["rule_id"] == "config_entry.missing_entity"
            and (by_key.get(helper) or {}).get("status") == "active"
        ):
            # Nothing uses a helper itself: a dead action matters as much as the use of its entities.
            used = {helper: [s for e in provided.get(helper, []) for s in users.get(e, [])]}
        level, facts = _judge(finding, by_key, used, acted, critical, weights)
        # What it is without the age of an outage, indirect use and places: none is a change of the finding.
        # HomeKit and the settings of integrations are none either.
        steady = level
        own = f"{finding['rule_id'].split('.', 1)[0]}:{finding['object_id']}"
        if own in through or "homekit" in (by_key.get(own) or {}).get("exposed_to", ()):
            steady = _judge(finding, by_key, used, controls, critical, weights, bridges=False)[0]
        if finding["rule_id"].startswith("entity.") and finding["object_id"] in configured:
            facts.append({"fact": "in_integration", "id": configured[finding["object_id"]]})
            level = max(level, "low", key=RANK.__getitem__)
        if finding["rule_id"].endswith(".missing_blueprint"):
            level = _blueprint_shared(finding, by_key, sharing, level, facts)
            steady = _blueprint_shared(finding, by_key, sharing, steady, [])
        if finding["rule_id"] == "device.mqtt_silent":
            weight = weights.get(finding["object_id"])
            steady = weight.steady if weight else level
        elif finding["rule_id"].startswith("entity.") and finding["object_id"] in indirect:
            floor = _add_indirect(facts, indirect[finding["object_id"]])
            level = max(level, floor, key=RANK.__getitem__)
        if finding["rule_id"] == OUTAGE_RULE or "outage_level" in finding:
            # the longer something stays down, the more it matters
            aged = finding.pop("outage_level", None) or "info"
            facts.append({"fact": "outage_age", "level": aged})
            level = max(level, aged, key=RANK.__getitem__)
        if finding["rule_id"] == REAUTH_RULE:  # nothing heals it by itself: it never starts quiet
            level = max(level, "medium", key=RANK.__getitem__)
            steady = max(steady, "medium", key=RANK.__getitem__)
        if (
            "run_level" in finding
        ):  # red runs are high, yellow ones at least medium, as use adds to it
            facts.append({"fact": "runs_failing", "level": finding["run_level"]})
            floor = "high" if finding["run_level"] == "red" else "medium"
            level = max(level, floor, key=RANK.__getitem__)
            steady = max(steady, floor, key=RANK.__getitem__)
        finding["impact"], finding["impact_facts"] = level, _limited(facts)
        # A "later" is lifted when a finding gets worse, not when an outage merely lasts longer.
        finding["impact_steady"] = steady

    # An outage matters at least as much as the outages it causes: what uses the entities counts for
    # them, not for the device, integration or app above, which could otherwise stay "not urgent"
    # while one of its own follow-ups is open. Upwards in order: entities, devices, integrations, apps.
    def owner_of(field: str) -> Callable[[dict[str, Any]], str | None]:
        return lambda f: (by_key.get(f"entity:{f['object_id']}") or {}).get(field)

    integration_rules = (OUTAGE_RULE, REAUTH_RULE)
    _lift(findings, ENTITY_OUTAGE_RULES, owner_of("device_id"), (DEVICE_RULE,), _own_id)
    _lift(findings, ENTITY_OUTAGE_RULES, owner_of("config_entry_id"), integration_rules, _own_id)
    _lift(findings, integration_rules, _own_id, (APP_RULE,), lambda f: f.get("affected_object"))


def _limited(facts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The first facts; "switched off" and "rejected" are never cut, the urgency reads them."""
    kept = facts[:FACT_LIMIT]
    if told := next(
        (f for f in facts[FACT_LIMIT:] if f.get("off") or f["fact"] == "rejected"), None
    ):
        kept[-1] = told
    return kept


def _add_indirect(facts: list[dict[str, Any]], use: Use) -> str:
    """Add what hangs on an entity through others to the facts; returns the level it is worth at least."""
    floor = "none"

    def add(fact: dict[str, Any], ahead: tuple[str, ...]) -> None:
        at = max((i + 1 for i, f in enumerate(facts) if f["fact"] in ahead), default=0)
        facts.insert(at, fact)

    if use.critical:
        add({"fact": "feeds_critical", "id": use.critical}, ("critical",))
        floor = "high"
    for fact, sources, level in (
        ("used_indirectly", use.full + use.controls, "medium"),
        ("used_in_part", use.part, "low"),
        ("shown_indirectly", use.boards, "low"),
    ):
        if sources:  # the strongest says enough
            add({"fact": fact, "n": len(sources), "via": use.via}, _AHEAD)
            return max(floor, level, key=RANK.__getitem__)
    return floor


def _own_id(finding: dict[str, Any]) -> str | None:
    return finding["object_id"]


def _lift(
    findings: list[dict[str, Any]],
    below_rules: tuple[str, ...],
    below_owner: Callable[[dict[str, Any]], str | None],
    above_rules: tuple[str, ...],
    above_owner: Callable[[dict[str, Any]], str | None],
) -> None:
    """Raise each finding of ``above_rules`` to the worst level of the findings below it."""
    worst: dict[str, tuple[str, str]] = {}
    for finding in findings:
        if finding["rule_id"] not in below_rules:
            continue
        owner = below_owner(finding)
        if not owner:
            continue
        level, steady = worst.get(owner, ("none", "none"))
        worst[owner] = (
            max(level, finding["impact"], key=RANK.__getitem__),
            max(steady, finding["impact_steady"], key=RANK.__getitem__),
        )
    for finding in findings:
        owner = above_owner(finding) if finding["rule_id"] in above_rules else None
        if not owner or owner not in worst:
            continue
        level, steady = worst[owner]
        if RANK[level] > RANK[finding["impact"]]:
            finding["impact"] = level
            finding["impact_facts"] = [
                {"fact": "followers", "level": level},
                *finding["impact_facts"],
            ][:FACT_LIMIT]
        finding["impact_steady"] = max(finding["impact_steady"], steady, key=RANK.__getitem__)


def _blueprint_shared(
    finding: dict[str, Any],
    by_key: dict[str, dict[str, Any]],
    sharing: dict[tuple[str, str], int],
    level: str,
    facts: list[dict[str, Any]],
) -> str:
    """A gone blueprint hits every automation or script that uses it: the others raise the level."""
    kind = finding["rule_id"].split(".", 1)[0]
    item = by_key.get(f"{kind}:{finding['object_id']}") or {}
    own = 1 if item.get("status") == "active" else 0
    others = sharing.get((kind, item.get("blueprint") or ""), 0) - own
    if others < 1:
        return level
    facts.append({"fact": "blueprint_shared", "n": others})
    return max(level, "high" if others >= MANY else "medium", key=RANK.__getitem__)


def _judge(
    finding: dict[str, Any],
    by_key: dict[str, dict[str, Any]],
    users: dict[str, list[str]],
    controls: dict[str, list[str]],
    critical: dict[str, str],
    weights: dict[str, DeviceWeight],
    bridges: bool = True,
) -> tuple[str, list[dict[str, Any]]]:
    if finding["rule_id"] == "device.mqtt_silent":
        return _judge_silent(weights.get(finding["object_id"]))
    if finding["rule_id"] in ("config_entry.missing_attribute", "device.not_seen"):
        return "low", []  # an observation, not a proof: never more than a hint
    if finding["rule_id"] == "dashboard.missing_view":
        # Nothing uses a dashboard, but whoever looks at it finds the button.
        return "low", [{"fact": "on_dashboards", "n": 1}]
    if finding["rule_id"] in LOOSE_RULES:
        level, fact = LOOSE_RULES[finding["rule_id"]]
        devices = (finding.get("evidence") or [{}])[0].get("devices") or []
        if devices:
            return level, [{"fact": "voice_devices", "n": len(devices)}]
        return level, [{"fact": fact}]
    kind = finding["rule_id"].split(".", 1)[0]
    key = f"{kind}:{finding['object_id']}"
    item = by_key.get(key)
    facts: list[dict[str, Any]] = []
    high = False
    if finding["object_id"] in critical:
        facts.append({"fact": "critical", "why": critical[finding["object_id"]]})
        high = True
    # What is switched off does nothing: a missing lock in it is no alarm. The facts stay.
    off = kind in CONSUMERS and item is not None and item.get("status") == "disabled"
    target = finding.get("affected_object")
    # A card that calls a lock's action which is gone locks nothing: the kind of the target counts for what acts.
    acts = finding["rule_id"] != "dashboard.missing_service"
    if (
        acts and target and (target in critical or _kind_critical(target, None))
    ):  # a missing one too
        facts.append({"fact": "target_critical", "id": target})
        high = high or not off
    controlled = {t[7:] for t in controls.get(key, []) if t.startswith("entity:")} & critical.keys()
    if controlled:
        facts.append({"fact": "controls_critical", "n": len(controlled)})
        high = high or not off
    named = users.get(key, [])
    if finding["rule_id"].endswith(".rejected"):  # who calls it points at its entity
        named = named + users.get(f"entity:{finding['object_id']}", [])
    sources = list(dict.fromkeys(named))
    active = _active_users(sources, by_key)
    boards = [s for s in sources if s.startswith("dashboard:")]
    if active:
        facts.append({"fact": "used_by_active", "n": len(active)})
    if boards:
        facts.append({"fact": "on_dashboards", "n": len(boards)})
    elif finding["rule_id"] in DASHBOARD_RULES:
        # Nothing uses a dashboard, but whoever looks at it sees the card or finds the button.
        boards = [key]
        facts.append({"fact": "on_dashboards", "n": 1})
    # A voice assistant that may use it: seen like a dashboard, not more (exposed is not yet spoken to).
    voice = [a for a in (item or {}).get("exposed_to") or [] if bridges or a != "homekit"]
    if voice:
        facts.append({"fact": "voice", "n": len(voice)})
    own_active = kind in CONSUMERS and item is not None and item.get("status") == "active"
    # Home Assistant could not load it: it should run and does not, so it was not switched off.
    rejected = kind in CONSUMERS and item is not None and item.get("status") == "unavailable"
    if own_active:
        facts.append({"fact": "runs_active"})
    elif rejected:
        facts.append({"fact": "rejected"})
    elif kind in CONSUMERS and item is not None:
        facts.append({"fact": "runs_inactive", **({"off": True} if off else {})})
    if finding["rule_id"] in IDLE_RULES:
        high = False
    elif high or len(sources) >= MANY:
        if not high:
            facts.append({"fact": "many_dependents", "n": len(sources)})
        return "high", facts
    if active or own_active or rejected:
        return "medium", facts
    if sources or boards or voice or kind in CONSUMERS:
        return "low", facts
    return "info", facts


def _judge_silent(weight: DeviceWeight | None) -> tuple[str, list[dict[str, Any]]]:
    """A silent device counts by what hangs on it; with nothing there it is only a hint."""
    if weight is None:
        return "low", []
    facts: list[dict[str, Any]] = []
    if weight.why:
        facts.append({"fact": "critical", "why": weight.why})
    if weight.users:
        facts.append({"fact": "used_by_active", "n": len(weight.users)})
    if weight.through:
        facts.append({"fact": "used_indirectly", "n": len(weight.through), "via": weight.via})
    return "high" if weight.why else "medium", facts
