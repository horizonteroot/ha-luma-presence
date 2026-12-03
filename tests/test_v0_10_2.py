"""Tests for v0.10.2: Dream preview transparency."""

from __future__ import annotations

from datetime import timedelta

from freezegun.api import FrozenDateTimeFactory
import pytest

from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import HomeAssistant

from custom_components.luma_presence import plan as plan_module
from custom_components.luma_presence.plan import NightPlan, Timeline, Transition

from .conftest import until
from .test_v0_6_0 import TODAY, _dream_days, _move, _setup

HOUR = 3600
START = 8 * HOUR  # 20:00 on the night clock
END = 12 * HOUR  # 00:00


def _plan(initial: dict[str, str], transitions: list[Transition]) -> NightPlan:
    return NightPlan(
        night=TODAY,
        window=(START, END),
        timeline=Timeline(
            initial, sorted(transitions, key=lambda t: (t.seconds, t.target))
        ),
        source="dream",
        seed=1,
    )


def test_compact_includes_the_window_edges() -> None:
    """Lights on at the start get a synthetic on, lights on at the end a synthetic off."""
    plan = _plan(
        {"light.a": STATE_OFF, "light.b": STATE_OFF, "light.c": STATE_OFF},
        [
            Transition(START - 120, "light.a", STATE_ON),  # before the start (jitter)
            Transition(START, "light.c", STATE_ON),  # exactly at the start
            Transition(9 * HOUR, "light.b", STATE_ON),
            Transition(10 * HOUR, "light.a", STATE_OFF),
            Transition(11 * HOUR, "light.c", STATE_OFF),
            Transition(END + 60, "light.b", STATE_OFF),  # after the end
        ],
    )
    assert plan.compact() == [
        ["20:00", "light.a", STATE_ON],
        ["20:00", "light.c", STATE_ON],
        ["21:00", "light.b", STATE_ON],
        ["22:00", "light.a", STATE_OFF],
        ["23:00", "light.c", STATE_OFF],
        ["00:00", "light.b", STATE_OFF],
    ]
    # The count and the summary are unchanged.
    assert len(plan.in_window()) == 3
    assert plan.summary() == (
        "light.a 20:00–22:00 · light.c 20:00–23:00 · light.b 21:00–00:00"
    )


def test_compact_without_edges_is_unchanged() -> None:
    """A night that starts and ends dark has only its own transitions."""
    plan = _plan(
        {"light.a": STATE_OFF},
        [
            Transition(9 * HOUR, "light.a", STATE_ON),
            Transition(10 * HOUR, "light.a", STATE_OFF),
        ],
    )
    assert plan.compact() == [
        ["21:00", "light.a", STATE_ON],
        ["22:00", "light.a", STATE_OFF],
    ]


def test_truncation_keeps_the_edges(monkeypatch: pytest.MonkeyPatch) -> None:
    """The cap cuts the middle of the timeline, never its edges."""
    monkeypatch.setattr(plan_module, "PLAN_SENSOR_MAX_ITEMS", 5)
    toggles = [
        Transition(
            START + (i + 1) * 600, "light.m", STATE_ON if i % 2 == 0 else STATE_OFF
        )
        for i in range(10)
    ]
    plan = _plan({"light.a": STATE_ON, "light.m": STATE_OFF}, toggles)
    assert plan.compact() == [
        ["20:00", "light.a", STATE_ON],
        ["20:10", "light.m", STATE_ON],
        ["20:20", "light.m", STATE_OFF],
        ["20:30", "light.m", STATE_ON],
        ["00:00", "light.a", STATE_OFF],
    ]


async def test_preview_shows_its_score(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """The preview's score reaches the plan sensor and the Realism preview attribute."""
    entry = await _setup(hass, freezer, _dream_days(), master=False)
    runtime = entry.runtime_data
    before = hass.states.get("sensor.luma_presence_realism")
    assert before.attributes["preview"] is None

    await hass.services.async_call(
        "button",
        "press",
        {"entity_id": "button.luma_presence_dream_night"},
        blocking=True,
    )
    await hass.async_block_till_done()
    preview = runtime.player.preview
    assert preview is not None and preview.score is not None

    tonight = hass.states.get("sensor.luma_presence_tonight_plan")
    assert tonight.attributes["preview"] is True
    assert tonight.attributes["score"] == round(preview.score, 1)
    assert tonight.attributes["reason"] == preview.reason
    assert tonight.attributes["min_score"] == runtime.settings.dream_min_score
    assert len(tonight.attributes["window"]) == 2
    assert int(tonight.state) == len(preview.in_window())

    realism = hass.states.get("sensor.luma_presence_realism")
    assert realism.state == before.state  # still tonight's real plan only
    assert (
        realism.attributes["preview"]["score"] == runtime.dream.preview_status["score"]
    )
    assert realism.attributes["preview"]["candidates"] == 20
    assert runtime.dream.status == {}


async def test_real_plan_clears_the_preview(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """When tonight's plan replaces the preview, Realism drops the preview attribute."""
    entry = await _setup(hass, freezer, _dream_days())
    runtime = entry.runtime_data
    await hass.services.async_call(
        "button",
        "press",
        {"entity_id": "button.luma_presence_dream_night"},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert (
        hass.states.get("sensor.luma_presence_realism").attributes["preview"]
        is not None
    )

    await _move(hass, freezer, runtime.engine.next_event + timedelta(seconds=1))
    await until(hass, lambda: runtime.player.plan is not None)
    await hass.async_block_till_done()
    assert runtime.player.preview is None
    realism = hass.states.get("sensor.luma_presence_realism")
    assert realism.attributes["preview"] is None
    assert float(realism.state) == runtime.player.plan.score
    tonight = hass.states.get("sensor.luma_presence_tonight_plan")
    assert tonight.attributes["preview"] is False
    assert tonight.attributes["score"] == round(runtime.player.plan.score, 1)
