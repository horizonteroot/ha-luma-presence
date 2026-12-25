"""Tests for v0.12.0: visits shifted as a block, and the Replay source sensor."""

from __future__ import annotations

from datetime import date, timedelta
from itertools import pairwise

from freezegun.api import FrozenDateTimeFactory

from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import HomeAssistant

from custom_components.luma_presence.const import (
    DREAM_NOT_ENOUGH_NIGHTS,
    REPLAY_MERGE_GAP_S,
    REPLAY_MIN_VISIT_S,
    REPLAY_SAME_WEEKDAY,
)
from custom_components.luma_presence.plan import (
    DAY_S,
    NightPlan,
    Transition,
    apply_jitter,
)

from .conftest import until
from .test_v0_6_0 import TODAY, _learned, _move, _setup as _setup_dream

LIGHT = "light.kitchen"


def clock(hour: int, minute: int = 0, second: int = 0) -> float:
    """Night clock (seconds since 12:00) of an evening time."""
    return (hour - 12) * 3600 + minute * 60 + second


def _visits(*spans: tuple[float, float], light: str = LIGHT) -> list[Transition]:
    """On and off transitions of the visits [start, end) of one light."""
    return [
        Transition(seconds, light, state)
        for start, end in spans
        for seconds, state in ((start, STATE_ON), (end, STATE_OFF))
    ]


