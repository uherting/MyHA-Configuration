"""Resolve a notify target (`notify.<service>` or a notify entity) to its device and owner."""
from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.target import TargetSelection, async_extract_referenced_entity_ids
from homeassistant.util import slugify

from .const import EXCLUDED_PLATFORMS, EXCLUDED_SERVICES
from .normalize import _as_list

NOTIFY_SERVICES = "notify_services"  # hass.data key of notify/legacy.py (a HassKey, i.e. a str)


def _legacy_index(hass: HomeAssistant) -> dict[str, str]:
    """service name -> platform for legacy notify services (target values are never read)."""
    index: dict[str, str] = {}
    for platform, services in (hass.data.get(NOTIFY_SERVICES) or {}).items():
        for service in services:
            if name := getattr(service, "_service_name", None):
                index[name] = platform
            for target_name in getattr(service, "registered_targets", None) or {}:
                index[target_name] = platform
    return index


def _mobile_app_entry(hass: HomeAssistant, *, service: str | None = None, entry_id: str | None = None):
    """The mobile_app entry behind an entity, or behind a legacy service.

    mobile_app names its legacy services `mobile_app_<slug of the device name>`
    (notify/legacy.py), so the device name is enough: the entry's webhook id is
    a secret of mobile_app and is never looked at.
    """
    for entry in hass.config_entries.async_entries("mobile_app"):
        if entry.entry_id == entry_id:
            return entry
        if service and (device_name := entry.data.get("device_name")) and service == slugify(f"mobile_app_{device_name}"):
            return entry
    return None


def resolve(hass: HomeAssistant, target: str, index: dict[str, str] | None = None) -> dict[str, Any]:
    """{target, name, platform, device_id, owner, excluded} for a target."""
    index = _legacy_index(hass) if index is None else index
    service = target.removeprefix("notify.")
    info: dict[str, Any] = {"target": target, "name": None, "platform": None, "device_id": None, "owner": None}
    entry = None

    if service in index:
        info["platform"] = index[service]
        if info["platform"] == "mobile_app":
            entry = _mobile_app_entry(hass, service=service)
    elif ent := er.async_get(hass).async_get(target):
        info["platform"] = ent.platform
        info["device_id"] = ent.device_id
        if ent.platform == "mobile_app" and ent.config_entry_id:
            entry = _mobile_app_entry(hass, entry_id=ent.config_entry_id)
        # The state's friendly name includes the device name ("Echo Dot Announce", not "Announce").
        state = hass.states.get(target)
        info["name"] = (state.name if state else None) or ent.name or ent.original_name

    if entry is not None:
        info["owner"] = entry.data.get("user_id")
        info["name"] = entry.title
        if info["device_id"] is None and (device_id := entry.data.get("device_id")):
            registry = dr.async_get(hass)
            if hasattr(registry, "async_get_device_by_identifier"):  # HA 2026.10+, async_get_device is deprecated
                device = registry.async_get_device_by_identifier(("mobile_app", device_id), entry.entry_id)
            else:
                device = registry.async_get_device(identifiers={("mobile_app", device_id)})
            info["device_id"] = device.id if device else None

    if info["name"] is None:
        state = hass.states.get(target)
        platform = info["platform"]
        info["name"] = (state.name if state else None) or (
            service if platform in (None, service) else f"{service} ({platform})"
        )
    info["excluded"] = service in EXCLUDED_SERVICES or info["platform"] in EXCLUDED_PLATFORMS
    return info


def expand_send_message(hass: HomeAssistant, service: str, service_data: dict[str, Any]) -> dict[str, Any]:
    """Replace the device, area, floor and label targets of send_message by their notify entities.

    Home Assistant's own helper is used, so the entities are those the call is delivered to.
    Other services are returned unchanged.
    """
    if service != "send_message" or not any(
        service_data.get(key) for key in ("device_id", "area_id", "floor_id", "label_id")
    ):
        return service_data
    explicit = _as_list(service_data.get("entity_id"))
    selected = async_extract_referenced_entity_ids(hass, TargetSelection({**service_data, "entity_id": explicit}))
    registry = er.async_get(hass)
    indirect = {
        entity_id
        for entity_id in selected.indirectly_referenced
        if (entry := registry.async_get(entity_id)) is None or entry.disabled_by is None
    }
    return {**service_data, "entity_id": sorted(selected.referenced | indirect)}


def available_targets(hass: HomeAssistant) -> list[dict[str, Any]]:
    """Every notify target that can be recorded (legacy services and notify entities)."""
    index = _legacy_index(hass)
    names = {f"notify.{s}" for s in hass.services.async_services_for_domain("notify") if s != "send_message"}
    names |= set(hass.states.async_entity_ids("notify"))
    out = [resolve(hass, t, index) for t in sorted(names)]
    return [t for t in out if not t["excluded"]]
