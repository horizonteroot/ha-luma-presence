"""Tests for v0.12.1: lights that report their state after the service returns."""

from __future__ import annotations

from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNAVAILABLE
from homeassistant.core import Context, Event, HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_state_change_event

from custom_components.luma_presence.const import (
    CONF_FRONT_LIGHTS,
    CONF_LIGHTS,
    CONF_REAR_LIGHTS,
    CONF_VERIFY_TIMEOUT,
    OWNER_SEQUENCE,
    OWNER_SIMULATION,
    STOP_OFF_NOW,
)

from .conftest import LIGHT_DELAYS
from .test_v0_12_0 import _house, _later, _on, _plan, _play, _settle

FRONT = ["light.front_1", "light.front_2", "light.front_3"]
REAR = ["light.rear_1", "light.rear_2"]
INTERIOR = ["light.inside_1", "light.inside_2"]
SEVEN = [*FRONT, *REAR, *INTERIOR]
SEVEN_OPTIONS = {CONF_LIGHTS: SEVEN, CONF_FRONT_LIGHTS: FRONT, CONF_REAR_LIGHTS: REAR}
BEDROOM, PORCH = "light.bedroom", "light.porch"  # the front lights of _house

late = pytest.mark.parametrize("light_delay", LIGHT_DELAYS)


async def _seven(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, limits: tuple[int, int, int, int]
) -> MockConfigEntry:
    for light in SEVEN:
        hass.states.async_set(light, STATE_OFF)
    return await _house(hass, freezer, limits=limits, options=SEVEN_OPTIONS)


def _silent(hass: HomeAssistant, broken: set[str]) -> list[str]:
    """light.turn_on never reaches the `broken` lights; returns the calls to them."""
    calls: list[str] = []

    async def _turn_on(call: ServiceCall) -> None:
        ids = call.data["entity_id"]
        for entity_id in [ids] if isinstance(ids, str) else ids:
            if entity_id in broken:
                calls.append(entity_id)
            else:
                hass.states.async_set(entity_id, STATE_ON, context=call.context)

    hass.services.async_register("light", "turn_on", _turn_on)
    return calls


