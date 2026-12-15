"""Websocket commands for the LumaPresence card.

- ``luma_presence/entries``: the loaded entries, for the entry selector of
  the card editor;
- ``luma_presence/config``: what the card needs to draw one entry: its
  entities by key (found by their unique ID, so a renamed entity is still
  found), the simulation lights of each facade, the alarm that arms the
  simulation and the version of the integration. The card asks for nothing
  else: choosing the entry is all its configuration.
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er

from .const import (
    CONF_ALARM,
    CONF_ALARM_ACTIVATE_STATES,
    CONF_ALARM_CONTROL,
    CONF_FRONT_LIGHTS,
    CONF_LIGHTS,
    CONF_REAR_LIGHTS,
    DEFAULT_ALARM_ACTIVATE_STATES,
    DEFAULT_ALARM_CONTROL,
    DOMAIN,
)
from .models import LumaConfigEntry


def _loaded_entries(hass: HomeAssistant) -> list[LumaConfigEntry]:
    return [
        entry
        for entry in hass.config_entries.async_entries(DOMAIN)
        if entry.state is ConfigEntryState.LOADED
    ]


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """Register the commands."""
    websocket_api.async_register_command(hass, ws_entries)
    websocket_api.async_register_command(hass, ws_config)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/entries"})
@callback
def ws_entries(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """List the loaded entries."""
    connection.send_result(
        msg["id"],
        [
            {"entry_id": entry.entry_id, "title": entry.title}
            for entry in _loaded_entries(hass)
        ],
    )


def entry_config(hass: HomeAssistant, entry: LumaConfigEntry) -> dict[str, Any]:
    """What the card needs to know about one entry."""
    runtime = entry.runtime_data
    config = runtime.config
    prefix = f"{entry.entry_id}_"
    registry = er.async_get(hass)
    # The key of an entity is the end of its unique ID, which is also its
    # translation key: neither changes when the user renames the entity.
    entities = {
        item.unique_id.removeprefix(prefix): item.entity_id
        for item in er.async_entries_for_config_entry(registry, entry.entry_id)
        if item.unique_id.startswith(prefix) and item.disabled_by is None
    }
    front = list(config.get(CONF_FRONT_LIGHTS, []))
    rear = list(config.get(CONF_REAR_LIGHTS, []))
    interior = [
        light
        for light in config.get(CONF_LIGHTS, [])
        if light not in front and light not in rear
    ]
    alarm = config.get(CONF_ALARM)
    return {
        "entry_id": entry.entry_id,
        "title": entry.title,
        "version": runtime.version,
        "entities": entities,
        "lights": {"front": front, "rear": rear, "interior": interior},
        "alarm": {
            "entity_id": alarm or None,
            "control": bool(
                alarm and config.get(CONF_ALARM_CONTROL, DEFAULT_ALARM_CONTROL)
            ),
            "activate_states": list(
                config.get(CONF_ALARM_ACTIVATE_STATES, DEFAULT_ALARM_ACTIVATE_STATES)
            ),
        },
    }


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/config", vol.Optional("entry_id"): str}
)
@callback
def ws_config(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Entities and settings of one entry (the first one by default)."""
    entries = _loaded_entries(hass)
    entry_id = msg.get("entry_id")
    entry = next(
        (item for item in entries if entry_id in (None, item.entry_id)),
        None,
    )
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "LumaPresence entry not found"
        )
        return
    connection.send_result(msg["id"], entry_config(hass, entry))
