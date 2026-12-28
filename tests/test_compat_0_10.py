"""An installation of 0.10.x loads unchanged: no migration and nothing lost.

``tests/fixtures/compat_0_10_0`` holds a config entry made by the config and
options flows (every section saved, a night route and a deterrence trigger),
the four stores it keeps (twenty-four evenings learned live, the engine's values, the
Replay choice and the Dream plan) and its entity, device and service names,
all written by 0.10.0 with ``LUMA_WRITE_COMPAT=1``. The current code must load
them as they are.
"""

from __future__ import annotations

from datetime import datetime, timedelta
import json
import os
from pathlib import Path
import random
from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    mock_restore_cache_with_extra_data,
)

from homeassistant import config_entries
from homeassistant.config_entries import ConfigEntryState, ConfigSubentry
from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import Context, HomeAssistant, State
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import (
    device_registry as dr,
    entity_registry as er,
    restore_state,
)
from homeassistant.helpers.json import json_dumps
from homeassistant.util import dt as dt_util

from custom_components.luma_presence import const
from custom_components.luma_presence.config_flow import MENU_OPTIONS
from custom_components.luma_presence.const import DOMAIN

FIXTURE = Path(__file__).parent / "fixtures" / "compat_0_10_0"
STORES = ("learning", "engine", "replay", "dream")
PERSON = "person.resident"
ALARM = "alarm_control_panel.home_alarm"
MOTION = "binary_sensor.patio_motion"


def _read(name: str) -> Any:
    return json.loads((FIXTURE / name).read_text(encoding="utf-8"))


def _states(hass: HomeAssistant) -> None:
    hass.states.async_set(PERSON, "home")
    hass.states.async_set(ALARM, "disarmed")
    hass.states.async_set(MOTION, STATE_OFF, {"device_class": "motion"})


def _config(entry: config_entries.ConfigEntry) -> dict[str, Any]:
    return {
        "entry_id": entry.entry_id,
        "domain": entry.domain,
        "title": entry.title,
        "unique_id": entry.unique_id,
        "version": entry.version,
        "minor_version": entry.minor_version,
        "data": dict(entry.data),
        "options": dict(entry.options),
        "subentries": sorted(
            (
                {
                    "subentry_id": sub.subentry_id,
                    "subentry_type": sub.subentry_type,
                    "title": sub.title,
                    "unique_id": sub.unique_id,
                    "data": dict(sub.data),
                }
                for sub in entry.subentries.values()
            ),
            key=lambda sub: sub["subentry_id"],
        ),
    }


def _names(hass: HomeAssistant, entry_id: str) -> dict[str, Any]:
    entities = er.async_entries_for_config_entry(er.async_get(hass), entry_id)
    devices = dr.async_entries_for_config_entry(dr.async_get(hass), entry_id)
    return {
        "entities": sorted(
            [entity.entity_id, entity.unique_id, entity.platform, entity.config_subentry_id]
            for entity in entities
        ),
        "devices": sorted(sorted(map(list, device.identifiers)) for device in devices),
        "services": sorted(hass.services.async_services_for_domain(DOMAIN)),
    }