def _spans(transitions: list[Transition], light: str = LIGHT) -> list[tuple[float, float]]:
    """Visits of a light: it must alternate on and off, starting with on."""
    own = [t for t in transitions if t.target == light]
    assert [t.state for t in own] == [STATE_ON, STATE_OFF] * (len(own) // 2)
    times = [t.seconds for t in own]
    return list(zip(times[::2], times[1::2], strict=True))


def _assert_realistic(spans: list[tuple[float, float]]) -> None:
    """No visit under 2 minutes, no pause under 3 minutes."""
    assert all(end - start >= REPLAY_MIN_VISIT_S for start, end in spans)
    assert all(
        later[0] - earlier[1] >= REPLAY_MERGE_GAP_S
        for earlier, later in pairwise(spans)
    )


# ----------------------------------------------------------------------
# 3. One-minute flicker
# ----------------------------------------------------------------------
def test_a_visit_moves_as_a_block() -> None:
    """A five-minute visit still lasts about five minutes, wherever it lands."""
    raw = {LIGHT: _visits((clock(21), clock(21, 5)))}
    durations = set()
    for seed in range(50):
        ((start, end),) = _spans(apply_jitter(raw, seed, 10))
        assert abs(start - clock(21)) <= 600
        assert 270 <= end - start <= 330
        durations.add(round(end - start))
    assert len(durations) > 1  # the length varies a little


def test_a_burst_of_short_visits_does_not_flicker() -> None:
    """The real evening: a kitchen visited six times for 20 to 60 seconds."""
    raw = {
        LIGHT: _visits(
            (clock(18, 18), clock(18, 18, 41)),
            (clock(18, 19, 41), clock(18, 20, 52)),
            (clock(18, 21, 52), clock(18, 22, 52)),
            (clock(18, 23, 52), clock(18, 24, 12)),
            (clock(18, 40), clock(18, 40, 30)),
            (clock(19, 30), clock(19, 30, 45)),
        )
    }
    for seed in range(50):
        for jitter in (0, 3, 10):
            spans = _spans(apply_jitter(raw, seed, jitter))
            _assert_realistic(spans)
            assert 1 <= len(spans) <= 3

    # Without jitter nothing moves: the burst is one visit, the others grow.
    assert _spans(apply_jitter(raw, 1, 0)) == [
        (clock(18, 18), clock(18, 24, 12)),
        (clock(18, 40), clock(18, 42)),
        (clock(19, 30), clock(19, 32)),
    ]


def test_visits_overlapping_after_the_shift_are_joined() -> None:
    """Two visits ten minutes apart never cross: they stay apart or become one."""
    raw = {LIGHT: _visits((clock(21), clock(21, 20)), (clock(21, 30), clock(21, 50)))}
    counts = set()
    for seed in range(200):
        spans = _spans(apply_jitter(raw, seed, 30))
        _assert_realistic(spans)
        counts.add(len(spans))
    assert counts == {1, 2}


def test_a_light_already_on_at_the_start() -> None:
    """A night that starts with the light on: its first change is a switch-off."""
    raw = {
        LIGHT: [
            Transition(clock(20), LIGHT, STATE_OFF),
            *_visits((clock(20, 1), clock(20, 30))),
            Transition(clock(23), LIGHT, STATE_ON),  # still on at the end
        ]
    }
    # The one-minute pause is closed: the light stays on until 20:30.
    assert [(t.seconds, t.state) for t in apply_jitter(raw, 1, 0)] == [
        (clock(20, 30), STATE_OFF),
        (clock(23), STATE_ON),
    ]
    for seed in range(50):
        own = apply_jitter(raw, seed, 10)
        # Still off first and on last, with the visit kept or absorbed.
        assert [t.state for t in own] == [STATE_OFF, STATE_ON] * (len(own) // 2)
        assert len(own) in (2, 4)
        assert all(
            later.seconds - earlier.seconds >= REPLAY_MIN_VISIT_S
            for earlier, later in pairwise(own)
        )


def test_the_same_seed_gives_the_same_night() -> None:
    """Reproducible by seed, in time order, inside the night."""
    raw = {
        LIGHT: _visits((60, 400), (clock(21), clock(21, 5)), (DAY_S - 300, DAY_S - 30)),
        "light.hall": _visits((clock(21, 1), clock(21, 3)), light="light.hall"),
    }
    first = apply_jitter(raw, 42, 10)
    assert first == apply_jitter(raw, 42, 10)
    assert first != apply_jitter(raw, 7, 10)
    for seed in range(100):
        transitions = apply_jitter(raw, seed, 30)
        times = [t.seconds for t in transitions]
        assert times == sorted(times)
        assert all(0 <= seconds <= DAY_S - 1 for seconds in times)
        for light in raw:
            _spans(transitions, light)  # each light still alternates


def test_a_plan_saved_by_0_11_1_still_loads() -> None:
    """The stored format is unchanged: minute-apart transitions included."""
    stored = {
        "night": "2026-12-22",
        "window": [21274.0, 57780.0],
        "initial": {LIGHT: STATE_OFF},
        "transitions": [
            {"seconds": 22721.0, "target": LIGHT, "state": STATE_ON, "original": None, "room": "kitchen"},
            {"seconds": 22781.0, "target": LIGHT, "state": STATE_OFF, "original": None, "room": "kitchen"},
        ],
        "source": "dream",
        "seed": 1234,
        "score": 71.5,
        "scenario": None,
        "explanation": None,
        "reason": "best_candidate",
        "names": {"kitchen": "Kitchen"},
        "covers": [],
    }
    plan = NightPlan.from_dict(stored)
    assert plan.night == date(2026, 12, 22)
    assert [(t.seconds, t.state) for t in plan.transitions] == [
        (22721.0, STATE_ON),
        (22781.0, STATE_OFF),
    ]
    assert plan.as_dict() == stored


# ----------------------------------------------------------------------
# 4. Replay source while Dream falls back to Replay
# ----------------------------------------------------------------------
async def test_replay_source_is_shown_when_dream_falls_back_to_replay(
    hass: HomeAssistant, fake_lights, freezer: FrozenDateTimeFactory
) -> None:
    """Too few nights for Dream: the sensor says which night Replay repeats."""
    entry = await _setup_dream(hass, freezer, _learned())
    runtime = entry.runtime_data
    # Before the window nothing plays: unknown, as in Dream mode until now.
    assert hass.states.get("sensor.luma_presence_replay_source").state == "unknown"

    await _move(hass, freezer, runtime.engine.next_event + timedelta(seconds=1))
    await until(hass, lambda: runtime.player.plan is not None)
    assert runtime.player.plan.source == "replay"
    realism = hass.states.get("sensor.luma_presence_realism")
    assert realism.attributes["reason"] == DREAM_NOT_ENOUGH_NIGHTS
    await until(
        hass,
        lambda: hass.states.get("sensor.luma_presence_replay_source").state != "unknown",
    )
    sensor = hass.states.get("sensor.luma_presence_replay_source")
    assert sensor.state == (TODAY - timedelta(days=7)).isoformat()
    assert sensor.attributes["reason"] == REPLAY_SAME_WEEKDAY
    assert sensor.attributes["events"] > 0
