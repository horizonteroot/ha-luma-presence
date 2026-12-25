"""Tests for v0.11.0: the Lovelace card, its websocket commands and the hourly profile."""

from __future__ import annotations

from datetime import timedelta
from http import HTTPStatus
import json
import logging
from pathlib import Path

from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.typing import (
    ClientSessionGenerator,
    WebSocketGenerator,
)

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from custom_components.luma_presence import frontend
from custom_components.luma_presence.const import (
    CONF_ALARM_ACTIVATE_STATES,
    CONF_ALARM_CONTROL,
    DOMAIN,
)
from custom_components.luma_presence.model import (
    WEEKDAY,
    WEEKEND,
    build_model,
    hourly_profile,
)

from .test_v0_2_0 import FRONT, OPTIONS, REAR, _setup
from .test_v0_6_0 import TODAY, _dream_days, _night, _setup as _setup_dream

ROOT = Path(__file__).parents[1]
MANIFEST = json.loads(
    (ROOT / "custom_components" / DOMAIN / "manifest.json").read_text()
)
# Every entity the card reads or acts on, by its key (unique ID suffix).
CARD_KEYS = {
    "simulation",
    "simulating",
    "status",
    "mode",
    "context",
    "realism",
    "model",
    "learning_days",
    "learning_active",
    "learning_lights",
    "simulation_lights",
    "tonight_plan",
    "next_event",
    "next_sequence",
    "sequence_running",
    "last_action",
    "last_deterrence",
    "replay_source",
    "late_arrival",
    "sequences",
    "learning_paused",
    "delayed_start",
    "delayed_end",
    "replay_by_room",
    "keep_minimum",
    "start_time",
    "end_time",
    "late_end_time",
    "sequence_start_time",
    "max_lights",
    "min_lights",
    "stop_behavior",
    "dream_night",
    "test_sequence",
    "test_deterrence",
    "dream_min_score",
    "dream_min_days",
    # Not in the first list of the card, read for the night walks line.
    "sequence_min_interval",
    "sequence_max_interval",
}


def _resources(hass: HomeAssistant) -> list[str]:
    return [item["url"] for item in hass.data["lovelace"].resources.async_items()]


# ----------------------------------------------------------------------
# Hourly profile of the Dream model
# ----------------------------------------------------------------------
def _model(weekday_rooms: dict, weekend_rooms: dict):
    """Ten weekday nights and ten weekend nights (axis minute 0 at 18:00)."""
    nights = []
    day = TODAY - timedelta(days=1)
    counts = {WEEKDAY: 0, WEEKEND: 0}
    while min(counts.values()) < 10:
        weekend = day.weekday() in (4, 5)
        kind = WEEKEND if weekend else WEEKDAY
        if counts[kind] < 10:
            nights.append(_night(day, weekend_rooms if weekend else weekday_rooms))
            counts[kind] += 1
        day -= timedelta(days=1)
    return build_model(nights, TODAY, 21, dt_util.utcnow())


def test_hourly_profile_follows_the_clock() -> None:
    """One value per clock hour, scaled to the busiest hour of the model."""
    model = _model(
        # Living room 20:00-23:00 and hall 21:00-21:30.
        {"living": [(120.0, 300.0)], "hall": [(180.0, 210.0)]},
        # Living room 22:00-00:30.
        {"living": [(240.0, 390.0)]},
    )
    profile = hourly_profile(model)
    assert set(profile) == {WEEKDAY, WEEKEND}
    assert all(len(values) == 24 for values in profile.values())
    assert all(0 <= value <= 1 for values in profile.values() for value in values)

    weekday, weekend = profile[WEEKDAY], profile[WEEKEND]
    # 21:00 is the busiest hour: the living room and half an hour of hall.
    assert weekday[21] == 1.0
    assert weekday[20] == weekday[22] == pytest.approx(1 / 1.5, abs=0.001)
    assert weekday[19] == weekday[23] == 0.0
    # Daytime hours are outside the night axis.
    assert weekday[12] == weekday[15] == 0.0
    # The weekend is on the same scale; half an hour after midnight is half.
    assert weekend[22] == weekend[23] == pytest.approx(1 / 1.5, abs=0.001)
    assert weekend[0] == pytest.approx(0.5 / 1.5, abs=0.001)
    assert weekend[21] == weekend[1] == 0.0


def test_hourly_profile_of_an_empty_model() -> None:
    """Nothing learned: all zeros, no division by zero."""
    model = build_model([], TODAY, 21, dt_util.utcnow())
    assert hourly_profile(model) == {WEEKDAY: [0.0] * 24, WEEKEND: [0.0] * 24}


