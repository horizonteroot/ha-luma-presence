"""Tests for v0.12.2: parent device areas, decisions kept across restarts,
and no Repairs issue for an entity that is only excluded from learning."""

from __future__ import annotations

from datetime import date, datetime, timedelta
import json
import logging
from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)

from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNAVAILABLE
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import (
    area_registry as ar,
    device_registry as dr,
    entity_registry as er,
    issue_registry as ir,
)
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.util import dt as dt_util

from custom_components.luma_presence.const import (
    CONF_DARKNESS_SENSOR,
    CONF_LEARN_AREAS,
    CONF_LEARN_EXCLUDE,
    CONF_LEARN_EXTRA,
    CONF_MORNING_ENABLED,
    CONF_ORIGIN,
    CONF_PATH,
    DOMAIN,
    START_DARKNESS,
    START_PENDING,
    START_SENSOR_UNAVAILABLE,
)
from custom_components.luma_presence.diagnostics import (
    async_get_config_entry_diagnostics,
)
from custom_components.luma_presence.model import room_key
from custom_components.luma_presence.replay import night_data
from custom_components.luma_presence.scope import (
    entity_area_id,
    resolve_learning_entities,
)

from .conftest import LIGHTS
from .test_v0_2_0 import OPTIONS
from .test_v0_7_0 import FRIDAY, LUX, TODAY, _local, _turn_on
from .test_v0_9_1 import ROUTE, _issue_id, _repair, _setup as _setup_references
from .test_v0_12_0 import _later, _settle

YESTERDAY = TODAY - timedelta(days=1)
LONG_AGO = TODAY - timedelta(days=10)
# Decisions and draws kept across restarts (LightController values).
DARKNESS, JITTER = "darkness", "jitter"


# ----------------------------------------------------------------------
# 1. Area inherited from the parent device
# ----------------------------------------------------------------------
@pytest.fixture
async def relay(hass: HomeAssistant) -> dict[str, str]:
    """A double relay (one child device per channel) behind a hub."""
    areas = ar.async_get(hass)
    devices = dr.async_get(hass)
    entities = er.async_get(hass)
    kitchen = areas.async_create("Kitchen")
    bedroom = areas.async_create("Bedroom 1")
    hallway = areas.async_create("Hallway")

    other = MockConfigEntry(domain="test")
    other.add_to_hass(hass)

    hub = devices.async_get_or_create(
        config_entry_id=other.entry_id, identifiers={("test", "hub")}
    )
    devices.async_update_device(hub.id, area_id=hallway.id)
    parent = devices.async_get_or_create(
        config_entry_id=other.entry_id,
        identifiers={("test", "relay")},
        via_device_id=hub.id,
    )
    devices.async_update_device(parent.id, area_id=kitchen.id)
    first = devices.async_get_or_create_child(
        config_entry_id=other.entry_id,
        identifiers={("test", "relay-1")},
        name="Relay 1",
        parent_device_id=parent.id,
    )
    second = devices.async_get_or_create_child(
        config_entry_id=other.entry_id,
        identifiers={("test", "relay-2")},
        name="Relay 2",
        parent_device_id=parent.id,
    )
    devices.async_update_child_device(second.id, area_id=bedroom.id)
    # An ordinary device without an area, reached through the hub.
    plain = devices.async_get_or_create(
        config_entry_id=other.entry_id,
        identifiers={("test", "plain")},
        via_device_id=hub.id,
    )
    assert first.area_id is None and plain.area_id is None
    assert plain.via_device_id == hub.id

    def light(unique_id: str, device_id: str, area_id: str | None = None) -> str:
        entry = entities.async_get_or_create(
            "light", "test", unique_id, original_name=unique_id, device_id=device_id
        )
        if area_id:
            entities.async_update_entity(entry.entity_id, area_id=area_id)
        return entry.entity_id

    return {
        "kitchen": kitchen.id,
        "bedroom": bedroom.id,
        "hallway": hallway.id,
        "parent": parent.id,
        # Child without an area: the area of its parent.
        "inherits": light("inherits", first.id),
        # Child with its own area.
        "child_area": light("child_area", second.id),
        # Entity with its own area on a child without one.
        "entity_area": light("entity_area", first.id, bedroom.id),
        # Not a child: the hub it is reached through gives no area.
        "plain": light("plain", plain.id),
    }


