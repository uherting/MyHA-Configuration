"""What uses an entity, also through what stands in between: helpers, groups, scenes, persons and
the places an automation or script acts on (a device, an area, a floor, a label).

A source of a helper that an automation uses is as needed as the helper; one of several lamps of a
group only in part, the others go on. Only reads the objects and edges of a scan, and adds no edge:
cleanup, deletion locks and "used by" show what they showed before.

What counts as use and as critical lives here too, so that ``impact`` can build on this module.
"""

from __future__ import annotations

from collections.abc import Iterable, Iterator, Mapping
from typing import Any, NamedTuple

from .const import CRITICAL_LABEL
from .dashboard_analysis import HELPER_DOMAINS

CRITICAL_DOMAINS = ("lock", "alarm_control_panel", "valve", "siren")
CRITICAL_COVERS = ("garage", "gate")
CRITICAL_CLASSES = ("smoke", "gas", "carbon_monoxide", "moisture", "safety")
USAGE = ("TRIGGERS_ON", "USES_AS_CONDITION", "TARGETS", "REFERENCES", "SHOWS", "INCLUDES")
CONSUMERS = ("automation", "script")
# Helpers that make one value of several alike: the others go on without one of them.
MEMBER_HELPERS = frozenset({"group", "min_max", "bayesian"})
# Helpers that act on their own: no automation has to use what they regulate.
REGULATORS = frozenset({"generic_thermostat", "generic_hygrostat"})
_DEAD_STATES = ("unavailable", "unknown")
_LEFT_OUT = ("exclude", "ignore", "blacklist")  # in the path of a setting: named to be left alone
_CRITICAL = "critical:"
_PLACES = ("device", "area", "floor", "label")
# Triggers on a place that watch over something that can be safety-related.
GUARD_TRIGGERS = (
    "moisture", "lock", "valve", "siren", "alarm_control_panel", "garage_door", "gate",
    "air_quality",
)  # fmt: skip
# Where the triggers of Home Assistant take other device classes than their name says.
_TRIGGER_ALSO = {"garage_door": ("garage",), "battery": ("battery_charging",)}
_AIR_CLASSES = {"gas": "gas", "co": "carbon_monoxide", "smoke": "smoke"}
# What the generic calls of Home Assistant act on: the kinds that have such an action of their own.
# The others there (a sensor, for example) are passed over; its remaining actions switch nothing.
_SWITCHED = (
    "automation", "camera", "climate", "fan", "humidifier", "input_boolean", "light",
    "media_player", "remote", "script", "siren", "switch", "vacuum",
)  # fmt: skip
_GENERIC = {
    "homeassistant.turn_on": (*_SWITCHED, "scene", "water_heater"),
    "homeassistant.turn_off": (*_SWITCHED, "water_heater"),
    "homeassistant.toggle": (*(d for d in _SWITCHED if d != "camera"), "cover", "valve"),
}
# What a call or a trigger hands over: an "enabled" in there switches nothing off.
_PAYLOAD = frozenset(
    {"data", "data_template", "service_data", "event_data", "target", "variables", "options"}
)


def _kind_critical(object_id: str, device_class: str | None) -> bool:
    domain = object_id.split(".", 1)[0]
    if domain in CRITICAL_DOMAINS:
        return True
    if domain == "cover":
        return device_class in CRITICAL_COVERS
    return domain == "binary_sensor" and device_class in CRITICAL_CLASSES


def critical_reason(
    item: dict[str, Any], devices: dict[str, dict[str, Any]], areas: dict[str, dict[str, Any]]
) -> str | None:
    """Why an entity counts as critical: ``label``, ``device_label``, ``area_label`` or ``kind``."""
    if CRITICAL_LABEL in (item.get("labels") or []):
        return "label"
    device = devices.get(item.get("device_id") or "")
    if device and CRITICAL_LABEL in (device.get("labels") or []):
        return "device_label"
    area = areas.get(item.get("area_id") or (device or {}).get("area_id") or "")
    if area and CRITICAL_LABEL in (area.get("labels") or []):
        return "area_label"
    if _kind_critical(item["object_id"], item.get("device_class")):
        return "kind"
    return None