async def _create_entry(hass: HomeAssistant, lights: list[str]) -> config_entries.ConfigEntry:
    """The config flow, then every section of the options flow saved."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    steps = [
        {"name": "Home", const.CONF_LIGHTS: lights},
        {const.CONF_FRONT_LIGHTS: [lights[3]], const.CONF_REAR_LIGHTS: [lights[1]]},
        {const.CONF_HUMAN_ONLY: True},
        {},
        {
            const.CONF_PERSONS: [PERSON],
            const.CONF_ALARM: ALARM,
            const.CONF_MARGIN_BEFORE: 2,
            const.CONF_MARGIN_AFTER: 2,
        },
    ]
    for step in steps:
        result = await hass.config_entries.flow.async_configure(result["flow_id"], step)
    assert result["type"] is FlowResultType.CREATE_ENTRY, result
    entry = result["result"]
    await hass.async_block_till_done()

    for section in MENU_OPTIONS:
        if section == "save":
            continue
        flow = await hass.config_entries.options.async_init(entry.entry_id)
        flow = await hass.config_entries.options.async_configure(
            flow["flow_id"], {"next_step_id": section}
        )
        if flow["type"] is not FlowResultType.FORM:
            continue
        flow = await hass.config_entries.options.async_configure(flow["flow_id"], {})
        if flow["type"] is FlowResultType.MENU:
            flow = await hass.config_entries.options.async_configure(
                flow["flow_id"], {"next_step_id": "save"}
            )
        await hass.async_block_till_done()
    return entry


@pytest.mark.skipif(not os.environ.get("LUMA_WRITE_COMPAT"), reason="writes the fixture")
async def test_write_the_fixture(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    fake_lights: list[str],
    freezer: FrozenDateTimeFactory,
) -> None:
    """Run once with the released version to write ``compat_0_10_0``."""
    tz = dt_util.get_default_time_zone()
    start = dt_util.as_utc(datetime(2026, 11, 6, 12, 0, tzinfo=tz))
    freezer.move_to(start)
    _states(hass)
    entry = await _create_entry(hass, fake_lights)
    hass.config_entries.async_add_subentry(
        entry,
        ConfigSubentry(
            data={const.CONF_ORIGIN: fake_lights[2], const.CONF_PATH: [fake_lights[1]],
                  const.CONF_DESTINATION: fake_lights[3]},
            subentry_type=const.SUBENTRY_ROUTE,
            title="Night route",
            unique_id=None,
        ),
    )
    hass.config_entries.async_add_subentry(
        entry,
        ConfigSubentry(
            data={const.CONF_TRIGGER_ENTITY: MOTION, const.CONF_FACADE: const.FACADE_REAR,
                  const.CONF_PATH: [fake_lights[1], fake_lights[0]], const.CONF_EVENT_TYPES: []},
            subentry_type=const.SUBENTRY_DETERRENCE,
            title="Patio",
            unique_id=None,
        ),
    )
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    runtime = entry.runtime_data
    learning = runtime.learning

    # Twenty-four evenings of a resident switching lights by hand.
    rng = random.Random(7)
    for day in range(24):
        evening = dt_util.as_utc(datetime(2026, 11, 6, 18, 30, tzinfo=tz) + timedelta(days=day))
        moment = evening
        for _ in range(6):
            moment += timedelta(minutes=rng.randint(10, 50))
            freezer.move_to(moment)
            light = rng.choice(fake_lights)
            state = STATE_OFF if hass.states.get(light).state == STATE_ON else STATE_ON
            hass.states.async_set(light, state, context=Context(user_id="resident"))
            await hass.async_block_till_done()
        freezer.move_to(evening + timedelta(hours=8))
        for light in fake_lights:
            if hass.states.get(light).state == STATE_ON:
                hass.states.async_set(light, STATE_OFF, context=Context(user_id="resident"))
        await hass.async_block_till_done()
        freezer.move_to(evening + timedelta(hours=11))
        learning._handle_tick(dt_util.utcnow())
        await hass.async_block_till_done()
    assert len(learning.days) >= 23

    # Values changed from the entities, and tonight planned in Replay and Dream.
    registry = er.async_get(hass)
    for key, value in (("dream_min_days", 7), ("max_lights", 4)):
        number = registry.async_get_entity_id("number", DOMAIN, f"{entry.entry_id}_{key}")
        assert number is not None, key
        await hass.services.async_call(
            "number", "set_value", {"entity_id": number, "value": value}, blocking=True
        )
    freezer.move_to(dt_util.as_utc(datetime(2026, 11, 30, 17, 0, tzinfo=tz)))
    window = runtime.engine._window(dt_util.now().date())
    assert window is not None
    await runtime.replay.async_plan(window)
    await runtime.dream.async_plan(window)
    await hass.async_block_till_done()

    names = _names(hass, entry.entry_id)
    config = _config(entry)
    # What Home Assistant restores at start (numbers, selects, switches, times).
    own = {e.entity_id for e in er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)}
    restored = [
        stored.as_dict()
        for stored in restore_state.async_get(hass).async_get_stored_states()
        if stored.state.entity_id in own
    ]
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    prefix = f"{DOMAIN}.{entry.entry_id}."
    stores = {key[len(prefix):]: value for key, value in hass_storage.items() if key.startswith(prefix)}
    assert set(STORES) <= set(stores), set(stores)
    FIXTURE.mkdir(parents=True, exist_ok=True)
    payloads = {
        "config_entry.json": config,
        "stores.json": {"saved_at": dt_util.utcnow().isoformat(), "stores": stores},
        "restore_state.json": json.loads(json_dumps(restored)),
        "names.json": names,
    }
    for name, payload in payloads.items():
        (FIXTURE / name).write_text(
            json.dumps(payload, indent=1, ensure_ascii=False, sort_keys=True) + "\n",
            encoding="utf-8",
        )


async def test_entry_and_stores_of_0_10_0_load_unchanged(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    fake_lights: list[str],
    freezer: FrozenDateTimeFactory,
) -> None:
    config = _read("config_entry.json")
    saved = _read("stores.json")
    stores = saved["stores"]
    freezer.move_to(datetime.fromisoformat(saved["saved_at"]))
    prefix = f"{DOMAIN}.{config['entry_id']}."
    for name, store in stores.items():
        assert store["key"] == prefix + name
        hass_storage[store["key"]] = json.loads(json.dumps(store))
    _states(hass)
    restored = _read("restore_state.json")
    mock_restore_cache_with_extra_data(
        hass,
        [(State.from_dict(item["state"]), item["extra_data"] or {}) for item in restored],
    )
    entry = MockConfigEntry(
        **{key: value for key, value in config.items() if key != "subentries"},
        subentries_data=config["subentries"],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED

    # 2. No migration and no reconfiguration: the entry is as it was saved...
    assert _config(entry) == config
    # ... and every key of it is still one the code reads.
    known = {
        value
        for name, value in vars(const).items()
        if name.startswith("CONF_") and isinstance(value, str)
    } | {"name"}
    assert set(config["options"]) - known == set()
    assert set(config["data"]) - known == set()
    for sub in config["subentries"]:
        assert set(sub["data"]) - known == set(), sub["title"]

    # 1. What was learned is all there, as it was saved.
    runtime = entry.runtime_data
    assert runtime.learning.days == stores["learning"]["data"]["days"]
    assert runtime.replay._saved == stores["replay"]["data"]
    assert runtime.dream._saved == stores["dream"]["data"]

    # 3. The same entities, unique IDs, devices and services; v0.12.0 only
    # adds the Keep minimum lights switch, on after the update.
    names = _names(hass, entry.entry_id)
    saved = _read("names.json")
    added = [item for item in names["entities"] if item not in saved["entities"]]
    entry_id = entry.entry_id
    assert added == [
        ["switch.luma_presence_keep_minimum", f"{entry_id}_keep_minimum", DOMAIN, None]
    ]
    assert {**names, "entities": [i for i in names["entities"] if i not in added]} == saved
    assert hass.states.get("switch.luma_presence_keep_minimum").state == "on"
    # The settings changed from the entities come back.
    for item in restored:
        entity_id = item["state"]["entity_id"]
        if entity_id.split(".")[0] in ("number", "select", "switch", "time"):
            assert hass.states.get(entity_id).state == item["state"]["state"], entity_id

    # Saved again: the same keys, versions and contents.
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    for name, store in stores.items():
        again = hass_storage[store["key"]]
        assert again["version"] == store["version"], name
        assert again.get("minor_version") == store.get("minor_version"), name
        if name in STORES:
            data = again["data"]
            if name == "engine":
                # v0.12.2 keeps the darkness decisions and the random start
                # and end draws among the values; nothing else changes.
                data = {
                    **data,
                    "values": {
                        key: value
                        for key, value in data["values"].items()
                        if key not in (const.VALUE_DARKNESS, const.VALUE_JITTER)
                    },
                }
            assert data == store["data"], name
