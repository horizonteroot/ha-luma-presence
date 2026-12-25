"""Tests for v0.12.0: minimum lights in Replay and Dream, and lights left on."""

from __future__ import annotations

import asyncio
from datetime import date, timedelta
from typing import Any

from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_capture_events,
)

from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNAVAILABLE
from homeassistant.core import Context, Event, HomeAssistant, callback
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.util import dt as dt_util

from custom_components.luma_presence.const import (
    ACTION_REASON_MINIMUM,
    CONF_FRONT_LIGHTS,
    CONF_LIGHTS,
    CONF_REAR_LIGHTS,
    CONF_VERIFY_TIMEOUT,
    EVENT_ACTION,
    KEEP_STAGGER_S,
    OWNER_DETERRENCE,
    OWNER_SEQUENCE,
    OWNER_SIMULATION,
    STOP_KEEP_IF_NIGHT,
    STOP_KEEP_ON,
    STOP_OFF_GRADUAL,
    STOP_OFF_NOW,
)
from custom_components.luma_presence.plan import (
    NightPlan,
    Timeline,
    Transition,
    to_night_seconds,
)

from .conftest import LIGHT_DELAYS, until
from .test_v0_7_0 import TODAY, _disobey, _local, _move
from .test_v0_8_0 import _setup

# Every test also runs with lights that report their state late (v0.12.1).
pytestmark = pytest.mark.parametrize("light_delay", LIGHT_DELAYS)

# Two front lights, one rear light and one interior light.
# (A switch would not do: loading the integration replaces its fake service.)
FRONT = ["light.bedroom", "light.porch"]
REAR = ["light.hall"]
INTERIOR = "light.salon"
SIM = [*FRONT, *REAR, INTERIOR]
FACADES = {CONF_LIGHTS: SIM, CONF_FRONT_LIGHTS: FRONT, CONF_REAR_LIGHTS: REAR}
# Living room lamps: in the learning scope, not simulation lights.
LAMPS = ["light.living_lamp_1", "light.living_lamp_2"]


# ----------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------
async def _house(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    *,
    hour: int = 21,
    minute: int = 0,
    day: date = TODAY,
    absent: bool = True,
    options: dict[str, Any] | None = None,
    limits: tuple[int, int, int, int] = (0, 5, 0, 0),
) -> MockConfigEntry:
    """The house at a time; `limits`: min lights, max lights, front, rear."""
    for lamp in [*LAMPS, "light.porch"]:
        if hass.states.get(lamp) is None:
            hass.states.async_set(lamp, STATE_OFF)
    entry = await _setup(
        hass,
        freezer,
        {**FACADES, **(options or {})},
        hour=hour,
        minute=minute,
        day=day,
        absent=absent,
    )
    settings = entry.runtime_data.settings
    (
        settings.min_lights,
        settings.max_lights,
        settings.min_front_lights,
        settings.min_rear_lights,
    ) = limits
    settings.min_dwell = settings.max_dwell = 5
    settings.stop_interval = 1
    return entry


def _plan(
    transitions: list[tuple[float, str, str]] = (),
    initial: dict[str, str] | None = None,
    *,
    night: date = TODAY,
    before: float = 60,
    after: float = 3 * 3600,
) -> NightPlan:
    """A plan whose window started `before` seconds ago; times from now."""
    now = to_night_seconds(dt_util.as_local(dt_util.utcnow()), night)
    return NightPlan(
        night=night,
        window=(now - before, now + after),
        timeline=Timeline(
            dict(initial or {}),
            [Transition(now + at, target, state) for at, target, state in transitions],
        ),
        source="replay",
        seed=1,
    )


async def _play(hass: HomeAssistant, entry: MockConfigEntry, plan: NightPlan) -> asyncio.Task:
    player = entry.runtime_data.player
    task = hass.async_create_background_task(player.async_play(plan), "test_play")
    await until(hass, lambda: player.active)
    await _settle(hass)
    return task


async def _settle(hass: HomeAssistant) -> None:
    for _ in range(5):
        await hass.async_block_till_done()
        await asyncio.sleep(0)