async def test_child_device_inherits_the_area_of_its_parent(
    hass: HomeAssistant, relay: dict[str, str]
) -> None:
    """Entity first, then its device, then the parent device; never the hub."""
    assert entity_area_id(hass, relay["inherits"]) == relay["kitchen"]
    assert entity_area_id(hass, relay["child_area"]) == relay["bedroom"]
    assert entity_area_id(hass, relay["entity_area"]) == relay["bedroom"]
    assert entity_area_id(hass, relay["plain"]) is None

    kitchen = resolve_learning_entities(
        hass, {**OPTIONS, CONF_LEARN_AREAS: [relay["kitchen"]]}
    )
    assert relay["inherits"] in kitchen
    for other in ("child_area", "entity_area", "plain"):
        assert relay[other] not in kitchen
    hallway = resolve_learning_entities(
        hass, {**OPTIONS, CONF_LEARN_AREAS: [relay["hallway"]]}
    )
    assert relay["plain"] not in hallway


async def test_without_effective_area_helper(
    hass: HomeAssistant, relay: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    """Home Assistant before 2026.9: the area of the entity or of its device."""
    monkeypatch.delattr(dr, "async_get_effective_area_id")
    assert entity_area_id(hass, relay["inherits"]) is None
    assert entity_area_id(hass, relay["child_area"]) == relay["bedroom"]
    assert entity_area_id(hass, relay["entity_area"]) == relay["bedroom"]
    assert entity_area_id(hass, relay["plain"]) is None
    assert relay["inherits"] not in resolve_learning_entities(
        hass, {**OPTIONS, CONF_LEARN_AREAS: [relay["kitchen"]]}
    )


async def test_learned_event_without_area_counts_in_the_parent_room(
    hass: HomeAssistant, relay: dict[str, str]
) -> None:
    """Events learned with no area are not rewritten: today's area is used."""
    light = relay["inherits"]
    days = {
        "2026-10-01": {
            "exposure": [[0, 86400]],
            "events": [[light, STATE_ON, 72000, None], [light, STATE_OFF, 75000, None]],
        },
        "2026-10-02": {"exposure": [[0, 86400]], "events": []},
    }
    night = night_data(days, date(2026, 10, 1), lambda e: entity_area_id(hass, e))
    assert night is not None
    assert [event.area_id for event in night.events] == [relay["kitchen"]] * 2
    assert room_key(light, night.events[0].area_id) == relay["kitchen"]
    # Nothing was rewritten.
    assert days["2026-10-01"]["events"][0][3] is None


async def test_scope_follows_the_area_of_the_parent(
    hass: HomeAssistant,
    fake_lights,
    relay: dict[str, str],
    freezer: FrozenDateTimeFactory,
) -> None:
    """Moving the parent device moves the lights of its children."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="LumaPresence",
        options={**OPTIONS, CONF_LEARN_AREAS: [relay["kitchen"]]},
        version=3,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    learning = entry.runtime_data.learning
    assert relay["inherits"] in learning.entities

    for area, learned in ((relay["bedroom"], False), (relay["kitchen"], True)):
        dr.async_get(hass).async_update_device(relay["parent"], area_id=area)
        await hass.async_block_till_done()
        async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=6))
        await hass.async_block_till_done()
        assert (relay["inherits"] in learning.entities) is learned


# ----------------------------------------------------------------------
# 2. Start and end decisions kept across restarts
# ----------------------------------------------------------------------
async def _set(hass: HomeAssistant, entity_id: str, value: Any) -> None:
    """Change a setting through its entity, so a restart restores it."""
    domain = entity_id.split(".", maxsplit=1)[0]
    if domain == "switch":
        service, data = ("turn_on" if value else "turn_off"), {}
    else:
        service, data = "set_value", {"value": value}
    await hass.services.async_call(
        domain, service, {"entity_id": entity_id, **data}, blocking=True
    )


def _store_key(entry: MockConfigEntry) -> str:
    return f"{DOMAIN}.{entry.entry_id}.engine"


async def _setup(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    when: datetime,
    *,
    lux: str | None = "500",
    options: dict[str, Any] | None = None,
    jitter: bool = False,
    hass_storage: dict[str, Any] | None = None,
    stored: dict[str, Any] | None = None,
) -> MockConfigEntry:
    """The empty house at a time; `stored`: what the engine store held."""
    freezer.move_to(when)
    hass.states.async_set("person.alex", "not_home")
    hass.states.async_set("alarm_control_panel.home_alarm", "armed_away")
    sensor = {}
    if lux is not None:
        hass.states.async_set(LUX, lux)
        sensor = {CONF_DARKNESS_SENSOR: LUX}
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="LumaPresence",
        options={**OPTIONS, **sensor, **(options or {})},
        version=3,
    )
    entry.add_to_hass(hass)
    if stored is not None:
        assert hass_storage is not None
        hass_storage[_store_key(entry)] = {
            "version": 1,
            "minor_version": 1,
            "key": _store_key(entry),
            "data": stored,
        }
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    for name in ("delayed_start", "delayed_end"):
        await _set(hass, f"switch.luma_presence_{name}", jitter)
    # Two lights, always: the simulation never switches one off by itself.
    for name, value in (
        ("min_lights", 2),
        ("max_lights", 2),
        ("min_front_lights", 1),
        ("min_dwell", 1),
        ("max_dwell", 1),
        ("stop_interval", 5),
    ):
        await _set(hass, f"number.luma_presence_{name}", value)
    await hass.async_block_till_done()
    return entry


async def _go(hass: HomeAssistant, freezer: FrozenDateTimeFactory, when: datetime) -> None:
    """Let time pass until `when`, minute by minute."""
    await _later(hass, freezer, (when - dt_util.utcnow()).total_seconds(), step=60)


async def _dark_evening(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, **kwargs: Any
) -> MockConfigEntry:
    """It gets dark at 19:10: the simulation starts at 19:15, two lights on."""
    entry = await _setup(hass, freezer, _local(TODAY, 18), **kwargs)
    await _turn_on(hass)
    await _go(hass, freezer, _local(TODAY, 19, 10))
    hass.states.async_set(LUX, "10")
    await _go(hass, freezer, _local(TODAY, 19, 25))
    engine = entry.runtime_data.engine
    assert engine.status == "simulating"
    assert engine.context.evening_decision(TODAY) == (_local(TODAY, 19, 15), START_DARKNESS)
    assert len(_lit(hass)) == 2
    return entry


def _lit(hass: HomeAssistant) -> set[str]:
    return {light for light in LIGHTS if hass.states.get(light).state == STATE_ON}


def _switch_offs(hass: HomeAssistant) -> list[str]:
    """The simulation lights switched off from now on."""
    offs: list[str] = []

    @callback
    def _changed(event: Event) -> None:
        if event.data["new_state"].state == STATE_OFF:
            offs.append(event.data["entity_id"])

    async_track_state_change_event(hass, LIGHTS, _changed)
    return offs


async def _restart(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    entry: MockConfigEntry,
    late_sensor: str | None = None,
) -> None:
    """Reload the entry; `late_sensor`: the value it reports 20 seconds later."""
    if late_sensor is not None:
        hass.states.async_set(LUX, STATE_UNAVAILABLE)
        await hass.async_block_till_done()
    assert await hass.config_entries.async_reload(entry.entry_id)
    await _settle(hass)
    if late_sensor is not None:
        await _later(hass, freezer, 20, step=10)
        hass.states.async_set(LUX, late_sensor)
        await _settle(hass)


@pytest.mark.parametrize(
    ("hour", "minute", "late_sensor"),
    [
        pytest.param(20, 30, None, id="a-after-the-latest-start"),
        pytest.param(19, 40, None, id="b-before-the-latest-start"),
        pytest.param(19, 40, "10", id="c-sensor-late-after-sunset"),
    ],
)
async def test_restart_keeps_the_evening_decision(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    hour: int,
    minute: int,
    late_sensor: str | None,
) -> None:
    """Same start and reason, the simulation goes on, no light is switched off."""
    entry = await _dark_evening(hass, freezer)
    await _go(hass, freezer, _local(TODAY, hour, minute))
    engine = entry.runtime_data.engine
    decision = engine.context.evening_decision(TODAY)
    window = engine._evening(TODAY)
    lit = _lit(hass)
    offs = _switch_offs(hass)

    await _restart(hass, freezer, entry, late_sensor)
    engine = entry.runtime_data.engine
    assert engine.context.evening_decision(TODAY) == decision
    assert engine._evening(TODAY) == window
    assert engine.status == "simulating"
    assert engine.window_reason == START_DARKNESS

    await _later(hass, freezer, 10 * 60, step=30)
    assert engine.status == "simulating"
    assert engine.context.evening_decision(TODAY) == decision
    assert offs == []
    assert _lit(hass) == lit


@pytest.mark.parametrize("late_sensor", [None, "800"])
async def test_restart_does_not_start_an_ended_morning_again(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    late_sensor: str | None,
) -> None:
    """d: ended by daylight before the morning limit; a restart keeps it ended."""
    entry = await _setup(
        hass, freezer, _local(FRIDAY, 6), lux="5", options={CONF_MORNING_ENABLED: True}
    )
    await _turn_on(hass)
    await _go(hass, freezer, _local(FRIDAY, 6, 40))
    engine = entry.runtime_data.engine
    assert engine.status == "simulating"
    await _go(hass, freezer, _local(FRIDAY, 7, 50))
    hass.states.async_set(LUX, "800")
    await _go(hass, freezer, _local(FRIDAY, 8, 5))
    assert engine.status == "waiting"
    assert _lit(hass) == set()
    ended = engine._morning(FRIDAY)
    assert ended[1] == _local(FRIDAY, 7, 55)

    ons: list[str] = []

    @callback
    def _changed(event: Event) -> None:
        if event.data["new_state"].state == STATE_ON:
            ons.append(event.data["entity_id"])

    async_track_state_change_event(hass, LIGHTS, _changed)
    await _restart(hass, freezer, entry, late_sensor)
    engine = entry.runtime_data.engine
    assert engine.status == "waiting"
    assert engine._morning(FRIDAY) == ended
    await _later(hass, freezer, 10 * 60, step=30)
    assert engine.status == "waiting"
    assert ons == []


async def test_restart_after_midnight_keeps_the_evening_before(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The window of the evening before is still open: its decision is kept."""
    entry = await _dark_evening(hass, freezer)
    await _go(hass, freezer, _local(FRIDAY, 0, 10))
    engine = entry.runtime_data.engine
    decision = engine.context.evening_decision(TODAY)
    window = engine._evening(TODAY)
    offs = _switch_offs(hass)

    await _restart(hass, freezer, entry)
    engine = entry.runtime_data.engine
    assert engine.context.evening_decision(TODAY) == decision
    assert engine._evening(TODAY) == window
    assert engine.status == "simulating"
    assert offs == []


async def test_first_start_with_a_late_sensor(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Started without the sensor and nothing saved: its return stops nothing."""
    entry = await _setup(hass, freezer, _local(TODAY, 19, 40), lux=STATE_UNAVAILABLE)
    await _turn_on(hass)
    engine = entry.runtime_data.engine
    await _later(hass, freezer, 5 * 60, step=30)
    assert engine.status == "simulating"
    decision = engine.context.evening_decision(TODAY)
    assert decision[1] == START_SENSOR_UNAVAILABLE
    lit = _lit(hass)
    assert len(lit) == 2
    offs = _switch_offs(hass)

    hass.states.async_set(LUX, "10")
    await _later(hass, freezer, 10 * 60, step=30)
    assert engine.status == "simulating"
    assert engine.context.evening_decision(TODAY) == decision
    assert offs == []
    assert _lit(hass) == lit

    # Kept like any other decision.
    await _restart(hass, freezer, entry)
    engine = entry.runtime_data.engine
    assert engine.context.evening_decision(TODAY) == decision
    assert engine.status == "simulating"
    assert offs == []


async def test_daylight_guard_ends_a_window_started_without_the_sensor(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The sensor comes back and says it is day: the daylight guard still rules."""
    entry = await _setup(hass, freezer, _local(TODAY, 19, 40), lux=STATE_UNAVAILABLE)
    await _turn_on(hass)
    engine = entry.runtime_data.engine
    await _later(hass, freezer, 5 * 60, step=30)
    assert engine.status == "simulating" and len(_lit(hass)) == 2

    hass.states.async_set(LUX, "800")
    await _later(hass, freezer, 10 * 60, step=30)
    assert engine.status == "waiting"
    assert _lit(hass) == set()


async def test_pending_decision_is_not_kept(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """A restart while it is pending: nothing saved, decided as usual."""
    entry = await _setup(hass, freezer, _local(TODAY, 18))
    await _turn_on(hass)
    await _go(hass, freezer, _local(TODAY, 19))
    engine = entry.runtime_data.engine
    assert engine.context.evening_decision(TODAY)[1] == START_PENDING
    saved = entry.runtime_data.controller.get_value(DARKNESS) or {}
    assert TODAY.isoformat() not in saved.get("evenings", {})

    await _restart(hass, freezer, entry)
    engine = entry.runtime_data.engine
    assert engine.context.evening_decision(TODAY)[1] == START_PENDING
    assert engine.status == "waiting"
    await _go(hass, freezer, _local(TODAY, 19, 10))
    hass.states.async_set(LUX, "10")
    await _go(hass, freezer, _local(TODAY, 19, 17))
    assert engine.context.evening_decision(TODAY) == (_local(TODAY, 19, 15), START_DARKNESS)
    assert engine.status == "simulating"
    saved = entry.runtime_data.controller.get_value(DARKNESS)
    assert saved["evenings"][TODAY.isoformat()] == [
        _local(TODAY, 19, 15).isoformat(),
        START_DARKNESS,
    ]


async def test_restart_keeps_the_random_start_and_end(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Sunset start with random start and end: the same draw after a restart."""
    draw = [0.0]
    monkeypatch.setattr(
        "custom_components.luma_presence.engine.random.random", lambda: draw[0]
    )
    entry = await _setup(hass, freezer, _local(TODAY, 18), lux=None, jitter=True)
    await _turn_on(hass)
    await _go(hass, freezer, _local(TODAY, 19, 45))  # sunset is at about 19:35
    engine = entry.runtime_data.engine
    assert engine.settings.delayed_start and engine.settings.delayed_end
    assert engine.status == "simulating"
    window = engine._evening(TODAY)
    offs = _switch_offs(hass)

    # A new draw would start 27 minutes after sunset.
    draw[0] = 0.9
    await _restart(hass, freezer, entry)
    engine = entry.runtime_data.engine
    assert engine.settings.delayed_start and engine.settings.delayed_end
    assert engine._evening(TODAY) == window
    assert engine.status == "simulating"
    assert offs == []


_AT = "2026-10-15T17:15:00+00:00"


@pytest.mark.parametrize(
    "values",
    [
        {DARKNESS: "garbage"},
        {DARKNESS: ["garbage"]},
        {DARKNESS: {"evenings": "garbage", "mornings": 5}},
        {DARKNESS: {"evenings": {"not-a-date": [_AT, START_DARKNESS]}}},
        {DARKNESS: {"evenings": {TODAY.isoformat(): [12345, START_DARKNESS]}}},
        {DARKNESS: {"evenings": {TODAY.isoformat(): ["2026-10-15T19:15:00", START_DARKNESS]}}},
        {DARKNESS: {"evenings": {TODAY.isoformat(): [_AT]}}},
        {DARKNESS: {"evenings": {TODAY.isoformat(): [_AT, "no_such_reason"]}}},
        # A pending start is never a decision.
        {DARKNESS: {"evenings": {TODAY.isoformat(): [_AT, START_PENDING]}}},
        {DARKNESS: {"mornings": {TODAY.isoformat(): "garbage"}}},
        {JITTER: "garbage"},
        {JITTER: {TODAY.isoformat(): [0.5]}},
        {JITTER: {TODAY.isoformat(): ["a", "b"]}},
        {JITTER: {TODAY.isoformat(): [5.0, -1.0]}},
        {JITTER: {"not-a-date": [0.5, 0.5]}},
    ],
)
async def test_corrupt_saved_decisions_are_ignored(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    hass_storage: dict[str, Any],
    caplog: pytest.LogCaptureFixture,
    values: dict[str, Any],
) -> None:
    """It starts, says so in the log and decides as if nothing was saved."""
    entry = await _setup(
        hass,
        freezer,
        _local(TODAY, 18),
        hass_storage=hass_storage,
        stored={"owned": {}, "values": values},
    )
    assert "Ignoring saved" in caplog.text
    await _turn_on(hass)
    engine = entry.runtime_data.engine
    assert engine.context.evening_decision(TODAY)[1] == START_PENDING
    assert all(0 <= value <= 1 for value in engine._jitter[TODAY])
    await _go(hass, freezer, _local(TODAY, 19, 10))
    hass.states.async_set(LUX, "10")
    await _go(hass, freezer, _local(TODAY, 19, 17))
    assert engine.context.evening_decision(TODAY) == (_local(TODAY, 19, 15), START_DARKNESS)
    assert engine.status == "simulating"


async def test_data_saved_by_0_12_1(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    hass_storage: dict[str, Any],
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Updating from 0.12.1: nothing to restore, no error and no warning."""
    master = {"origin": "manual", "at": "2026-10-14T16:00:00+00:00"}
    entry = await _setup(
        hass,
        freezer,
        _local(TODAY, 18),
        hass_storage=hass_storage,
        stored={"owned": {"light.salon": "simulation"}, "values": {"master": master}},
    )
    assert not [
        record
        for record in caplog.records
        if record.levelno >= logging.WARNING and record.name.startswith("custom_components")
    ]
    controller = entry.runtime_data.controller
    assert controller.get_value("master") == master
    engine = entry.runtime_data.engine
    await _turn_on(hass)
    assert engine.context.evening_decision(TODAY)[1] == START_PENDING
    await _go(hass, freezer, _local(TODAY, 19, 10))
    hass.states.async_set(LUX, "10")
    await _go(hass, freezer, _local(TODAY, 19, 17))
    assert engine.status == "simulating"


async def test_store_is_written_once_per_decision(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Sensor readings do not write the store: only a new decision does."""
    entry = await _setup(hass, freezer, _local(TODAY, 18))
    await _turn_on(hass)
    controller = entry.runtime_data.controller
    writes: list[str] = []
    set_value = controller.set_value

    def _counting(key: str, value: Any) -> None:
        writes.append(key)
        set_value(key, value)

    monkeypatch.setattr(controller, "set_value", _counting)
    await _go(hass, freezer, _local(TODAY, 19, 10))
    for lux in range(40, 10, -1):
        hass.states.async_set(LUX, str(lux))
        await _later(hass, freezer, 20, step=20)
    assert entry.runtime_data.engine.status == "simulating"
    for lux in range(10, 0, -1):
        hass.states.async_set(LUX, str(lux))
        await _later(hass, freezer, 20, step=20)
    assert writes == [DARKNESS]


async def test_old_decisions_are_forgotten(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    hass_storage: dict[str, Any],
) -> None:
    """Decisions and draws older than 3 days are dropped."""

    def at(day: date) -> str:
        return _local(day, 19, 15).isoformat()

    values = {
        DARKNESS: {
            "evenings": {
                LONG_AGO.isoformat(): [at(LONG_AGO), START_DARKNESS],
                YESTERDAY.isoformat(): [at(YESTERDAY), START_DARKNESS],
            },
            "mornings": {LONG_AGO.isoformat(): at(LONG_AGO)},
        },
        JITTER: {LONG_AGO.isoformat(): [0.1, 0.2], YESTERDAY.isoformat(): [0.3, 0.4]},
    }
    entry = await _setup(
        hass,
        freezer,
        _local(TODAY, 18),
        hass_storage=hass_storage,
        stored={"owned": {}, "values": values},
    )
    await _turn_on(hass)
    engine = entry.runtime_data.engine
    assert engine.context.evening_decision(YESTERDAY) == (
        _local(YESTERDAY, 19, 15),
        START_DARKNESS,
    )
    assert engine._jitter[YESTERDAY] == (0.3, 0.4)
    await _go(hass, freezer, _local(TODAY, 19, 10))
    hass.states.async_set(LUX, "10")
    await _go(hass, freezer, _local(TODAY, 19, 17))

    controller = entry.runtime_data.controller
    saved = controller.get_value(DARKNESS)
    assert set(saved["evenings"]) == {YESTERDAY.isoformat(), TODAY.isoformat()}
    assert saved["mornings"] == {}
    jitter = controller.get_value(JITTER)
    assert LONG_AGO.isoformat() not in jitter
    assert jitter[YESTERDAY.isoformat()] == [0.3, 0.4]


async def test_diagnostics_expose_nothing_new(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The saved decisions and draws are not added to the diagnostics."""
    entry = await _dark_evening(hass, freezer)
    data = await async_get_config_entry_diagnostics(hass, entry)
    assert set(data) == {
        "version",
        "options",
        "subentries",
        "engine",
        "sequences",
        "learning",
        "model",
        "tonight",
        "context",
        "verification",
        "covers",
        "last_night_report",
        "last_deterrence",
        "ai",
    }
    assert set(data["context"]) == {
        "night_type",
        "night_type_source",
        "weather",
        "daylight",
        "evening_start_reason",
        "morning_window",
    }
    assert set(data["engine"]) == {
        "mode",
        "status",
        "enabled",
        "activated_by",
        "next_event",
        "next_event_kind",
        "next_event_reason",
        "owned_lights",
        "locked",
    }
    text = json.dumps(data)
    assert "evenings" not in text and START_DARKNESS + '"]' not in text


# ----------------------------------------------------------------------
# 3. No Repairs issue for an entity that is only excluded from learning
# ----------------------------------------------------------------------
GONE = "light.gone_led"


async def test_excluded_only_entity_raises_no_issue(
    hass: HomeAssistant, fake_lights, hass_storage: dict[str, Any]
) -> None:
    """It may come back: no issue, and it stays in the excluded entities."""
    entry = await _setup_references(
        hass, hass_storage, options={**OPTIONS, CONF_LEARN_EXCLUDE: [GONE]}, learned=None
    )
    assert ir.async_get(hass).async_get_issue(DOMAIN, _issue_id(entry, GONE)) is None
    assert entry.options[CONF_LEARN_EXCLUDE] == [GONE]


async def test_excluded_entity_used_elsewhere_keeps_its_issue(
    hass: HomeAssistant, fake_lights, hass_storage: dict[str, Any]
) -> None:
    """Also on a route: the issue stays and its flow lists both uses."""
    entry = await _setup_references(
        hass,
        hass_storage,
        options={**OPTIONS, CONF_LEARN_EXCLUDE: [GONE]},
        routes=[{**ROUTE, CONF_ORIGIN: "light.salon", CONF_PATH: [GONE]}],
        learned=None,
    )
    issue = ir.async_get(hass).async_get_issue(DOMAIN, _issue_id(entry, GONE))
    assert issue is not None and issue.is_fixable
    _manager, result = await _repair(hass, issue.issue_id)
    usages = result["description_placeholders"]["usages"].splitlines()
    assert len(usages) == 2
    assert any("xcluded" in line for line in usages)
    assert any("Bath" in line for line in usages)
    assert entry.options[CONF_LEARN_EXCLUDE] == [GONE]


async def test_missing_additional_entity_still_raises_an_issue(
    hass: HomeAssistant, fake_lights, hass_storage: dict[str, Any]
) -> None:
    """Additional entities are learned from: a missing one is still reported."""
    entry = await _setup_references(
        hass, hass_storage, options={**OPTIONS, CONF_LEARN_EXTRA: [GONE]}, learned=None
    )
    assert ir.async_get(hass).async_get_issue(DOMAIN, _issue_id(entry, GONE)) is not None


async def test_issue_of_an_excluded_only_entity_is_removed(
    hass: HomeAssistant, fake_lights, hass_storage: dict[str, Any]
) -> None:
    """An issue raised by an older version goes away when updating."""
    entry = await _setup_references(
        hass, hass_storage, options={**OPTIONS, CONF_LEARN_EXCLUDE: [GONE]}, learned=None
    )
    registry = ir.async_get(hass)
    assert await hass.config_entries.async_unload(entry.entry_id)
    ir.async_create_issue(
        hass,
        DOMAIN,
        _issue_id(entry, GONE),
        is_fixable=True,
        severity=ir.IssueSeverity.WARNING,
        translation_key="missing_entity",
        translation_placeholders={"title": entry.title, "entity_id": GONE},
        data={"entry_id": entry.entry_id, "entity_id": GONE},
    )
    assert registry.async_get_issue(DOMAIN, _issue_id(entry, GONE)) is not None
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert registry.async_get_issue(DOMAIN, _issue_id(entry, GONE)) is None
    assert entry.options[CONF_LEARN_EXCLUDE] == [GONE]


async def test_renaming_an_excluded_entity_is_followed(
    hass: HomeAssistant, fake_lights, hass_storage: dict[str, Any]
) -> None:
    """The excluded entities follow an entity ID rename, as before."""
    registry = er.async_get(hass)
    registry.async_get_or_create("light", "test", "led", suggested_object_id="plug_led")
    hass.states.async_set("light.plug_led", STATE_OFF)
    entry = await _setup_references(
        hass,
        hass_storage,
        options={**OPTIONS, CONF_LEARN_EXCLUDE: ["light.plug_led"]},
        learned=None,
    )
    registry.async_update_entity("light.plug_led", new_entity_id="light.kitchen_plug_led")
    await hass.async_block_till_done()
    assert entry.options[CONF_LEARN_EXCLUDE] == ["light.kitchen_plug_led"]