def critical_entities(objects: list[dict[str, Any]]) -> dict[str, str]:
    """Every critical entity with why it counts as such (see ``critical_reason``)."""
    devices = {o["object_id"]: o for o in objects if o["object_type"] == "device"}
    areas = {o["object_id"]: o for o in objects if o["object_type"] == "area"}
    return {
        o["object_id"]: reason
        for o in objects
        if o["object_type"] == "entity" and (reason := critical_reason(o, devices, areas))
    }


def _active_users(sources: list[str], by_key: dict[str, dict[str, Any]]) -> list[str]:
    """The automations and scripts among the sources that are on."""
    return [
        s
        for s in sources
        if s.split(":", 1)[0] in CONSUMERS and (by_key.get(s) or {}).get("status") == "active"
    ]


def _nodes(value: Any) -> Iterable[dict[str, Any]]:
    """Every dict of nested dicts and lists."""
    if isinstance(value, dict):
        yield value
        for inner in value.values():
            yield from _nodes(inner)
    elif isinstance(value, list):
        for inner in value:
            yield from _nodes(inner)


def _ids(value: Any) -> list[str]:
    """Entity ids from a string or a list of strings."""
    if isinstance(value, str):
        return [part.strip() for part in value.split(",") if part.strip()]
    if isinstance(value, list):
        return [part for part in value if isinstance(part, str)]
    return []


def _call_nodes(actions: Any) -> Iterable[tuple[str, dict[str, Any]]]:
    """Every service call or device action anywhere in the actions, with its block.

    Conditions and waits inside the actions only read, so they are no call.
    """
    for node in _nodes(actions):
        service = node.get("action") or node.get("service")
        if not isinstance(service, str):
            if not (node.get("device_id") and node.get("type")) or node.get("condition"):
                continue
            if node.get("platform") or node.get("trigger"):
                continue
            service = f"device.{node['type']}"
        yield service, node


def _named(node: dict[str, Any], key: str) -> set[str]:
    """The ids a call names under ``key``: itself, in its target or in its data."""
    blocks = [node, node.get("target"), node.get("data")]
    return {i for block in blocks if isinstance(block, dict) for i in _ids(block.get(key))}


