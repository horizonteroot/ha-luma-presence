"""Tests for v0.11.1: a deterrence reaction when the house stops being empty."""

from __future__ import annotations

import asyncio
from datetime import date, timedelta
from typing import Any
from unittest.mock import AsyncMock

from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import Context, HomeAssistant, ServiceCall
from homeassistant.util import dt as dt_util

from custom_components.luma_presence import deterrence as deterrence_module
from custom_components.luma_presence.const import (
    CONF_ALARM_CONTROL,
    CONF_FRONT_LIGHTS,
    CONF_PATH,
    CONF_VERIFY_TIMEOUT,
    EVENT_DETERRENCE,
    OWNER_DETERRENCE,
    OWNER_SIMULATION,
    STOP_KEEP_IF_NIGHT,
    STOP_KEEP_ON,
    STOP_OFF_GRADUAL,
    STOP_OFF_NOW,
)
from custom_components.luma_presence.engine import SimulationEngine

from .conftest import until
from .test_v0_7_0 import FRIDAY, TODAY, _move
from .test_v0_8_0 import DETERRENCE, TRIGGER, _detect, _on, _porch, _setup

ALARM = "alarm_control_panel.home_alarm"
PERSON = "person.alex"
SIMULATION = "light.salon"  # a light the simulation switched on
FACADE = "light.bedroom"  # the front light of the reaction
PATH = "light.hall"  # the path light of the reaction
# With alarm control, arming starts the simulation and disarming stops it.
ALARM_CONTROL = {**DETERRENCE, CONF_ALARM_CONTROL: True}


# ----------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------
class Reaction:
    """The waits of a reaction, each held until the test opens it."""

    def __init__(self) -> None:
        self.reached: list[str] = []
        self._gates = {name: asyncio.Event() for name in ("first", "path", "hold")}

    async def sleep(self, seconds: float) -> None:
        name = "hold" if seconds >= 60 else "path" if seconds >= 10 else "first"
        self.reached.append(name)
        await self._gates[name].wait()

    def open(self, *names: str) -> None:
        for name in names:
            self._gates[name].set()

    def close(self, *names: str) -> None:
        for name in names:
            self._gates[name].clear()


@pytest.fixture
def reaction(monkeypatch: pytest.MonkeyPatch) -> Reaction:
    """Gate the first delay, the path delay and the hold of a reaction."""
    waits = Reaction()
    monkeypatch.setattr(deterrence_module, "_sleep", waits.sleep)
    # The random loop of the simulation switches nothing by itself.
    monkeypatch.setattr(SimulationEngine, "_async_step", AsyncMock())
    return waits


async def _away(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    options: dict[str, Any] = DETERRENCE,
    path: list[str] | None = None,
    behavior: str = STOP_KEEP_IF_NIGHT,
    hour: int = 23,
    day: date = TODAY,
) -> MockConfigEntry:
    """An empty house at night; with alarm control, the master switch is on.

    At 23:00 the simulation is running; at 02:00 it waits for the morning.
    """
    _porch(hass, STATE_OFF)
    trigger = {**TRIGGER, CONF_PATH: [PATH] if path is None else path}
    entry = await _setup(
        hass, freezer, options, hour=hour, day=day, triggers=[trigger]
    )
    runtime = entry.runtime_data
    runtime.settings.stop_behavior = behavior
    runtime.settings.stop_interval = 1
    if options.get(CONF_ALARM_CONTROL):
        status = "simulating" if hour == 23 else "waiting"
        await until(hass, lambda: runtime.engine.status == status)
        await runtime.controller.async_switch(SIMULATION, True, OWNER_SIMULATION)
    else:
        assert not runtime.engine.enabled
    assert runtime.deterrence.active()
    return entry