async def _later(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, seconds: float, step: float = 30
) -> None:
    """Let time pass in steps, firing the timers on the way."""
    end = dt_util.utcnow() + timedelta(seconds=seconds)
    while (now := dt_util.utcnow()) < end:
        await _move(hass, freezer, min(now + timedelta(seconds=step), end))
        await _settle(hass)


def _on(hass: HomeAssistant, lights: list[str] = SIM) -> set[str]:
    return {light for light in lights if hass.states.get(light).state == STATE_ON}


class Watch:
    """Every state of the simulation lights since the watch started."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.counts: list[tuple[int, int, int]] = []
        self._unsub = async_track_state_change_event(hass, SIM, self._changed)

    @callback
    def _changed(self, _event: Event) -> None:
        on = _on(self.hass)
        self.counts.append((len(on), len(on & set(FRONT)), len(on & set(REAR))))

    def never_below(self, total: int, front: int, rear: int) -> bool:
        return all(
            t >= total and f >= front and r >= rear for t, f, r in self.counts
        )


def _actions(events: list[Event]) -> list[tuple[str, str, str | None]]:
    return [
        (e.data["entity_id"], e.data["action"], e.data.get("reason"))
        for e in events
        if e.data["entity_id"]
    ]


# ----------------------------------------------------------------------
# 1. Minimums
# ----------------------------------------------------------------------
async def test_an_empty_plan_gets_the_minimum_lights(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Front first, then rear, then the rest; marked as minimum."""
    entry = await _house(hass, freezer, limits=(4, 5, 2, 1))
    events = async_capture_events(hass, EVENT_ACTION)
    task = await _play(hass, entry, _plan())
    assert _on(hass) == set(SIM)
    controller = entry.runtime_data.controller
    assert all(controller.owner_of(light) == OWNER_SIMULATION for light in SIM)
    assert all(reason == ACTION_REASON_MINIMUM for _, _, reason in _actions(events))
    # Front lights went on first, the interior one last.
    order = [light for light, _, _ in _actions(events)]
    assert set(order[:2]) == set(FRONT)
    assert order[2:] == [*REAR, INTERIOR]
    player = entry.runtime_data.player
    assert all(player.desired_state(light) == STATE_ON for light in SIM)
    task.cancel()


@pytest.mark.parametrize(
    ("limits", "light"),
    [
        ((0, 5, 1, 0), "light.bedroom"),
        ((0, 5, 0, 1), "light.hall"),
        ((1, 5, 0, 0), INTERIOR),
    ],
    ids=["front", "rear", "total"],
)
async def test_a_switch_off_that_would_break_a_minimum_waits(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    limits: tuple[int, int, int, int],
    light: str,
) -> None:
    """The light stays on as a filler until another one covers the minimum."""
    entry = await _house(hass, freezer, limits=limits)
    plan = _plan(
        [(60, light, STATE_OFF), (20 * 60, "light.extra", STATE_ON)],
        {light: STATE_ON},
    )
    task = await _play(hass, entry, plan)
    assert _on(hass) == {light}
    watch = Watch(hass)
    await _later(hass, freezer, 90)
    assert light in _on(hass)  # the plan wanted it off
    assert entry.runtime_data.player.desired_state(light) == STATE_ON
    # Later, relieved or still on: never below the minimum.
    await _later(hass, freezer, 15 * 60)
    total, _, front, rear = limits
    assert watch.never_below(total, front, rear)
    assert len(_on(hass)) == 1
    task.cancel()