async def test_model_sensor_exposes_the_hourly_profile(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The model sensor carries the profile the card draws its heat map from."""
    await _setup_dream(hass, freezer, _dream_days(), master=False)
    profile = hass.states.get("sensor.luma_presence_model").attributes["hourly_profile"]
    assert set(profile) == {WEEKDAY, WEEKEND}
    for values in profile.values():
        assert len(values) == 24
        # Living room 20:00-23:00, hall 21:00-21:30.
        assert values[21] == 1.0
        assert values[20] == values[22] > 0
        assert values[3] == values[14] == 0.0


# ----------------------------------------------------------------------
# Websocket commands
# ----------------------------------------------------------------------
async def test_config_of_the_default_entry(
    hass: HomeAssistant, fake_lights, hass_ws_client: WebSocketGenerator
) -> None:
    """Without an entry ID the first loaded entry answers."""
    entry = await _setup(
        hass,
        {
            **OPTIONS,
            CONF_ALARM_CONTROL: True,
            CONF_ALARM_ACTIVATE_STATES: ["armed_away"],
        },
    )
    client = await hass_ws_client(hass)

    await client.send_json_auto_id({"type": "luma_presence/entries"})
    response = await client.receive_json()
    assert response["result"] == [{"entry_id": entry.entry_id, "title": entry.title}]

    await client.send_json_auto_id({"type": "luma_presence/config"})
    response = await client.receive_json()
    assert response["success"]
    result = response["result"]
    assert result["entry_id"] == entry.entry_id
    assert result["title"] == entry.title
    assert result["version"] == MANIFEST["version"]

    entities = result["entities"]
    assert set(entities) >= CARD_KEYS
    assert entities["simulation"] == "switch.luma_presence_simulation"
    assert entities["model"] == "sensor.luma_presence_model"
    assert entities["sequences"] == "switch.luma_presence_sequences"
    assert entities["dream_night"] == "button.luma_presence_dream_night"
    assert entities["start_time"] == "time.luma_presence_start_time"
    for entity_id in entities.values():
        assert hass.states.get(entity_id) is not None, entity_id

    lights = result["lights"]
    assert lights["front"] == FRONT
    assert lights["rear"] == REAR
    assert sorted(lights["front"] + lights["rear"] + lights["interior"]) == sorted(
        OPTIONS["lights"]
    )
    assert result["alarm"] == {
        "entity_id": OPTIONS["alarm_entity"],
        "control": True,
        "activate_states": ["armed_away"],
    }

    # The same answer when the entry is named.
    await client.send_json_auto_id(
        {"type": "luma_presence/config", "entry_id": entry.entry_id}
    )
    assert (await client.receive_json())["result"] == result


async def test_config_of_an_unknown_entry(
    hass: HomeAssistant, fake_lights, hass_ws_client: WebSocketGenerator
) -> None:
    """An entry that does not exist (or is not loaded) is an error, not a guess."""
    entry = await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "luma_presence/config", "entry_id": "nope"})
    response = await client.receive_json()
    assert not response["success"]
    assert response["error"]["code"] == "not_found"

    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    await client.send_json_auto_id({"type": "luma_presence/config"})
    response = await client.receive_json()
    assert not response["success"]
    assert response["error"]["code"] == "not_found"
    await client.send_json_auto_id({"type": "luma_presence/entries"})
    assert (await client.receive_json())["result"] == []


async def test_config_follows_a_renamed_entity(
    hass: HomeAssistant, fake_lights, hass_ws_client: WebSocketGenerator
) -> None:
    """Entities are found by unique ID: a new entity ID keeps its key."""
    await _setup(hass)
    registry = er.async_get(hass)
    registry.async_update_entity(
        "sensor.luma_presence_realism", new_entity_id="sensor.how_real_is_tonight"
    )
    registry.async_update_entity(
        "switch.luma_presence_simulation", new_entity_id="switch.pretend_we_are_home"
    )
    await hass.async_block_till_done()

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "luma_presence/config"})
    entities = (await client.receive_json())["result"]["entities"]
    assert entities["realism"] == "sensor.how_real_is_tonight"
    assert entities["simulation"] == "switch.pretend_we_are_home"
    assert entities["status"] == "sensor.luma_presence_status"
    assert set(entities) >= CARD_KEYS


async def test_config_skips_disabled_entities(
    hass: HomeAssistant, fake_lights, hass_ws_client: WebSocketGenerator
) -> None:
    """A disabled entity has no state: the card is not pointed at it."""
    await _setup(hass)
    er.async_get(hass).async_update_entity(
        "sensor.luma_presence_last_action",
        disabled_by=er.RegistryEntryDisabler.USER,
    )
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "luma_presence/config"})
    entities = (await client.receive_json())["result"]["entities"]
    assert "last_action" not in entities
    assert "status" in entities


# ----------------------------------------------------------------------
# The bundle and its Lovelace resource
# ----------------------------------------------------------------------
def test_bundle_is_committed_and_defines_the_card() -> None:
    bundle = frontend.BUNDLE.read_text()
    for element in ("luma-presence-card", "luma-presence-card-editor"):
        assert f'"{element}"' in bundle
    # Nothing is loaded from elsewhere: no CDN, no fonts, no lazy chunks.
    assert "import(" not in bundle
    for outside in ("cdn", "unpkg", "googleapis", "http://", "@import"):
        assert outside not in bundle.lower(), outside


def test_bundle_parses_on_old_browsers() -> None:
    """No ES2021 operators: Chromium older than 85 rejects the whole file."""
    bundle = frontend.BUNDLE.read_text()
    for operator in ("??=", "||=", "&&="):
        assert operator not in bundle


def test_card_uses_the_names_of_the_integration() -> None:
    """The websocket commands and the attributes the card reads exist here."""
    bundle = frontend.BUNDLE.read_text()
    for name in (
        "luma_presence/entries",
        "luma_presence/config",
        "hourly_profile",
        "morning_window",
        "reactions_tonight",
        "atypical_nights",
        "sequence_start_time",
        "dream_min_score",
    ):
        assert name in bundle, name


def test_frontend_version_follows_the_manifest() -> None:
    package = json.loads((ROOT / "frontend" / "package.json").read_text())
    assert package["version"] == MANIFEST["version"]


def test_manifest_declares_what_serving_the_card_needs() -> None:
    assert {"http", "websocket_api"} <= set(MANIFEST["dependencies"])
    assert {"frontend", "lovelace"} <= set(MANIFEST["after_dependencies"])


async def test_bundle_is_served(
    hass: HomeAssistant, fake_lights, hass_client: ClientSessionGenerator
) -> None:
    await _setup(hass)
    client = await hass_client()
    response = await client.get(frontend.CARD_URL)
    assert response.status == HTTPStatus.OK
    assert "javascript" in response.headers["Content-Type"]
    assert "luma-presence-card" in await response.text()


async def test_the_url_carries_the_version_and_the_hash(
    hass: HomeAssistant, fake_lights
) -> None:
    """A new version (or bundle) is a new URL: the browser fetches it again."""
    await _setup(hass)
    url = hass.data[frontend.DATA_FRONTEND]
    path, _, tag = url.partition("?v=")
    assert path == "/luma_presence/luma-presence-card.js"
    version, _, digest = tag.rpartition("-")
    assert version == MANIFEST["version"]
    assert digest == frontend._bundle_hash() and len(digest) == 10


async def test_lovelace_resource_is_added_once_and_removed_with_the_entry(
    hass: HomeAssistant, fake_lights
) -> None:
    assert await async_setup_component(hass, "lovelace", {})
    resources = hass.data["lovelace"].resources
    await resources.async_create_item(
        {"res_type": "module", "url": "/local/other-card.js"}
    )
    entry = await _setup(hass)

    urls = _resources(hass)
    assert len(urls) == 2
    ours = next(url for url in urls if url.startswith(frontend.CARD_URL))
    assert ours == hass.data[frontend.DATA_FRONTEND]

    # A reload does not add it again.
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert _resources(hass) == urls

    # A second entry shares the resource, and removing one keeps it.
    second = MockConfigEntry(
        domain=DOMAIN, title="Second home", options=dict(OPTIONS), version=2
    )
    second.add_to_hass(hass)
    assert await hass.config_entries.async_setup(second.entry_id)
    await hass.async_block_till_done()
    assert _resources(hass) == urls
    assert await hass.config_entries.async_remove(second.entry_id)
    await hass.async_block_till_done()
    assert _resources(hass) == urls

    # The last entry takes the resource with it; the others stay.
    assert await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert _resources(hass) == ["/local/other-card.js"]


async def test_resource_of_an_older_version_is_updated(
    hass: HomeAssistant, fake_lights
) -> None:
    assert await async_setup_component(hass, "lovelace", {})
    resources = hass.data["lovelace"].resources
    for tag in ("0.10.9-old1", "old2"):
        await resources.async_create_item(
            {"res_type": "module", "url": f"{frontend.CARD_URL}?v={tag}"}
        )
    await _setup(hass)
    assert _resources(hass) == [hass.data[frontend.DATA_FRONTEND]]


async def test_yaml_resources_get_a_line_to_add(
    hass: HomeAssistant, fake_lights, caplog: pytest.LogCaptureFixture
) -> None:
    """Resources in YAML cannot be changed: the log says what to add, once."""
    assert await async_setup_component(
        hass, "lovelace", {"lovelace": {"resource_mode": "yaml", "resources": []}}
    )
    with caplog.at_level(logging.WARNING, logger=frontend.__name__):
        entry = await _setup(hass)
        url = hass.data[frontend.DATA_FRONTEND]
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()
    lines = [
        record.getMessage()
        for record in caplog.records
        if record.name == frontend.__name__
    ]
    assert len(lines) == 1
    assert f"- url: {url}" in lines[0] and "type: module" in lines[0]
    assert await hass.config_entries.async_remove(entry.entry_id)


async def test_setup_works_without_lovelace(hass: HomeAssistant, fake_lights) -> None:
    entry = await _setup(hass)
    assert "lovelace" not in hass.data
    assert await hass.config_entries.async_remove(entry.entry_id)