def _enabled(value: Any) -> Any:
    """Without the steps and triggers that are switched off, and what is inside them."""
    if isinstance(value, dict):
        if value.get("enabled") is False:
            return None
        return {k: v if k in _PAYLOAD else _enabled(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_enabled(inner) for inner in value]
    return value


class Targets:
    """What a device, an area, a floor or a label stands for, by the rules of Home Assistant
    (``helpers/target.py``); collected once for all calls.

    Hidden entities are never reached; diagnostic and configuration entities only by a label of
    their own; the own area of an entity goes before the one of its device.
    """

    def __init__(
        self,
        entities: dict[str, dict[str, Any]],
        devices: dict[str, dict[str, Any]],
        areas: list[dict[str, Any]],
        registry_ids: Mapping[str, str] | None = None,
    ) -> None:
        self.entities, self.areas = entities, areas
        self.registry_ids = registry_ids or {}  # how the UI names an entity: registry id
        self._by: dict[tuple[str, str], set[str]] = {}
        self._matching: dict[tuple[Any, ...], frozenset[str]] = {}
        for entity_id, item in entities.items():
            device = devices.get(item.get("device_id") or "") or {}
            places = [("device", item.get("device_id"))]
            places.append(("area", item.get("area_id") or device.get("area_id")))
            places += [("label", label) for label in item.get("labels") or []]
            places += [("device_label", label) for label in device.get("labels") or []]
            for kind, place in places:
                if place:
                    self._by.setdefault((kind, place), set()).add(entity_id)

    @classmethod
    def from_objects(
        cls, objects: list[dict[str, Any]], registry_ids: Mapping[str, str] | None = None
    ) -> Targets:
        by_type: dict[str, dict[str, dict[str, Any]]] = {"entity": {}, "device": {}, "area": {}}
        for item in objects:
            if (found := by_type.get(item["object_type"])) is not None:
                found[item["object_id"]] = item
        areas = list(by_type["area"].values())
        return cls(by_type["entity"], by_type["device"], areas, registry_ids)

    def resolve(self, node: dict[str, Any]) -> frozenset[str] | None:
        """The entity a device action, trigger or condition names by registry id, if known;
        a disabled one is not there."""
        ids = _ids(node.get("entity_id"))
        if not (found := [self.registry_ids[i] for i in ids if i in self.registry_ids]):
            return None
        return frozenset(
            e for e in found if e in self.entities and self.entities[e].get("status") != "disabled"
        )

    def _primary(self, entity_ids: Iterable[str], primary: bool) -> set[str]:
        """What a device or an area passes on."""
        return {
            e
            for e in entity_ids
            if not self.entities[e].get("hidden_by")
            and not (primary and self.entities[e].get("entity_category"))
        }

    def reach(self, kind: str, place: str, primary: bool = True) -> set[str]:
        """The entities behind a place; ``primary`` leaves diagnostic and configuration ones out."""
        if kind in ("device", "area"):
            return self._primary(self._by.get((kind, place), ()), primary)
        key = "floor_id" if kind == "floor" else "labels"
        areas = [
            a["object_id"]
            for a in self.areas
            if (a.get(key) == place if kind == "floor" else place in (a.get(key) or []))
        ]
        found = {e for area in areas for e in self._by.get(("area", area), ())}
        if kind == "floor":
            return self._primary(found, primary)
        found |= self._by.get(("device_label", place), set())
        own = self._primary(self._by.get(("label", place), ()), False)
        return own | self._primary(found, primary)

    def on_device(self, device: str) -> frozenset[str]:
        """All that is on a device and not disabled: its device triggers may mean any of it."""
        return frozenset(
            e
            for e in self._by.get(("device", device), ())
            if self.entities[e].get("status") != "disabled"
        )

    def places(self, node: dict[str, Any]) -> list[tuple[str, str]]:
        """The devices, areas, floors and labels a call or a trigger names."""
        return [(kind, p) for kind in _PLACES for p in sorted(_named(node, f"{kind}_id"))]

    def of(self, service: str, node: dict[str, Any]) -> set[str]:
        """The entities a call reaches through a device, an area, a floor, a label or ``all``."""
        domain = service.split(".", 1)[0]
        found = set(self.entities) if "all" in _named(node, "entity_id") else set()
        for kind, place in self.places(node):
            # A device action names its entity itself, hidden or not.
            if domain == "device" and kind == "device":
                found |= self._by.get((kind, place), set())
            else:
                found |= self.reach(kind, place)
        if domain in ("homeassistant", "device"):
            return found
        return {entity_id for entity_id in found if entity_id.split(".", 1)[0] == domain}

    def there(self, hit: frozenset[str]) -> frozenset[str]:
        """What an action or a trigger on a device means: a leftover (gone, not merely down) beside a fitting entity
        that is still there is not missed. If all are gone, all of them are."""
        left = frozenset(e for e in hit if self.entities[e].get("status") != "orphaned")
        return left or hit

    def matching(
        self,
        kind: str,
        place: str,
        names: tuple[str, ...],
        *,
        classes: bool = False,
        primary: bool = True,
        named: bool = False,
    ) -> frozenset[str]:
        """Those behind a place whose domain (with ``classes`` also device class) is in ``names``;
        ``named``: all of a device, as for a device action. Disabled ones are not there."""
        key = (kind, place, names, classes, primary, named)
        if (found := self._matching.get(key)) is None:
            behind = (
                self._by.get((kind, place), set()) if named else self.reach(kind, place, primary)
            )
            found = self._matching[key] = frozenset(
                e
                for e in behind
                if self.entities[e].get("status") != "disabled"
                and (
                    e.split(".", 1)[0] in names
                    or (classes and self.entities[e].get("device_class") in names)
                )
            )
        return found


class CallTarget(NamedTuple):
    """An entity an automation or script reaches through a place."""

    user: str  # object key of the automation or script
    entity_id: str
    full: bool  # not one of several behind the place
    place: str  # object key of the device, area, floor or label
    acts: bool  # an action reaches it, not only a trigger


def _aims(
    item: dict[str, Any], targets: Targets
) -> Iterator[tuple[str, frozenset[str], bool, bool]]:
    """Per place an automation or script names: its key, what is meant, whether in full, acting."""
    actions = _enabled(item.get("actions") or [])
    for service, node in _call_nodes(actions):
        domain = service.split(".", 1)[0]
        names = _GENERIC.get(service, ()) if domain == "homeassistant" else (domain,)
        if not names:
            continue
        if domain == "device":
            if any("." in i for i in _ids(node.get("entity_id"))):
                continue  # named: a direct use
            entity = targets.resolve(node)
            for device in sorted(_named(node, "device_id")):
                if entity is not None:
                    yield f"device:{device}", entity, True, True
                    continue
                hit = targets.matching("device", device, (str(node.get("domain")),), named=True)
                hit = targets.there(hit)
                yield f"device:{device}", hit, len(hit) == 1, True
            continue
        for kind, place in targets.places(node):
            hit = targets.matching(kind, place, names)
            full = kind == "device" or len(hit) == 1
            yield f"{kind}:{place}", targets.there(hit) if kind == "device" else hit, full, True
    waits = [node["wait_for_trigger"] for node in _nodes(actions) if "wait_for_trigger" in node]
    # Device triggers and conditions: what they name by registry id, nothing else of the device.
    blocks = [_enabled(item.get("triggers") or []), _enabled(item.get("conditions") or []), actions]
    for node in _nodes(blocks):
        if "device" not in (node.get("trigger"), node.get("platform"), node.get("condition")):
            continue
        if entity := targets.resolve(node):
            for device in sorted(_named(node, "device_id")):
                yield f"device:{device}", entity, True, False
    for node in _nodes(_enabled([item.get("triggers") or [], *waits])):
        if not (taken := trigger_takes(node)):
            continue
        what, names = taken
        for kind, place in targets.places(node):
            # The battery triggers of Home Assistant take diagnostic entities too.
            hit = targets.matching(kind, place, names, classes=True, primary=what != "battery")
            full = kind == "device" or len(hit) == 1
            yield f"{kind}:{place}", targets.there(hit) if kind == "device" else hit, full, False


def trigger_takes(node: dict[str, Any]) -> tuple[str, tuple[str, ...]] | None:
    """For a trigger of the form ``what.event`` on places: ``what`` and the domains or device
    classes it takes there."""
    name = node.get("trigger") or node.get("platform")
    if not isinstance(name, str) or "." not in name:
        return None
    what, _, event = name.partition(".")
    if what == "air_quality":
        return what, (_AIR_CLASSES.get(event.split("_")[0], what),)
    return what, (what, *_TRIGGER_ALSO.get(what, ()))


def call_targets(items: list[dict[str, Any]], targets: Targets) -> list[CallTarget]:
    """What the automations and scripts that are on use through a device, an area, a floor or a
    label. Per user and entity one entry: in full if any place gives it in full."""
    found: dict[tuple[str, str], tuple[bool, str, bool]] = {}  # not full, place, acts
    for item in items:
        if item.get("object_type") not in CONSUMERS or item.get("status") != "active":
            continue
        user = f"{item['object_type']}:{item['object_id']}"
        for place, hit, full, acts in _aims(item, targets):
            new = (not full, place)
            for entity_id in hit:
                if old := found.get((user, entity_id)):
                    found[user, entity_id] = (*min(new, old[:2]), acts or old[2])
                else:
                    found[user, entity_id] = (*new, acts)
    return [
        CallTarget(user, entity_id, not part, place, acts)
        for (user, entity_id), (part, place, acts) in sorted(found.items())
    ]


def aimed_at(
    objects: list[dict[str, Any]], registry_ids: Mapping[str, str] | None = None
) -> list[CallTarget]:
    """``call_targets`` of all objects of a scan."""
    return call_targets(objects, Targets.from_objects(objects, registry_ids))


def settings_use(objects: list[dict[str, Any]], edges: list[dict[str, Any]]) -> dict[str, str]:
    """Per entity ID an integration that keeps it in its settings: the key of its running entry, or
    of the device of a sub-entry. Of several the first by key.

    Helpers are followed by ``indirect_use``, HomeKit counts as exposure, and what a list of
    exclusions, ignored or blacklisted entities names is not used. An entry's own entities have no
    such edge.
    """
    by_key = {f"{o['object_type']}:{o['object_id']}": o for o in objects}

    def runs(key: str) -> bool:
        item = by_key.get(key) or {}
        if key.startswith("device:"):
            return item.get("status") != "disabled" and any(
                runs(f"config_entry:{entry}") for entry in item.get("config_entry_ids") or []
            )
        return (
            key.startswith("config_entry:")
            and item.get("status") == "active"
            and item.get("domain") not in HELPER_DOMAINS | {"homekit"}
        )

    found: dict[str, str] = {}
    for edge in edges:
        kind, _, entity_id = (edge.get("target") or "").partition(":")
        source = edge.get("source") or ""
        if (
            kind == "entity"
            and edge.get("relation") == "REFERENCES"
            and not any(word in (edge.get("location") or "").lower() for word in _LEFT_OUT)
            and runs(source)
        ):
            found[entity_id] = min(source, found.get(entity_id, source))
    return found


class Use(NamedTuple):
    """What uses an entity only indirectly; who uses it directly is not listed again."""

    full: tuple[str, ...]  # automations and scripts that are on and lose what they use with it
    part: tuple[str, ...]  # those, and helpers that regulate, that only lose one of several members
    boards: tuple[str, ...]  # dashboards, over full links only
    controls: tuple[str, ...]  # helpers that regulate with it
    critical: str | None  # the critical entity that lives on it
    # Object key to name for the strongest of these: for ``part`` where the way becomes partial, else the
    # first link; the way to ``critical`` only if there is nothing else.
    via: str | None


class _Items:
    """Who and what can hang on an entity, one bit each: joining thousands of them stays cheap."""

    def __init__(self) -> None:
        self.names: list[str] = []
        self.bits: dict[str, int] = {}
        self.kinds: dict[str, int] = {}  # "automation", "dashboard" ... -> all their bits
        self._decoded: dict[int, tuple[str, ...]] = {}

    def bit(self, name: str) -> int:
        if (found := self.bits.get(name)) is None:
            found = self.bits[name] = 1 << len(self.names)
            self.names.append(name)
            kind = name.split(":", 1)[0]
            self.kinds[kind] = self.kinds.get(kind, 0) | found
        return found

    def of(self, *kinds: str) -> int:
        mask = 0
        for kind in kinds:
            mask |= self.kinds.get(kind, 0)
        return mask

    def decode(self, mask: int) -> tuple[str, ...]:
        """The names behind a mask, sorted; entities of one circle share it."""
        if (found := self._decoded.get(mask)) is None:
            digits = reversed(bin(mask)[2:])
            found = tuple(sorted(n for n, d in zip(self.names, digits, strict=False) if d == "1"))
            self._decoded[mask] = found
        return found


class _Links(NamedTuple):
    """From an entity to the entities that are made of it."""

    into: dict[str, dict[str, bool]]  # made entity -> source -> whether the link is full
    regulated: dict[tuple[str, str], set[str]]  # (source, made entity) -> regulating helpers


def _links(by_key: dict[str, dict[str, Any]], edges: list[dict[str, Any]]) -> _Links:
    provided: dict[str, list[str]] = {}  # helper key -> entities it provides
    read: dict[str, set[str]] = {}  # helper key -> its sources
    members: dict[str, set[str]] = {}  # group, person or scene -> its members
    for edge in edges:
        source, relation = edge.get("source") or "", edge.get("relation")
        kind, _, source_id = source.partition(":")
        target_kind, _, target_id = (edge.get("target") or "").partition(":")
        if target_kind != "entity":
            continue
        if kind == "config_entry":
            if relation == "PROVIDES":
                provided.setdefault(source, []).append(target_id)
            elif relation in USAGE:
                read.setdefault(source, set()).add(target_id)
        elif (
            (kind == "entity" and relation == "INCLUDES")
            or (relation == "REFERENCES" and source.startswith("entity:person."))
            or (kind == "scene" and relation == "TARGETS")
        ):
            members.setdefault(source_id, set()).add(target_id)

    found = _Links({}, {})

    def entity(entity_id: str) -> dict[str, Any]:
        return by_key.get(f"entity:{entity_id}") or {}

    def link(source: str, made: str, full: bool) -> None:
        into = found.into.setdefault(made, {})
        into[source] = full or into.get(source, False)

    for key, sources in read.items():
        helper = by_key.get(key) or {}
        domain = helper.get("domain")
        if domain not in HELPER_DOMAINS or helper.get("status") != "active":
            continue
        for made in provided.get(key, []):
            item = entity(made)
            if item.get("status") == "disabled":  # it gives nothing to anybody
                continue
            full = (
                domain not in MEMBER_HELPERS
                or len(sources) == 1
                or item.get("state") in _DEAD_STATES
            )
            for source in sources:
                link(source, made, full)
                if domain in REGULATORS:
                    found.regulated.setdefault((source, made), set()).add(key)
    for made, sources in members.items():
        item = entity(made)
        if item.get("status") == "disabled":
            continue
        if made.startswith("scene."):  # its state is when it was last used, not how it is
            full = len(sources) == 1
        else:  # a group that is no object (YAML, no ID) may have who knows what besides
            full = bool(item) and (len(sources) == 1 or item.get("state") in _DEAD_STATES)
        for source in sources:
            link(source, made, full)
    return found


def direct_sources(
    objects: list[dict[str, Any]], edges: list[dict[str, Any]]
) -> dict[str, set[str]]:
    """Per entity of a helper or group the entities it is made of; persons and scenes are left out."""
    by_key = {f"{o['object_type']}:{o['object_id']}": o for o in objects}
    return {
        made: set(sources) - {made}
        for made, sources in _links(by_key, edges).into.items()
        if not made.startswith(("person.", "scene."))
    }


def critical_around(objects: list[dict[str, Any]], edges: list[dict[str, Any]]) -> dict[str, str]:
    """Per entity ID the critical entity a trigger on it watches over, over any number of steps:
    one inside it, a group or helper, or the one it is made into. Inside, one of several members is
    enough, the trigger still hears of it. The other way round only where each step has this one
    source (a switch behind a lock helper): one of twenty lamps a safety sensor reads is no alarm."""
    sources_of = direct_sources(objects, edges)
    made_of: dict[str, list[str]] = {}
    only_source: dict[str, list[str]] = {}
    for made, sources in sources_of.items():
        for source in sources:
            made_of.setdefault(source, []).append(made)
        if len(sources) == 1:
            only_source[made] = list(sources)
    off = {
        o["object_id"]
        for o in objects
        if o["object_type"] == "entity" and o.get("status") == "disabled"
    }
    critical = [e for e in critical_entities(objects) if e not in off]
    found: dict[str, str] = {}
    for steps in (only_source, made_of):
        todo = [(e, e) for e in critical]
        seen: set[str] = set()
        while todo:
            entity_id, behind = todo.pop()
            for step in steps.get(entity_id, ()):
                if step not in seen:
                    seen.add(step)
                    found[step] = behind
                    todo.append((step, behind))
    return found


def _key(entity_id: str) -> str:
    """The object key of what an entity is made into."""
    return f"scene:{entity_id}" if entity_id.startswith("scene.") else f"entity:{entity_id}"


def _gate(
    entity_id: str,
    bit: int,
    came: dict[str, list[tuple[int, int, str]]],
    into: dict[str, dict[str, bool]],
    places: dict[tuple[str, int], str],
    known: dict[tuple[str, int], str],
) -> str:
    """The first link from an entity towards a user that has it only in part which is one of several,
    or the place the user names, if it is one of several there.

    Each step goes to what had the user before, so it ends; ``known`` spares walking a way twice.
    """
    walked = []
    while (found := known.get((entity_id, bit))) is None:
        walked.append((entity_id, bit))
        made = next((made for _, part, made in came.get(entity_id, ()) if part & bit), None)
        if made is None:  # not handed on to it: the user names a place it is in
            found = places[entity_id, bit]
        elif not into[made][entity_id]:
            found = _key(made)
        else:
            entity_id = made
            continue
        break
    known.update(dict.fromkeys(walked, found))
    return found


def indirect_use(
    objects: list[dict[str, Any]],
    edges: list[dict[str, Any]],
    aimed: list[CallTarget] | None = None,
) -> dict[str, Use]:
    """Per entity ID what uses it through helpers, groups, scenes, persons and places; none, no
    entry. ``aimed``: ``aimed_at``, if known.

    Spreads backwards from the users, only what is new at an entity travels on: the work grows with
    the edges, not with the ways through them, and a circle ends.
    """
    by_key = {f"{o['object_type']}:{o['object_id']}": o for o in objects}
    items = _Items()
    direct: dict[str, int] = {}
    for edge in edges:
        kind, _, entity_id = (edge.get("target") or "").partition(":")
        source = edge.get("source") or ""
        if (
            kind == "entity"
            and edge.get("relation") in USAGE
            and (source.startswith("dashboard:") or _active_users([source], by_key))
        ):
            direct[entity_id] = direct.get(entity_id, 0) | items.bit(source)
    links = _links(by_key, edges)

    held: dict[str, tuple[int, int]] = {}  # entity -> what hangs on it: full, in part
    # What an entity got from the ones made of it, nearest first; for ``via``.
    came: dict[str, list[tuple[int, int, str]]] = {}
    fresh: dict[str, tuple[int, int]] = {}  # what arrived in this wave, handed on in one go

    def add(entity_id: str, full: int, part: int, made: str | None) -> None:
        have_full, have_part = held.get(entity_id, (0, 0))
        full &= ~have_full
        part &= ~(have_part | have_full | full)
        if not full and not part:
            return
        held[entity_id] = (have_full | full, have_part | part)
        if made is not None:
            came.setdefault(entity_id, []).append((full, part, made))
        new_full, new_part = fresh.get(entity_id, (0, 0))
        fresh[entity_id] = (new_full | full, new_part | part)

    for entity_id, users in direct.items():
        add(entity_id, users, 0, None)
    places: dict[tuple[str, int], str] = {}  # what a user names to reach an entity
    through: dict[str, tuple[int, int]] = {}
    for target in aimed_at(objects) if aimed is None else aimed:
        bit = items.bit(target.user)
        places[target.entity_id, bit] = target.place
        full, part = through.get(target.entity_id, (0, 0))
        through[target.entity_id] = (full | bit, part) if target.full else (full, part | bit)
    for entity_id, (full, part) in through.items():
        add(entity_id, full, part, None)
    for entity_id in critical_entities(objects):
        if by_key[f"entity:{entity_id}"].get("status") != "disabled":
            add(entity_id, items.bit(_CRITICAL + entity_id), 0, None)
    for (source, made), helpers in links.regulated.items():
        for helper in helpers:
            add(source, items.bit(helper), 0, made)
    while fresh:
        wave, fresh = fresh, {}
        for made, (full, part) in wave.items():
            for source, strong in links.into.get(made, {}).items():
                if strong:
                    add(source, full, part, made)
                else:
                    add(source, 0, full | part, made)

    consumers = items.of(*CONSUMERS)
    dashboards, regulators = items.of("dashboard"), items.of("config_entry")
    criticals = items.of(_CRITICAL.rstrip(":"))
    result: dict[str, Use] = {}
    gates: dict[tuple[str, int], str] = {}
    for entity_id, (have_full, have_part) in held.items():
        steps = came.get(entity_id, [])
        own = direct.get(entity_id, 0) | items.bits.get(_CRITICAL + entity_id, 0)
        full = have_full & ~own
        part = have_part & ~(have_full | own) & (consumers | regulators)
        users, boards = full & consumers, full & dashboards
        controls, critical = full & regulators, full & criticals
        # What to name: the way to what weighs most; who uses it says more than what lives on it.
        best = users or controls or part or boards or critical
        if not best:
            continue
        if best == part:  # "one of several in" is true of the group only, not of what leads to it
            best = part & consumers or part  # who acts says more than what regulates
            named = _gate(entity_id, best & -best, came, links.into, places, gates)
        else:  # without a link to it, the user names a place
            link = next((made for f, _, made in steps if f & best), None)
            named = _key(link) if link else places[entity_id, best & -best]
        nearest = next((f & critical for f, _, _ in steps if f & critical), 0)
        result[entity_id] = Use(
            items.decode(users),
            items.decode(part),
            items.decode(boards),
            items.decode(controls),
            items.decode(nearest)[0].removeprefix(_CRITICAL) if nearest else None,
            named,
        )
    return result
