"""Register the notification_history Lovelace card: static path + Lovelace resource.

Same pattern as the author's other integrations: a Lovelace resource (the
standard mechanism for custom cards) rather than `add_extra_js_url`, versioned
from CARD_VERSION so browsers pick up changes after an update.
"""
from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

CARD_VERSION = "0.7.0"
CARD_URL_PATH = "/notification_history/notification-history-card.js"
_REGISTERED = f"{DOMAIN}_frontend_registered"


def _is_card_url(url: object) -> bool:
    """The card's URL, with or without a query string (?v=…) or the host."""
    return isinstance(url, str) and url.split("?", 1)[0].endswith(CARD_URL_PATH)


async def async_register_frontend(hass: HomeAssistant) -> None:
    """Serve the card file and add it as a Lovelace resource, once."""
    if hass.data.get(_REGISTERED):
        return
    hass.data[_REGISTERED] = True

    www_dir = Path(__file__).parent / "www"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(CARD_URL_PATH, str(www_dir / "notification-history-card.js"), False)]
    )

    try:
        from homeassistant.components.lovelace.const import LOVELACE_DATA
        from homeassistant.components.lovelace.resources import ResourceStorageCollection
    except ImportError:  # pragma: no cover - lovelace is always present on HA Core
        _LOGGER.warning("Lovelace component not found: card resource not registered")
        return

    lovelace_data = hass.data.get(LOVELACE_DATA)
    if lovelace_data is None:
        _LOGGER.warning("Lovelace not initialised yet: card resource not registered")
        return

    resources = lovelace_data.resources
    if not isinstance(resources, ResourceStorageCollection):
        # Resources in YAML: only the user can add the card. The file is served without
        # cache headers, so the URL needs no ?v= (it would have to change at each update).
        if any(_is_card_url(item.get("url")) for item in resources.async_items() or []):
            return
        _LOGGER.warning(
            "Lovelace resources are in YAML mode and the card is not in them: add "
            "'- url: %s' with 'type: module' under 'lovelace: resources:' in configuration.yaml",
            CARD_URL_PATH,
        )
        return

    if not resources.loaded:
        await resources.async_load()
        resources.loaded = True

    url = f"{CARD_URL_PATH}?v={CARD_VERSION}"
    for item in resources.async_items():
        if item["url"].startswith(CARD_URL_PATH):
            if item["url"] != url:
                await resources.async_update_item(item["id"], {"url": url})
            return

    await resources.async_create_item({"res_type": "module", "url": url})
