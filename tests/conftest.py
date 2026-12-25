"""Fixtures for LumaPresence tests."""

from __future__ import annotations

import asyncio
from collections.abc import Callable
import time

import pytest

from homeassistant.const import STATE_OFF
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.setup import async_setup_component

LIGHTS = ["light.salon", "light.hall", "switch.oficina", "light.bedroom"]
FRONT = ["light.bedroom"]


async def until(
    hass: HomeAssistant, predicate: Callable[[], bool], timeout: float = 5.0
) -> None:
    """Wait (up to about `timeout` seconds of wall time) until `predicate` holds.

    Plans are generated in the executor, so counting event-loop turns is not
    enough on slow machines: let Home Assistant settle and give the executor
    real time in between. Pauses are counted rather than timed, because the
    test may freeze every clock.
    """
    for _ in range(int(timeout / 0.01)):
        if predicate():
            return
        await hass.async_block_till_done()
        if predicate():
            return
        # A real 10 ms pause: the event loop clock may be frozen by the test.
        await hass.async_add_executor_job(time.sleep, 0.01)
    assert predicate()


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Enable custom integrations in all tests."""
    return


# Event loop turns between the end of the service call and the new state.
LIGHT_DELAYS = [0, 3, 30]


@pytest.fixture
def light_delay() -> int:
    """How late the fake lights report their state; 0: inside the service call.

    Real devices report it after the call returns, even a blocking one.
    Parametrize a test with `light_delay` to run it with late lights.
    """
    return 0


@pytest.fixture
async def fake_lights(hass: HomeAssistant, light_delay: int) -> list[str]:
    """Create lights whose turn_on/turn_off services keep the caller context."""
    await hass.config.async_set_time_zone("Europe/Madrid")
    hass.config.latitude = 40.4
    hass.config.longitude = -3.7
    assert await async_setup_component(hass, "homeassistant", {})

    for entity_id in LIGHTS:
        hass.states.async_set(entity_id, STATE_OFF)

    async def _report(entity_id: str, state: str, call: ServiceCall) -> None:
        for _ in range(light_delay):
            await asyncio.sleep(0)
        hass.states.async_set(entity_id, state, context=call.context)

    def _make(state: str):
        async def _handler(call: ServiceCall) -> None:
            ids = call.data["entity_id"]
            for entity_id in [ids] if isinstance(ids, str) else ids:
                if light_delay:
                    hass.async_create_task(_report(entity_id, state, call))
                else:
                    await _report(entity_id, state, call)

        return _handler

    for domain in ("light", "switch"):
        hass.services.async_register(domain, "turn_on", _make("on"))
        hass.services.async_register(domain, "turn_off", _make("off"))
    return LIGHTS