async def _disarm(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    """People are back: the alarm is disarmed and someone is at home."""
    hass.states.async_set(ALARM, "disarmed")
    hass.states.async_set(PERSON, "home")
    await hass.async_block_till_done()
    runtime = entry.runtime_data
    assert not runtime.engine.enabled
    assert not runtime.player.real_absence()


async def _minutes(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    """Let a couple of minutes pass, enough for any gradual switch-off."""
    for _ in range(6):
        await _move(hass, freezer, dt_util.utcnow() + timedelta(seconds=30))
        await hass.async_block_till_done()


def _locked(entry: MockConfigEntry) -> list[str]:
    controller = entry.runtime_data.controller
    return [light for light in (FACADE, PATH, SIMULATION) if controller.is_locked(light)]


async def _hold(hass: HomeAssistant, reaction: Reaction) -> None:
    """Detect someone and let the reaction reach its hold."""
    reaction.open("first", "path")
    await _detect(hass)
    await until(hass, lambda: "hold" in reaction.reached)


# ----------------------------------------------------------------------
# 1. Deterrence lights when the simulation stops
# ----------------------------------------------------------------------
@pytest.mark.parametrize("behavior", [STOP_KEEP_ON, STOP_KEEP_IF_NIGHT])
async def test_stopping_during_the_hold_keeps_only_the_simulation_lights(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    reaction: Reaction,
    behavior: str,
) -> None:
    """Lights kept on when stopping: the reaction still switches its own off."""
    entry = await _away(hass, freezer, ALARM_CONTROL, behavior=behavior)
    runtime = entry.runtime_data
    await _hold(hass, reaction)
    assert _on(hass, FACADE) and _on(hass, PATH)

    await _disarm(hass, entry)
    assert runtime.engine.status == "idle"
    assert _on(hass, FACADE) and _on(hass, PATH) and _on(hass, SIMULATION)
    assert runtime.controller.owner_of(FACADE) == OWNER_DETERRENCE
    assert runtime.controller.owner_of(SIMULATION) is None

    reaction.open("hold")
    await until(hass, lambda: not runtime.deterrence.running)
    await _minutes(hass, freezer)
    assert not _on(hass, FACADE) and not _on(hass, PATH)
    assert _on(hass, SIMULATION)
    assert _locked(entry) == []


@pytest.mark.parametrize("behavior", [STOP_KEEP_ON, STOP_KEEP_IF_NIGHT])
async def test_stopping_during_the_gradual_switch_off(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    reaction: Reaction,
    behavior: str,
) -> None:
    """Stopping while the reaction hands its lights back: it still finishes."""
    # Between the evening and the morning nothing takes the lights over.
    entry = await _away(
        hass, freezer, ALARM_CONTROL, behavior=behavior, hour=2, day=FRIDAY
    )
    runtime = entry.runtime_data
    await _hold(hass, reaction)
    reaction.open("hold")
    # The first light is off, the second one waits for its turn.
    await until(hass, lambda: _on(hass, FACADE) != _on(hass, PATH))
    assert runtime.deterrence._off_task is not None

    await _disarm(hass, entry)
    await _minutes(hass, freezer)
    assert not _on(hass, FACADE) and not _on(hass, PATH)
    assert _on(hass, SIMULATION)
    assert _locked(entry) == []


@pytest.mark.parametrize("behavior", [STOP_OFF_NOW, STOP_OFF_GRADUAL])
async def test_stopping_with_lights_off_takes_the_deterrence_lights_too(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    reaction: Reaction,
    behavior: str,
) -> None:
    """Off now and off gradually switch every light off, as before."""
    entry = await _away(hass, freezer, ALARM_CONTROL, behavior=behavior)
    runtime = entry.runtime_data
    await _hold(hass, reaction)

    await _disarm(hass, entry)
    await _minutes(hass, freezer)
    assert not _on(hass, FACADE) and not _on(hass, PATH) and not _on(hass, SIMULATION)
    # Nothing left to hold: the locks do not wait for the end of the hold.
    await until(hass, lambda: not runtime.deterrence.running)
    assert _locked(entry) == []


async def test_a_light_touched_after_stopping_stays_on(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory, reaction: Reaction
) -> None:
    """The ownership rule holds: a light a person touched is never switched off."""
    entry = await _away(hass, freezer, ALARM_CONTROL, behavior=STOP_KEEP_ON)
    runtime = entry.runtime_data
    await _hold(hass, reaction)
    await _disarm(hass, entry)

    hass.states.async_set(
        FACADE, STATE_ON, {"brightness": 40}, context=Context(user_id="someone")
    )
    await hass.async_block_till_done()
    assert runtime.controller.owner_of(FACADE) is None
    assert runtime.deterrence.running  # the path light is still held

    reaction.open("hold")
    await until(hass, lambda: not runtime.deterrence.running)
    await _minutes(hass, freezer)
    assert _on(hass, FACADE) and not _on(hass, PATH)
    assert _locked(entry) == []


async def test_the_only_light_touched_after_stopping_ends_the_reaction(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory, reaction: Reaction
) -> None:
    """No deterrence light left: the locks are released without waiting."""
    entry = await _away(hass, freezer, ALARM_CONTROL, path=[], behavior=STOP_KEEP_ON)
    runtime = entry.runtime_data
    await _hold(hass, reaction)
    await _disarm(hass, entry)
    assert runtime.deterrence.running and runtime.controller.is_locked(FACADE)

    hass.states.async_set(
        FACADE, STATE_ON, {"brightness": 40}, context=Context(user_id="someone")
    )
    await until(hass, lambda: not runtime.deterrence.running)
    assert _on(hass, FACADE) and _locked(entry) == []


async def test_a_slow_deterrence_light_is_still_switched_off(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory, reaction: Reaction
) -> None:
    """Stopping with no light on yet does not forget the reaction's light."""
    calls: list[ServiceCall] = []

    async def _slow(call: ServiceCall) -> None:
        """The light takes its time to report that it is on."""
        calls.append(call)

    hass.services.async_register("light", "turn_on", _slow)
    entry = await _away(hass, freezer, path=[], behavior=STOP_OFF_NOW)
    runtime = entry.runtime_data
    await hass.services.async_call(
        "switch",
        "turn_on",
        {"entity_id": "switch.luma_presence_simulation"},
        blocking=True,
    )
    await _hold(hass, reaction)
    assert not _on(hass, FACADE)
    assert runtime.controller.owner_of(FACADE) == OWNER_DETERRENCE

    await hass.services.async_call(
        "switch",
        "turn_off",
        {"entity_id": "switch.luma_presence_simulation"},
        blocking=True,
    )
    await hass.async_block_till_done()
    hass.states.async_set(FACADE, STATE_ON, context=calls[0].context)
    await hass.async_block_till_done()
    assert runtime.controller.owner_of(FACADE) == OWNER_DETERRENCE

    hass.services.async_register("light", "turn_off", fake_lights_off(hass))
    reaction.open("hold")
    await until(hass, lambda: not runtime.deterrence.running)
    await _minutes(hass, freezer)
    assert not _on(hass, FACADE)
    assert _locked(entry) == []


def fake_lights_off(hass: HomeAssistant):
    """A turn_off service that keeps the caller context, like the fixture's."""

    async def _handler(call: ServiceCall) -> None:
        ids = call.data["entity_id"]
        for entity_id in [ids] if isinstance(ids, str) else ids:
            hass.states.async_set(entity_id, STATE_OFF, context=call.context)

    return _handler


# ----------------------------------------------------------------------
# 2. No more lights once the house is no longer empty
# ----------------------------------------------------------------------
@pytest.mark.parametrize("options", [ALARM_CONTROL, DETERRENCE], ids=["on", "off"])
async def test_disarming_before_the_first_light(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    reaction: Reaction,
    options: dict[str, Any],
) -> None:
    """Master switch on or off: nothing goes on and it was never a reaction."""
    events = []
    hass.bus.async_listen(EVENT_DETERRENCE, events.append)
    entry = await _away(hass, freezer, options)
    runtime = entry.runtime_data
    deterrence = runtime.deterrence
    await _detect(hass)
    await until(hass, lambda: reaction.reached == ["first"])
    assert deterrence.running

    await _disarm(hass, entry)
    reaction.open("first", "path")
    await until(hass, lambda: not deterrence.running)
    await _minutes(hass, freezer)
    assert not _on(hass, FACADE) and not _on(hass, PATH)
    assert reaction.reached == ["first"]  # no path delay, no hold
    assert _locked(entry) == []
    assert events == [] and deterrence.last is None
    assert deterrence.reactions_tonight == 0
    assert runtime.reporter.report()["deterrence_reactions"] == 0
    sensor = hass.states.get("sensor.luma_presence_last_deterrence")
    assert sensor.attributes["reactions_tonight"] == 0


@pytest.mark.parametrize("options", [ALARM_CONTROL, DETERRENCE], ids=["on", "off"])
async def test_disarming_before_the_path(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    reaction: Reaction,
    options: dict[str, Any],
) -> None:
    """The path stays dark; the light already on ends its hold and goes off."""
    entry = await _away(hass, freezer, options)
    runtime = entry.runtime_data
    deterrence = runtime.deterrence
    reaction.open("first")
    await _detect(hass)
    await until(hass, lambda: reaction.reached == ["first", "path"])
    assert _on(hass, FACADE) and not _on(hass, PATH)

    await _disarm(hass, entry)
    reaction.open("path")
    await until(hass, lambda: "hold" in reaction.reached)
    await _minutes(hass, freezer)
    assert _on(hass, FACADE) and not _on(hass, PATH)  # still holding
    assert deterrence.running and deterrence.reactions_tonight == 1

    reaction.open("hold")
    await until(hass, lambda: not deterrence.running)
    await _minutes(hass, freezer)
    assert not _on(hass, FACADE) and not _on(hass, PATH)
    assert _locked(entry) == []


async def test_turning_the_master_switch_off_stops_a_reaction_too(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory, reaction: Reaction
) -> None:
    """Turned off by hand during the reaction, with the alarm still armed."""
    entry = await _away(hass, freezer, ALARM_CONTROL)
    runtime = entry.runtime_data
    reaction.open("first")
    await _detect(hass)
    await until(hass, lambda: reaction.reached == ["first", "path"])

    await hass.services.async_call(
        "switch",
        "turn_off",
        {"entity_id": "switch.luma_presence_simulation"},
        blocking=True,
    )
    assert runtime.player.real_absence()
    reaction.open("path", "hold")
    await until(hass, lambda: not runtime.deterrence.running)
    await _minutes(hass, freezer)
    assert not _on(hass, FACADE) and not _on(hass, PATH)
    assert _locked(entry) == []

    # With the master switch already off, deterrence keeps working.
    await _move(hass, freezer, dt_util.utcnow() + timedelta(minutes=15))
    reaction.close("hold")
    await _detect(hass)
    await until(hass, lambda: _on(hass, FACADE) and _on(hass, PATH))


async def test_no_replacement_light_after_disarming(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory, reaction: Reaction
) -> None:
    """A light that does not obey is not replaced once people are back."""

    async def _ignore(call: ServiceCall) -> None:
        """switch.oficina, the first front light in configuration order, ignores us."""

    hass.services.async_register("switch", "turn_on", _ignore)
    options = {
        **DETERRENCE,
        CONF_FRONT_LIGHTS: [FACADE, "switch.oficina"],
        CONF_VERIFY_TIMEOUT: 5,
    }
    entry = await _away(hass, freezer, options, path=[])
    runtime = entry.runtime_data
    await _hold(hass, reaction)
    assert runtime.deterrence._held == ["switch.oficina"]

    await _disarm(hass, entry)
    for _ in range(3):
        await _move(hass, freezer, dt_util.utcnow() + timedelta(seconds=6))
    await until(hass, lambda: runtime.controller.failure_counts.get("switch.oficina"))
    await hass.async_block_till_done()
    assert not _on(hass, FACADE) and not _on(hass, "switch.oficina")
    # Nothing left to hold: the reaction ends without waiting.
    await until(hass, lambda: not runtime.deterrence.running)
    assert not runtime.controller.is_locked("switch.oficina")
    assert _locked(entry) == []


async def test_the_test_button_reacts_in_full_at_home(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory, reaction: Reaction
) -> None:
    """Nobody is away and the master switch is off: the test runs anyway."""
    _porch(hass, STATE_OFF)
    entry = await _setup(
        hass, freezer, DETERRENCE, hour=23, triggers=[TRIGGER], absent=False
    )
    runtime = entry.runtime_data
    assert not runtime.player.real_absence() and not runtime.engine.enabled
    events = []
    hass.bus.async_listen(EVENT_DETERRENCE, events.append)

    reaction.open("first", "path")
    await hass.services.async_call(
        "button",
        "press",
        {"entity_id": "button.luma_presence_test_deterrence"},
        blocking=True,
    )
    await until(hass, lambda: "hold" in reaction.reached)
    assert _on(hass, FACADE) and _on(hass, PATH)
    assert events[0].data["test"] is True
    assert runtime.deterrence.reactions_tonight == 1

    reaction.open("hold")
    await until(hass, lambda: not runtime.deterrence.running)
    await _minutes(hass, freezer)
    assert not _on(hass, FACADE) and not _on(hass, PATH)
    assert _locked(entry) == []