async def test_a_filler_is_relieved_without_a_gap(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """After its dwell another light of the facade goes on first, then it goes off."""
    entry = await _house(hass, freezer, limits=(0, 5, 1, 0))
    events = async_capture_events(hass, EVENT_ACTION)
    task = await _play(hass, entry, _plan())
    (first,) = _on(hass)
    assert first in FRONT
    watch = Watch(hass)
    await _later(hass, freezer, 4 * 60)
    assert _on(hass) == {first}  # at least the minimum dwell
    await _later(hass, freezer, 2 * 60, step=2)
    (second,) = _on(hass)
    assert second != first
    assert watch.never_below(1, 1, 0)
    switched = [(light, action) for light, action, _ in _actions(events)]
    assert switched.index((second, STATE_ON)) < switched.index((first, STATE_OFF))
    task.cancel()


async def test_filling_never_goes_above_the_maximum(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The plan may go above max_lights; filling stops at it."""
    entry = await _house(hass, freezer, limits=(4, 2, 0, 0))
    task = await _play(hass, entry, _plan())
    assert len(_on(hass)) == 2
    task.cancel()
    await _settle(hass)

    for light in SIM:
        hass.states.async_set(light, STATE_OFF)
    entry.runtime_data.settings.min_front_lights = 1
    plan = _plan(initial={INTERIOR: STATE_ON, "light.hall": STATE_ON, "light.extra": STATE_ON})
    task = await _play(hass, entry, plan)
    # Two simulation lights from the plan: the front stays short.
    assert _on(hass) == {INTERIOR, "light.hall"}
    task.cancel()


async def test_locked_unavailable_and_failed_lights_are_never_used(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """A light the plan uses soon is chosen first; if it does not obey, another."""
    _disobey(hass, {INTERIOR})
    entry = await _house(
        hass, freezer, limits=(1, 5, 0, 0), options={CONF_VERIFY_TIMEOUT: 5}
    )
    controller = entry.runtime_data.controller
    controller.lock(["light.hall"])
    hass.states.async_set("light.porch", STATE_UNAVAILABLE)
    # The plan switches the interior light on in ten minutes: it is chosen first.
    task = await _play(hass, entry, _plan([(600, INTERIOR, STATE_ON)]))
    for _ in range(3):
        await _later(hass, freezer, 6, step=6)
    await until(hass, lambda: _on(hass) == {"light.bedroom"})
    assert INTERIOR in controller.failed_tonight
    assert "light.hall" not in _on(hass)
    task.cancel()


@pytest.mark.parametrize("owner", [OWNER_SEQUENCE, OWNER_DETERRENCE])
async def test_route_and_deterrence_lights_count_while_on(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory, owner: str
) -> None:
    """A route or deterrence light covers the minimum; when it ends, it is checked."""
    entry = await _house(hass, freezer, limits=(1, 5, 0, 0))
    controller = entry.runtime_data.controller
    controller.lock([INTERIOR])
    await controller.async_switch(INTERIOR, True, owner)
    task = await _play(hass, entry, _plan())
    assert _on(hass) == {INTERIOR}
    # It ends: its light goes off and the lock is released.
    await controller.async_switch(INTERIOR, False)
    controller.unlock([INTERIOR])
    await _settle(hass)
    assert len(_on(hass)) == 1
    assert controller.owner_of(next(iter(_on(hass)))) == OWNER_SIMULATION
    task.cancel()


async def test_with_the_switch_off_nothing_changes(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """As in 0.11.1: the plan alone, even if the house goes dark."""
    entry = await _house(hass, freezer, limits=(2, 5, 1, 1))
    await hass.services.async_call(
        "switch", "turn_off", {"entity_id": "switch.luma_presence_keep_minimum"}, blocking=True
    )
    task = await _play(
        hass, entry, _plan([(60, "light.bedroom", STATE_OFF)], {"light.bedroom": STATE_ON})
    )
    await _later(hass, freezer, 90)
    assert _on(hass) == set()
    task.cancel()


async def test_turning_the_switch_off_tonight_hands_the_lights_back(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Fillers go off at once: the plan decides alone again."""
    entry = await _house(hass, freezer, limits=(2, 5, 1, 1))
    task = await _play(hass, entry, _plan())
    assert len(_on(hass)) == 2
    await hass.services.async_call(
        "switch", "turn_off", {"entity_id": "switch.luma_presence_keep_minimum"}, blocking=True
    )
    await _settle(hass)
    assert _on(hass) == set()
    # And on again: filled again.
    await hass.services.async_call(
        "switch", "turn_on", {"entity_id": "switch.luma_presence_keep_minimum"}, blocking=True
    )
    await _settle(hass)
    assert len(_on(hass)) == 2
    task.cancel()


async def test_changing_a_minimum_tonight_is_applied(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Settings are checked at once, without flicker."""
    entry = await _house(hass, freezer, limits=(1, 5, 0, 0))
    task = await _play(hass, entry, _plan())
    assert len(_on(hass)) == 1
    await hass.services.async_call(
        "number", "set_value",
        {"entity_id": "number.luma_presence_min_lights", "value": 3}, blocking=True,
    )
    await _settle(hass)
    assert len(_on(hass)) == 3
    task.cancel()


async def test_no_filling_in_the_morning_window(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The wake-up window plays the plan alone."""
    entry = await _house(
        hass, freezer, day=TODAY + timedelta(days=1), hour=6, limits=(2, 5, 1, 1)
    )
    task = await _play(hass, entry, _plan(night=TODAY))
    await _later(hass, freezer, 60)
    assert _on(hass) == set()
    task.cancel()


@pytest.mark.parametrize(
    ("behavior", "left_on"),
    [
        (STOP_KEEP_ON, True),
        (STOP_KEEP_IF_NIGHT, True),
        (STOP_OFF_NOW, False),
        (STOP_OFF_GRADUAL, False),
    ],
)
async def test_stopping_handles_the_fillers_like_any_simulation_light(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    behavior: str,
    left_on: bool,
) -> None:
    """The stop selector decides; no light is filled once it stops."""
    entry = await _house(hass, freezer, limits=(2, 5, 1, 1))
    runtime = entry.runtime_data
    task = await _play(hass, entry, _plan())
    filled = _on(hass)
    assert len(filled) == 2
    # As the engine does: cancel the night, then handle its lights.
    task.cancel()
    await runtime.engine._async_end_simulation(behavior)
    await _later(hass, freezer, 3 * 60, step=5)
    assert _on(hass) == (filled if left_on else set())
    assert not runtime.player.active
    if left_on:
        assert runtime.controller.owned(OWNER_SIMULATION) == []


async def test_a_restart_in_the_middle_of_the_night(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The fillers and the lights left on are still kept after a restart."""
    hass.states.async_set(LAMPS[0], STATE_ON)
    entry = await _house(hass, freezer, limits=(2, 5, 1, 1))
    task = await _play(hass, entry, _plan(initial={LAMPS[0]: STATE_OFF}))
    filled = _on(hass)
    assert len(filled) == 2 and _on(hass, LAMPS) == {LAMPS[0]}
    task.cancel()
    await _settle(hass)

    await _later(hass, freezer, 60)
    assert await hass.config_entries.async_reload(entry.entry_id)
    await _settle(hass)
    entry.runtime_data.settings.min_dwell = entry.runtime_data.settings.max_dwell = 5
    for light in (*filled, LAMPS[0]):
        assert hass.states.get(light).state == STATE_ON
    events = async_capture_events(hass, EVENT_ACTION)
    task = await _play(hass, entry, _plan(initial={LAMPS[0]: STATE_OFF}, before=3600))
    await _later(hass, freezer, 60)
    assert _on(hass) == filled
    assert _on(hass, LAMPS) == {LAMPS[0]}
    assert _actions(events) == []  # nothing switched: the same night goes on
    player = entry.runtime_data.player
    assert player.desired_state(LAMPS[0]) == STATE_ON
    task.cancel()


# ----------------------------------------------------------------------
# 2. Lights already on at the start
# ----------------------------------------------------------------------
async def test_the_real_evening(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """17:46 an automation lights two living room lamps; at 17:54 the window
    starts with a plan that wants them off; the owners come back at 18:57."""
    entry = await _house(hass, freezer, hour=17, minute=46, limits=(2, 5, 2, 1))
    for lamp in LAMPS:
        hass.states.async_set(lamp, STATE_ON, context=Context())
    await _move(hass, freezer, _local(TODAY, 17, 54) + timedelta(seconds=34))
    plan = _plan(
        [
            (40 * 60, "light.bedroom", STATE_ON),  # 18:34
            (63 * 60, "light.bedroom", STATE_OFF),  # 18:57
        ],
        {lamp: STATE_OFF for lamp in LAMPS},
        before=0,
    )
    task = await _play(hass, entry, plan)
    watch = Watch(hass)
    await _later(hass, freezer, 62 * 60, step=60)  # 18:56:34
    assert _on(hass, LAMPS) == set(LAMPS)
    assert len(_on(hass, FRONT)) == 2 and _on(hass, REAR) == set(REAR)
    assert watch.never_below(2, 2, 1)
    task.cancel()


async def test_more_lights_on_than_the_maximum(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The busiest rooms stay on; the rest go off one by one in 15 minutes."""
    lamps = [f"light.lamp_{index}" for index in range(1, 6)]
    for lamp in lamps:
        hass.states.async_set(lamp, STATE_ON)
    entry = await _house(hass, freezer, limits=(0, 3, 0, 0))
    player = entry.runtime_data.player
    busy = {"light.lamp_5": 0.9, "light.lamp_4": 0.6}
    player.occupancy = busy.get
    events = async_capture_events(hass, EVENT_ACTION)
    task = await _play(hass, entry, _plan(initial=dict.fromkeys(lamps, STATE_OFF)))
    assert _on(hass, lamps) == set(lamps)  # not all at once
    assert len(set(player._excess.values())) == 2  # each one at its own time
    await _later(hass, freezer, KEEP_STAGGER_S + 60, step=20)
    assert _on(hass, lamps) == {"light.lamp_5", "light.lamp_4", "light.lamp_1"}
    offs = [e.time_fired for e in events if e.data["action"] == STATE_OFF]
    assert len(offs) == 2
    task.cancel()


async def test_disarming_and_arming_again_two_minutes_later(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The lamps are kept again, never switched off in between."""
    for lamp in LAMPS:
        hass.states.async_set(lamp, STATE_ON)
    entry = await _house(hass, freezer, limits=(0, 5, 0, 0))
    runtime = entry.runtime_data
    plan = _plan(initial=dict.fromkeys(LAMPS, STATE_OFF))
    task = await _play(hass, entry, plan)
    assert _on(hass, LAMPS) == set(LAMPS)

    task.cancel()
    await runtime.engine._async_end_simulation(STOP_KEEP_IF_NIGHT)
    hass.states.async_set("alarm_control_panel.home_alarm", "disarmed")
    hass.states.async_set("person.alex", "home")
    await _later(hass, freezer, 2 * 60)
    hass.states.async_set("alarm_control_panel.home_alarm", "armed_away")
    hass.states.async_set("person.alex", "not_home")
    await _settle(hass)
    assert runtime.player.real_absence()
    task = await _play(hass, entry, _plan(initial=dict.fromkeys(LAMPS, STATE_OFF)))
    await _later(hass, freezer, 60)
    assert _on(hass, LAMPS) == set(LAMPS)
    task.cancel()


async def test_a_kept_light_switched_off_by_hand_is_not_ours_any_more(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Switched off by a person: it stays off; switched on again, it stays on."""
    for lamp in LAMPS:
        hass.states.async_set(lamp, STATE_ON)
    entry = await _house(hass, freezer, limits=(0, 5, 0, 0))
    runtime = entry.runtime_data
    plan = _plan(
        [(10 * 60, LAMPS[0], STATE_OFF)], initial=dict.fromkeys(LAMPS, STATE_OFF)
    )
    task = await _play(hass, entry, plan)
    hass.states.async_set(LAMPS[0], STATE_OFF, context=Context(user_id="someone"))
    await _settle(hass)
    assert runtime.controller.owner_of(LAMPS[0]) is None
    assert runtime.player.desired_state(LAMPS[0]) == STATE_OFF
    assert runtime.player.desired_state(LAMPS[1]) == STATE_ON
    await _later(hass, freezer, 60)
    assert _on(hass, LAMPS) == {LAMPS[1]}
    task.cancel()


async def test_lights_left_on_without_a_real_absence_are_untouched(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """With people at home nothing changes: not ours, not kept, not switched off."""
    for lamp in LAMPS:
        hass.states.async_set(lamp, STATE_ON)
    entry = await _house(hass, freezer, absent=False, limits=(0, 5, 0, 0))
    runtime = entry.runtime_data
    task = await _play(hass, entry, _plan(initial=dict.fromkeys(LAMPS, STATE_OFF)))
    await _later(hass, freezer, KEEP_STAGGER_S + 60, step=60)
    assert _on(hass, LAMPS) == set(LAMPS)
    assert all(runtime.controller.owner_of(lamp) is None for lamp in LAMPS)
    task.cancel()