# ----------------------------------------------------------------------
# Minimums and maximum
# ----------------------------------------------------------------------
@late
async def test_late_lights_are_not_filled_twice(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Three lights for an empty plan, whenever they report; none left behind."""
    entry = await _seven(hass, freezer, (2, 5, 2, 1))
    player = entry.runtime_data.player
    counts: list[int] = []

    @callback
    def _count(_event: Event) -> None:
        counts.append(len(_on(hass, SEVEN)))

    async_track_state_change_event(hass, SEVEN, _count)
    task = await _play(hass, entry, _plan())
    assert len(_on(hass, SEVEN)) == 3
    assert len(_on(hass, FRONT)) == 2 and len(_on(hass, REAR)) == 1

    changes = len(counts)
    for _ in range(40 * 6):  # 40 minutes with relief
        await _later(hass, freezer, 10, step=10)
        on = _on(hass, SEVEN)
        assert on == {*player._fill, *player._retiring}
        assert len(_on(hass, FRONT)) >= 2 and len(_on(hass, REAR)) >= 1
    assert max(counts) <= 5
    assert len(counts) > changes  # there was some relief
    task.cancel()


@late
async def test_late_lights_of_the_plan_count_from_the_start(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The lights just switched on by the reconciliation cover the minimums."""
    entry = await _seven(hass, freezer, (3, 3, 2, 1))
    lights = [*FRONT[:2], REAR[0]]
    task = await _play(hass, entry, _plan(initial=dict.fromkeys(lights, STATE_ON)))
    assert _on(hass, SEVEN) == set(lights)
    assert not entry.runtime_data.player._fill
    task.cancel()


# ----------------------------------------------------------------------
# Lights that do not obey
# ----------------------------------------------------------------------
@pytest.mark.parametrize(("verify", "tries"), [(5, 2), (0, 1)])
async def test_a_light_that_does_not_obey_is_replaced(
    hass: HomeAssistant,
    fake_lights,
    freezer: FrozenDateTimeFactory,
    verify: int,
    tries: int,
) -> None:
    """It is not taken as on for ever, and it is not tried again and again."""
    calls = _silent(hass, {BEDROOM})
    entry = await _house(
        hass, freezer, limits=(0, 5, 1, 0), options={CONF_VERIFY_TIMEOUT: verify}
    )
    player = entry.runtime_data.player
    # The plan uses the bedroom soon, so it is chosen first.
    task = await _play(hass, entry, _plan([(1500, BEDROOM, STATE_ON)]))
    assert calls == [BEDROOM] and _on(hass) == set()
    await _later(hass, freezer, 24, step=6)
    assert _on(hass) == {PORCH}
    assert set(player._fill) == {PORCH}

    # Nothing else can cover the front: still no loop of orders.
    hass.states.async_set(PORCH, STATE_UNAVAILABLE)
    await _later(hass, freezer, 5 * 60, step=10)
    assert _on(hass) == set()
    assert len(calls) == tries
    # Its order expired: it counts as off.
    assert entry.runtime_data.controller.effective_state(BEDROOM) == STATE_OFF
    task.cancel()


async def test_a_replacement_that_does_not_obey_leaves_no_gap(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The relieved light waits for its replacement to be really on."""
    calls = _silent(hass, {PORCH})
    entry = await _house(
        hass, freezer, limits=(0, 5, 1, 0), options={CONF_VERIFY_TIMEOUT: 5}
    )
    hass.states.async_set(PORCH, STATE_UNAVAILABLE)
    task = await _play(hass, entry, _plan())
    assert _on(hass) == {BEDROOM}
    hass.states.async_set(PORCH, STATE_OFF)
    for _ in range(8 * 30):
        await _later(hass, freezer, 2, step=2)
        assert BEDROOM in _on(hass)
    assert calls
    assert set(entry.runtime_data.player._fill) == {BEDROOM}
    task.cancel()


async def test_a_failed_filler_is_not_replaced_as_a_plan_light(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Its service fails: only the minimum check picks another light."""

    async def _turn_on(call: ServiceCall) -> None:
        if BEDROOM in call.data["entity_id"]:
            raise HomeAssistantError("cloud down")
        for entity_id in call.data["entity_id"]:
            hass.states.async_set(entity_id, STATE_ON, context=call.context)

    hass.services.async_register("light", "turn_on", _turn_on)
    entry = await _house(hass, freezer, limits=(0, 5, 1, 0))
    player = entry.runtime_data.player
    player.alternatives = lambda _light: ["light.salon"]
    task = await _play(hass, entry, _plan([(1500, BEDROOM, STATE_ON)]))
    assert _on(hass) == {PORCH} == set(player._fill)
    task.cancel()


# ----------------------------------------------------------------------
# Someone else while an order is pending
# ----------------------------------------------------------------------
async def test_a_person_wins_over_a_pending_order(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """A change by a person ends the expected state, and nothing is retried."""
    calls = _silent(hass, {BEDROOM})
    entry = await _house(hass, freezer, options={CONF_VERIFY_TIMEOUT: 5})
    controller = entry.runtime_data.controller
    await controller.async_switch(BEDROOM, True)
    assert controller.effective_state(BEDROOM) == STATE_ON
    assert controller.owner_of(BEDROOM) == OWNER_SIMULATION

    person = Context(user_id="someone")
    hass.states.async_set(BEDROOM, STATE_OFF, {"touched": True}, context=person)
    await _settle(hass)
    assert controller.effective_state(BEDROOM) == STATE_OFF
    assert controller.owner_of(BEDROOM) is None
    await _later(hass, freezer, 30, step=6)
    assert calls == [BEDROOM]  # no retry against the person
    assert not controller.failure_counts


@late
async def test_a_person_switches_a_late_filler_off(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Off by hand before the light has reported on: another one covers it."""
    entry = await _house(hass, freezer, limits=(0, 5, 1, 0))
    runtime = entry.runtime_data
    pressed = False

    async def _press() -> None:
        await hass.services.async_call(
            "light", "turn_off", {"entity_id": BEDROOM}, context=Context(user_id="someone")
        )

    @callback
    def _ordered(event: Event) -> None:
        nonlocal pressed
        if event.data.get("entity_id") == BEDROOM and not pressed:
            pressed = True
            hass.async_create_task(_press())

    hass.bus.async_listen("luma_presence_action", _ordered)
    task = await _play(hass, entry, _plan([(1500, BEDROOM, STATE_ON)]))
    await _later(hass, freezer, 60)
    assert pressed
    assert len(_on(hass)) == 1
    assert _on(hass) == set(runtime.player._fill)
    task.cancel()


async def test_an_unavailable_light_never_counts_as_on(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Not even with an order pending; back on, it is still a filler."""
    _silent(hass, {BEDROOM})
    entry = await _house(hass, freezer, limits=(0, 5, 1, 0))
    controller, player = entry.runtime_data.controller, entry.runtime_data.player
    task = await _play(hass, entry, _plan([(1500, BEDROOM, STATE_ON)]))
    assert controller.effective_state(BEDROOM) == STATE_ON
    hass.states.async_set(BEDROOM, STATE_UNAVAILABLE)
    await _settle(hass)
    assert controller.effective_state(BEDROOM) == STATE_UNAVAILABLE
    assert _on(hass) == {PORCH}
    # It had received the order after all.
    hass.states.async_set(BEDROOM, STATE_ON)
    await _settle(hass)
    assert set(player._fill) == {BEDROOM, PORCH}
    await _later(hass, freezer, 7 * 60, step=5)
    assert len(_on(hass)) == 1
    task.cancel()


async def test_a_very_late_report_without_our_context_is_still_ours(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Home Assistant forgets the context of a call after five seconds."""
    _silent(hass, {BEDROOM})
    entry = await _house(hass, freezer)
    controller = entry.runtime_data.controller
    await controller.async_switch(BEDROOM, True)
    await _later(hass, freezer, 7, step=7)
    hass.states.async_set(BEDROOM, STATE_ON, context=Context())
    assert controller.owner_of(BEDROOM) == OWNER_SIMULATION
    # The next change without our context is someone else's.
    hass.states.async_set(BEDROOM, STATE_OFF, context=Context())
    assert controller.owner_of(BEDROOM) is None


# ----------------------------------------------------------------------
# The same race elsewhere
# ----------------------------------------------------------------------
@late
@pytest.mark.parametrize("keep", [True, False])
async def test_a_plan_light_goes_back_on_after_a_route(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory, keep: bool
) -> None:
    """A route switches its light off and releases it before it reports off."""
    entry = await _house(hass, freezer)
    entry.runtime_data.settings.keep_minimum = keep
    controller = entry.runtime_data.controller
    controller.lock([BEDROOM])
    await controller.async_switch(BEDROOM, True, OWNER_SEQUENCE)
    task = await _play(hass, entry, _plan(initial={BEDROOM: STATE_ON}))
    await controller.async_switch(BEDROOM, False)
    controller.unlock([BEDROOM])
    await _settle(hass)
    assert _on(hass) == {BEDROOM}
    task.cancel()


@late
async def test_stopping_right_after_an_order_switches_the_light_off(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The light has not reported on yet, but it is one of ours."""
    entry = await _house(hass, freezer)
    runtime = entry.runtime_data
    await runtime.controller.async_switch(BEDROOM, True)
    await runtime.engine._async_end_simulation(STOP_OFF_NOW)
    await _settle(hass)
    assert _on(hass) == set()


@late
async def test_the_sun_loop_respects_the_maximum_with_late_lights(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """One light per step, at least 30 seconds apart: no race there."""
    entry = await _seven(hass, freezer, (2, 3, 2, 1))
    for _ in range(40):
        await entry.runtime_data.engine._async_step()
        await _later(hass, freezer, 30)
        assert len(_on(hass, SEVEN)) <= 3
    assert len(_on(hass, FRONT)) >= 2
