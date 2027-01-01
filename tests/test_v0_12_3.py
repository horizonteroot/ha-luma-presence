"""Tests for v0.12.3: no deprecated Home Assistant constants."""

from __future__ import annotations

import importlib
import logging

import pytest

from homeassistant.components.light import ColorMode
from homeassistant.core import HomeAssistant
from homeassistant.helpers import deprecation, entity_registry as er

from custom_components.luma_presence import scope


def test_scope_uses_no_deprecated_constant(caplog: pytest.LogCaptureFixture) -> None:
    """Importing the scope module logs no deprecation warning.

    Home Assistant 2027.1 deprecated the constants the light platform
    re-exported; using one logs a warning that names the integration. It
    warns once per caller, and the module was already imported when the
    tests were collected, so forget what was reported before reloading it.
    """
    getattr(deprecation, "_REPORTED_DEPRECATED_CONSTANTS", set()).clear()
    caplog.set_level(logging.WARNING)
    importlib.reload(scope)
    assert "deprecated constant" not in caplog.text


def test_color_modes_attribute_name() -> None:
    """The attribute the indicator LED filter reads keeps its name."""
    assert scope.ATTR_SUPPORTED_COLOR_MODES == "supported_color_modes"


@pytest.mark.parametrize(
    ("modes", "expected"),
    [
        ([ColorMode.ONOFF], False),
        ([ColorMode.BRIGHTNESS], False),
        ([ColorMode.COLOR_TEMP], True),
        ([ColorMode.HS, ColorMode.COLOR_TEMP], True),
        (None, False),
    ],
)
async def test_color_detection_from_state_and_registry(
    hass: HomeAssistant, modes: list[ColorMode] | None, expected: bool
) -> None:
    """A light counts as a color light from its state or from the registry."""
    registry = er.async_get(hass)
    capabilities = {"supported_color_modes": modes} if modes else None

    # Only the entity registry knows the light: it has no state yet.
    stored = registry.async_get_or_create(
        "light", "test", "stored", capabilities=capabilities
    )
    assert scope._has_color(hass, stored) is expected

    # Only the state knows the color modes.
    live = registry.async_get_or_create("light", "test", "live")
    attributes = {"supported_color_modes": modes} if modes else {}
    hass.states.async_set(live.entity_id, "off", attributes)
    assert scope._has_color(hass, live) is expected
