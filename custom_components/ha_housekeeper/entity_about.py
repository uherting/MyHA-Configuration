"""What an entity is right now: its name, whether it still measures, and whether its device goes on elsewhere."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant, valid_entity_id
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .moved_entities import MovedEntities, address_of


def deleted_entities(hass: HomeAssistant) -> dict[str, Any]:
    """What the registry remembers of deleted entities: the last one of each entity ID."""
    entries: Any = er.async_get(hass).deleted_entities.values()
    return {e.entity_id: e for e in sorted(entries, key=lambda e: e.modified_at)}


def full_name(
    hass: HomeAssistant, entity_id: str, deleted: dict[str, Any] | None = None
) -> str | None:
    """The name as Home Assistant shows it, with that of the device; None if nobody knows one.

    ``deleted`` are the ``deleted_entities``, for a caller that asks for many names.
    """
    if state := hass.states.get(entity_id):
        return state.name
    if entry := er.async_get(hass).async_get(entity_id):
        return er.async_get_full_entity_name(hass, entry) or None
    old = (deleted_entities(hass) if deleted is None else deleted).get(entity_id)
    return old.name if old else None  # only a name the person gave is kept


def about(hass: HomeAssistant, entity_id: str) -> dict[str, Any]:
    """The entity as it is now; the last scan may be hours old.

    ``status`` and ``reason`` are those of the scan, or "gone". ``runs_as`` is the entity that measures the
    same now, for one that is switched off, no longer provided or gone.
    """
    from .inventory import _entity_status  # the inventory itself needs this module

    found: dict[str, Any] = {"name": None, "status": None, "reason": None, "runs_as": None}
    if not valid_entity_id(entity_id):  # statistics from outside, such as "tibber:energy"
        return found
    registry = er.async_get(hass)
    entry: Any = registry.async_get(entity_id)
    state, old = hass.states.get(entity_id), entry
    if entry is not None:
        device = dr.async_get(hass).async_get(entry.device_id) if entry.device_id else None
        owner = hass.config_entries.async_get_entry(entry.config_entry_id or "")
        found["status"], found["reason"] = _entity_status(
            entry,
            state,
            {owner.entry_id: owner} if owner else {},
            {device.id: device} if device else {},
            hass.config.components,
        )
        found["disabled_by"] = entry.disabled_by
        found["entry"] = {
            key: getattr(entry, key)
            for key in ("platform", "config_entry_id", "device_id", "area_id")
        }
    elif state is not None:
        found["status"] = "active"
    else:
        found["status"] = "gone"
        old = deleted_entities(hass).get(entity_id)
    found["name"] = full_name(hass, entity_id)
    if found["status"] in {"disabled", "orphaned", "gone"}:
        # A placeholder of an entity that its integration no longer provides goes on nowhere.
        living = {s.entity_id for s in hass.states.async_all() if not s.attributes.get("restored")}
        entries = list(registry.entities.values())
        found["runs_as"] = MovedEntities(entries, living).successor(
            entity_id,
            getattr(old, "unique_id", None),
            getattr(old, "platform", None),
            entry.device_id if entry else _old_device(entries, old),
        )
    return found


def _old_device(entries: list[Any], old: Any) -> str | None:
    """The device of a deleted entity: that of the entities left of it, as the registry keeps none."""
    if old is None or (address := address_of(old)) is None:
        return None
    devices = {
        e.device_id
        for e in entries
        if e.platform == old.platform
        and e.config_entry_id == old.config_entry_id
        and e.device_id
        and address_of(e) == address
    }
    return devices.pop() if len(devices) == 1 else None
