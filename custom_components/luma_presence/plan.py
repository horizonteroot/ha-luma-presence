"""Night plans and the player that executes them.

A ``NightPlan`` is the single representation of what happens tonight:
initial states and timed transitions per target, wherever they come from
(Replay of a learned night, a Dream night, later covers or media). The
``PlanPlayer`` executes any plan through the shared ``LightController``.

Times use the *night clock*: seconds since 12:00 on the day the night
starts, so clock times are kept across DST changes.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable, Container, Mapping
from dataclasses import asdict, dataclass, field, replace
from datetime import date, datetime, time, timedelta
import logging
import random
from typing import TYPE_CHECKING, Any

from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    callback,
)
from homeassistant.helpers.event import (
    async_track_point_in_utc_time,
    async_track_state_change_event,
)
from homeassistant.util import dt as dt_util

from .const import (
    ACTION_REASON_MINIMUM,
    DOMAIN,
    KEEP_STAGGER_S,
    MINIMUM_PLANNED_MARGIN_S,
    MINIMUM_RELIEF_OVERLAP_S,
    OWNER_SIMULATION,
    REASON_ALARM,
    REASON_ALARM_VACATION,
    REASON_AWAY,
    REPLAY_DURATION_JITTER,
    REPLAY_MERGE_GAP_S,
    REPLAY_MIN_VISIT_S,
)
from .light_control import LightController

if TYPE_CHECKING:
    from .learning import LearningGate
    from .models import LumaSettings

_LOGGER = logging.getLogger(__name__)

NIGHT_START = time(12, 0)
NOON_S = 12 * 3600
DAY_S = 24 * 3600
PLAN_SENSOR_MAX_ITEMS = 200

# Learning gate reasons that mean the house is really empty.
REAL_ABSENCE_REASONS = frozenset({REASON_ALARM, REASON_ALARM_VACATION, REASON_AWAY})


# ----------------------------------------------------------------------
# Night clock
# ----------------------------------------------------------------------
def night_of(local: datetime) -> date:
    """Return the date on which the night containing a local time starts."""
    day = local.date()
    return day if local.time() >= NIGHT_START else day - timedelta(days=1)


def to_night_seconds(local: datetime, night: date) -> float:
    """Night clock of a local time (wall clock, so DST keeps clock times)."""
    return (
        local.replace(tzinfo=None) - datetime.combine(night, NIGHT_START)
    ).total_seconds()


def from_night_seconds(night: date, seconds: float) -> datetime:
    """UTC time of a night clock value on a given night."""
    naive = datetime.combine(night, NIGHT_START) + timedelta(seconds=seconds)
    return dt_util.as_utc(naive.replace(tzinfo=dt_util.get_default_time_zone()))


WEEKDAY = "weekday"
WEEKEND = "weekend"
DAY_TYPES = (WEEKDAY, WEEKEND)


def day_type(
    night: date,
    holidays: Container[date] | None = None,
    workdays: Mapping[date, bool] | None = None,
) -> str:
    """Day type of a night, shared by Replay, Dream and the wake-up window.

    The night starting on day D is a weekend night when D+1 is not a
    workday: per the Workday integration (`workdays`) when it knows D+1,
    otherwise when D+1 is Saturday, Sunday or a holiday. Without holidays:
    weekday nights start Sunday to Thursday, weekend nights Friday and
    Saturday.
    """
    return WEEKDAY if is_workday(night + timedelta(days=1), holidays, workdays) else WEEKEND


def is_workday(
    day: date,
    holidays: Container[date] | None = None,
    workdays: Mapping[date, bool] | None = None,
) -> bool:
    """A workday is neither Saturday, Sunday nor a holiday, unless Workday says otherwise.

    The type of the morning of day D uses this rule, like the night type.
    """
    if workdays is not None and day in workdays:
        return workdays[day]
    return day.weekday() < 5 and not (holidays is not None and day in holidays)


def clock_text(seconds: float) -> str:
    """Local clock time "HH:MM" of a night clock value."""
    minutes = int((NOON_S + seconds) // 60) % (24 * 60)
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


# ----------------------------------------------------------------------
# Timeline
# ----------------------------------------------------------------------
@dataclass(frozen=True)
class Transition:
    """A target changes state at a night clock time.

    `original` is the light the change comes from (Replay) and `room` the
    room it stands for (Dream), when they are known.
    """

    seconds: float
    target: str
    state: str
    original: str | None = None
    room: str | None = None


@dataclass
class Timeline:
    """Initial states at 12:00 and the transitions of the night."""

    initial: dict[str, str]
    transitions: list[Transition]

    @property
    def lights(self) -> list[str]:
        """All targets of the night."""
        return sorted(set(self.initial) | {t.target for t in self.transitions})

    def state_at(self, seconds: float) -> dict[str, str]:
        """Desired state of each target at a night clock time."""
        states = dict(self.initial)
        for transition in self.transitions:
            if transition.seconds > seconds:
                break
            states[transition.target] = transition.state
        return states


def _join_visits(visits: list[list[Any]]) -> list[list[Any]]:
    """Visits in time order, joining those that overlap or are close.

    Each visit is [switch-on, switch-off, start, end]; a half visit (no
    start: on at 12:00; no end: still on after the night) is first or last.
    """
    ordered = sorted(
        visits,
        key=lambda v: (
            v[2] if v[2] is not None else -1.0,
            v[3] if v[3] is not None else DAY_S,
        ),
    )
    joined: list[list[Any]] = []
    for visit in ordered:
        previous = joined[-1] if joined else None
        if previous is not None and (
            previous[3] is None
            or visit[2] is None
            or visit[2] - previous[3] < REPLAY_MERGE_GAP_S
        ):
            if previous[3] is not None and (visit[3] is None or visit[3] > previous[3]):
                previous[1], previous[3] = visit[1], visit[3]
            continue
        joined.append(list(visit))
    return joined


def apply_jitter(
    raw: dict[str, list[Transition]], seed: int, jitter_minutes: float
) -> list[Transition]:
    """Shift each visit of a light randomly, as a block.

    A visit is a switch-on and its switch-off: both move together by up to
    `jitter_minutes` and the length varies a little, so a five-minute visit
    still lasts about five minutes. Then, whatever the jitter, no visit lasts
    less than two minutes, and two visits of the same light that overlap or
    are less than three minutes apart become one. A night that starts with
    the light on, or ends with it on, has a half visit: it moves the same way.
    The result is the same for the same seed.
    """
    rng = random.Random(seed)
    spread = max(jitter_minutes, 0) * 60
    last = DAY_S - 1.0
    transitions: list[Transition] = []
    for target in sorted(raw):
        # [switch-on, switch-off, start, end]; None: before or after the night.
        visits: list[list[Any]] = []
        for transition in raw[target]:
            if transition.state == STATE_ON:
                visits.append([transition, None, transition.seconds, None])
            elif visits and visits[-1][1] is None and visits[-1][0] is not None:
                visits[-1][1] = transition
                visits[-1][3] = transition.seconds
            else:
                visits.append([None, transition, None, transition.seconds])
        # A burst of short visits on the source night is one visit.
        visits = _join_visits(visits)

        for visit in visits:
            shift = rng.uniform(-spread, spread) if spread else 0.0
            stretch = (
                rng.uniform(1 - REPLAY_DURATION_JITTER, 1 + REPLAY_DURATION_JITTER)
                if spread
                else 1.0
            )
            start, end = visit[2], visit[3]
            if start is not None and end is not None:
                # Never stretched by more than the jitter itself.
                length = end - start
                length += min(max(length * (stretch - 1), -spread), spread)
                start = min(max(start + shift, 0.0), last)
                end = min(max(start + length, start + REPLAY_MIN_VISIT_S), last)
                start = max(min(start, end - REPLAY_MIN_VISIT_S), 0.0)
            elif start is not None:
                start = min(max(start + shift, 0.0), last)
            elif end is not None:
                end = min(max(end + shift, 0.0), last)
            visit[2], visit[3] = start, end

        joined = _join_visits(visits)
        for switch_on, switch_off, start, end in joined:
            if switch_on is not None and start is not None:
                transitions.append(replace(switch_on, seconds=start))
            if switch_off is not None and end is not None:
                transitions.append(replace(switch_off, seconds=end))
    transitions.sort(key=lambda t: (t.seconds, t.target))
    return transitions


# ----------------------------------------------------------------------
# Night plan
# ----------------------------------------------------------------------
@dataclass
class NightPlan:
    """What happens tonight, whatever its source."""

    night: date
    window: tuple[float, float]
    timeline: Timeline
    source: str  # replay / dream / fallback
    seed: int
    score: float | None = None
    scenario: str | None = None  # v0.9.0, with real room names
    explanation: str | None = None
    reason: str | None = None
    preview: bool = False
    # Display names of the rooms or targets, for the summary.
    names: dict[str, str] = field(default_factory=dict)
    # Cover moves of the night (v0.8.0): [time, cover, open/close, source].
    covers: list[list[str]] = field(default_factory=list)

    @property
    def transitions(self) -> list[Transition]:
        """Transitions of the night."""
        return self.timeline.transitions

    def state_at(self, seconds: float) -> dict[str, str]:
        """Desired state of each target at a night clock time."""
        return self.timeline.state_at(seconds)

    def in_window(self) -> list[Transition]:
        """Transitions played inside the window."""
        start, end = self.window
        return [t for t in self.transitions if start < t.seconds < end]

    @property
    def rooms(self) -> list[str]:
        """Rooms (or targets) used tonight, by display name."""
        keys = {t.room or t.target for t in self.transitions}
        keys |= {k for k, v in self.timeline.initial.items() if v == STATE_ON}
        return sorted({self.names.get(key, key) for key in keys})

    def summary(self) -> str:
        """Short text: "Salon 20:10–23:40 · Kitchen 21:05–21:30"."""
        start, end = self.window
        spans: list[tuple[float, str]] = []
        state = self.state_at(start)
        open_at: dict[str, float] = {
            target: start for target, value in state.items() if value == STATE_ON
        }
        room_of: dict[str, str] = {}
        for transition in self.transitions:
            if transition.room:
                room_of[transition.target] = transition.room
            if not start < transition.seconds < end:
                continue
            if transition.state == STATE_ON:
                open_at.setdefault(transition.target, transition.seconds)
            elif (began := open_at.pop(transition.target, None)) is not None:
                spans.append((began, self._span(transition.target, began, transition.seconds, room_of)))
        for target, began in open_at.items():
            spans.append((began, self._span(target, began, end, room_of)))
        return " · ".join(text for _, text in sorted(spans))

    def _span(self, target: str, start: float, end: float, room_of: dict[str, str]) -> str:
        key = room_of.get(target, target)
        return f"{self.names.get(key, key)} {clock_text(start)}–{clock_text(end)}"

    def compact(self) -> list[list[str]]:
        """[time, target, state] of the window, for the plan sensor.

        Like the summary, it starts with the targets already on at the window
        start and ends with the switch-off of those still on at its end. The
        cap truncates the middle, never the edges.
        """
        start, end = self.window
        inside = self.in_window()
        states = self.state_at(start)
        head = [
            [clock_text(start), target, STATE_ON]
            for target, value in sorted(states.items())
            if value == STATE_ON
        ]
        for transition in inside:
            states[transition.target] = transition.state
        tail = [
            [clock_text(end), target, STATE_OFF]
            for target, value in sorted(states.items())
            if value == STATE_ON
        ]
        room = max(PLAN_SENSOR_MAX_ITEMS - len(head) - len(tail), 0)
        middle = [[clock_text(t.seconds), t.target, t.state] for t in inside[:room]]
        # Only with more lit targets than the cap could an edge be cut.
        return [*head, *middle, *tail][:PLAN_SENSOR_MAX_ITEMS]

    def as_dict(self) -> dict[str, Any]:
        """Serialise for storage."""
        return {
            "night": self.night.isoformat(),
            "window": list(self.window),
            "initial": self.timeline.initial,
            "transitions": [asdict(t) for t in self.transitions],
            "source": self.source,
            "seed": self.seed,
            "score": self.score,
            "scenario": self.scenario,
            "explanation": self.explanation,
            "reason": self.reason,
            "names": self.names,
            "covers": self.covers,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> NightPlan:
        """Rebuild a stored plan."""
        return cls(
            night=date.fromisoformat(data["night"]),
            window=(float(data["window"][0]), float(data["window"][1])),
            timeline=Timeline(
                dict(data["initial"]),
                [Transition(**item) for item in data["transitions"]],
            ),
            source=data["source"],
            seed=int(data["seed"]),
            score=data.get("score"),
            scenario=data.get("scenario"),
            explanation=data.get("explanation"),
            reason=data.get("reason"),
            names=dict(data.get("names", {})),
            covers=[list(item) for item in data.get("covers", [])],
        )


# ----------------------------------------------------------------------
# Player
# ----------------------------------------------------------------------
# Facade groups of the minimums, in the priority order of the Sun loop.
_FRONT = "front"
_REAR = "rear"
_ANY = "any"
_GROUPS = (_FRONT, _REAR, _ANY)


class PlanPlayer:
    """Executes night plans through the light controller.

    At the start (or after a restart) the current state is reconciled with the
    plan; then each transition inside the window is applied on time. Lights
    locked by a route get their state when released. The ownership rule
    applies, except that during a real absence any light of the plan may be
    switched off, as in the other modes.

    With *Keep minimum lights* (v0.12.0), in the evening window the minimums
    of the Sun loop hold too: a switch-off of the plan that would break one
    leaves that light on, and a missing light is filled; during a real
    absence, lights already on at the start stay on up to the maximum.
    """

    def __init__(
        self,
        hass: HomeAssistant,
        entry_id: str,
        controller: LightController,
        learning: LearningGate,
    ) -> None:
        """Initialize the player."""
        self.hass = hass
        self._entry_id = entry_id
        self._controller = controller
        self._learning = learning
        # Tonight's plan, and a Dream preview shown until a real plan replaces it.
        self.plan: NightPlan | None = None
        self.preview: NightPlan | None = None
        self._pending: dict[str, str] = {}
        self._active = False
        self._mode: str | None = None
        self._unsub_unlock: CALLBACK_TYPE = controller.add_unlock_listener(
            self._handle_unlock
        )
        self._unsub_failure: CALLBACK_TYPE = controller.add_failure_listener(
            self._handle_failure
        )
        self._unsub_expiry: CALLBACK_TYPE = controller.add_expiry_listener(
            self._handle_expiry
        )
        # Same-room fallback (set by the integration): other lights of a
        # light's room, in room-mapping order, and whether map-by-room is on.
        self.alternatives: Callable[[str], list[str]] | None = None
        self.map_by_room: Callable[[], bool] = lambda: True
        self._remap: dict[str, str] = {}
        # Cover moves of a night (set by the integration when covers are used).
        self.covers_for: Callable[[date], list[list[str]]] | None = None

        # Minimums (set by the integration): the settings, the simulation
        # lights and their facades, and the learned occupancy of a light's room.
        self.settings: LumaSettings | None = None
        self.sim_lights: list[str] = []
        self.front: set[str] = set()
        self.rear: set[str] = set()
        self.occupancy: Callable[[str], float | None] | None = None
        # Lights kept on for the minimums: since when, and when to relieve them.
        self._fill: dict[str, tuple[datetime, datetime]] = {}
        # Relieved lights, switched off once their replacement is on.
        self._retiring: dict[str, datetime] = {}
        # Lights on at the start that stay on until the plan uses them.
        self._kept: set[str] = set()
        # Lights on at the start beyond the maximum, and when they go off.
        self._excess: dict[str, datetime] = {}
        self._last_fill: str | None = None
        # Lights switched on as fillers tonight and still ours.
        self._filled: set[str] = set()
        # Lights that never answered an order: not chosen again until they do.
        self._silent: set[str] = set()
        self._evening = False
        self._task: asyncio.Task[None] | None = None
        self._check_lock = asyncio.Lock()
        self._check_queued = False
        self._unsub_check: CALLBACK_TYPE | None = None
        self._unsub_lights: CALLBACK_TYPE | None = None

    @callback
    def async_shutdown(self) -> None:
        """Stop listening to unlocks and failures."""
        self._unsub_unlock()
        self._unsub_failure()
        self._unsub_expiry()
        self._stop_minimum()

    @property
    def shown(self) -> NightPlan | None:
        """The plan the plan sensor shows: a preview, else tonight's plan."""
        return self.preview or self.plan

    @callback
    def set_plan(self, plan: NightPlan | None) -> None:
        """Set tonight's plan, or show a preview without touching it."""
        if plan is not None and self.covers_for is not None:
            plan.covers = self.covers_for(plan.night)
        if plan is not None and plan.preview:
            self.preview = plan
        else:
            self.plan = plan
            self.preview = None

    def real_absence(self) -> bool:
        """Return True while the house is really empty."""
        return bool(self._learning.reasons & REAL_ABSENCE_REASONS)

    @property
    def active(self) -> bool:
        """Return True while a plan is being played."""
        return self._active

    def _plan_state(self, target: str) -> str | None:
        """What tonight's plan itself wants for a light now."""
        plan = self.plan
        if not self._active or plan is None:
            return None
        seconds = to_night_seconds(dt_util.as_local(dt_util.utcnow()), plan.night)
        states = plan.state_at(seconds)
        for original, stand_in in self._remap.items():
            if stand_in == target and original in states:
                return states[original]
        return states.get(target)

    def desired_state(self, target: str) -> str | None:
        """What tonight's plan wants for a light now (None: not in the plan).

        A light kept on for the minimums, or left on at the start, is on.
        """
        if (
            self._active
            and (target in self._fill or target in self._retiring or target in self._kept)
            # Someone changed it: it is not ours any more.
            and self._controller.owner_of(target) == OWNER_SIMULATION
        ):
            return STATE_ON
        return self._plan_state(target)

    def planned_near(self, seconds: float, margin: float) -> set[str]:
        """Lights the plan switches on around a night clock time."""
        plan = self.plan
        if not self._active or plan is None:
            return set()
        on = {t for t, v in plan.state_at(seconds).items() if v == STATE_ON}
        on |= {
            t.target
            for t in plan.transitions
            if t.state == STATE_ON and abs(t.seconds - seconds) <= margin
        }
        return {self._remap.get(target, target) for target in on}

    async def async_play(self, plan: NightPlan) -> None:
        """Play a plan until cancelled by the end of the window."""
        start, end = plan.window
        self.set_plan(plan)
        self._mode = plan.source
        self._active = True
        self._task = asyncio.current_task()
        # The morning window starts after midnight: no minimums then.
        self._evening = start < NOON_S
        self._pending.clear()
        self._remap.clear()
        self._clear_minimum()
        self._silent.clear()
        try:
            # At the window start, or after a restart: reconcile the current state.
            now = max(
                to_night_seconds(dt_util.as_local(dt_util.utcnow()), plan.night), start
            )
            states = plan.state_at(now)
            self._controller.async_track(states)
            if self._keeping():
                self._restore_minimum(plan)
                if self.real_absence():
                    self._keep_lights_on(states)
            # Switch-ons first: the house is never dark in between.
            for target, state in sorted(
                states.items(), key=lambda item: (item[1] != STATE_ON, item[0])
            ):
                await self._async_apply(target, state, None)
            self._start_minimum()
            for transition in plan.transitions:
                if transition.seconds <= now:
                    continue
                if transition.seconds >= end:
                    break  # after the window end
                at = from_night_seconds(plan.night, transition.seconds)
                if (delay := (at - dt_util.utcnow()).total_seconds()) > 0:
                    await asyncio.sleep(delay)
                await self._async_apply(
                    transition.target, transition.state, transition.original
                )
            await asyncio.Event().wait()  # stay active until the window ends
        finally:
            self._active = False
            self._pending.clear()
            if self._task is asyncio.current_task():
                self._task = None
            self._stop_minimum()
            self._clear_minimum()

    async def _async_apply(self, target: str, desired: str, original: str | None) -> None:
        if target in self._remap:
            original = original or target
            target = self._remap[target]
        # What it will be: a light may still have to report its last order.
        state = self._controller.effective_state(target)
        if state not in (STATE_ON, STATE_OFF):
            return  # unavailable now: skip
        if self._controller.is_locked(target):
            # A route is using it: apply the desired state once it is released.
            self._pending[target] = desired
            return
        self._pending.pop(target, None)
        if desired == STATE_ON:
            # The plan uses it now: it is a light of the plan again.
            self._fill.pop(target, None)
            self._retiring.pop(target, None)
            self._kept.discard(target)
            self._excess.pop(target, None)
            self._filled.discard(target)
        extra: dict[str, Any] = {"mode": self._mode}
        if original is not None and original != target:
            extra["original"] = original
        if desired == STATE_ON and state == STATE_OFF:
            await self._controller.async_switch(target, True, OWNER_SIMULATION, **extra)
        elif (
            desired == STATE_OFF
            and state == STATE_ON
            and (
                self._controller.owner_of(target) == OWNER_SIMULATION
                or self.real_absence()
            )
        ):
            if (
                target in self._fill
                or target in self._retiring
                or target in self._kept
                or target in self._excess
            ):
                return  # kept on for now: the minimum check decides
            if self._keeping() and self._would_break(target):
                # It stays on as a filler until another light covers the minimum.
                if self._controller.owner_of(target) != OWNER_SIMULATION:
                    self._controller.claim(target, OWNER_SIMULATION)
                now = dt_util.utcnow()
                self._fill[target] = (now, now + self._relief_delay())
                self.async_check_minimum()
                return
            await self._controller.async_switch(target, False, **extra)

    # ------------------------------------------------------------------
    # Minimums (Replay and Dream, evening window)
    # ------------------------------------------------------------------
    def _keeping(self) -> bool:
        """Return True while the minimums apply."""
        task = self._task
        return (
            self._active
            and self._evening
            and self.settings is not None
            and self.settings.keep_minimum
            and task is not None
            and not task.done()
            and not task.cancelling()
        )

    def _limits(self) -> tuple[int, int, int, int]:
        """Maximum, minimum, front minimum and rear minimum (as the Sun loop)."""
        settings = self.settings
        assert settings is not None
        max_on = max(settings.max_lights, 0)
        return (
            max_on,
            min(max(settings.min_lights, 0), max_on),
            min(max(settings.min_front_lights, 0), max_on),
            min(max(settings.min_rear_lights, 0), max_on),
        )

    def _is_on(self, entity_id: str) -> bool:
        """On now, or just ordered on (off once it is ordered off)."""
        return self._controller.effective_state(entity_id) == STATE_ON

    def _on_lights(self) -> set[str]:
        """Simulation lights on now, whoever switched them on."""
        return {light for light in self.sim_lights if self._is_on(light)}

    def _reported_on(self) -> set[str]:
        """Those that have already reported on."""
        return {
            light for light in self._on_lights() if not self._controller.is_pending(light)
        }

    def _short(self, on: set[str]) -> list[str]:
        """Groups below their minimum: front, rear, then the whole house."""
        _max_on, min_on, min_front, min_rear = self._limits()
        short = []
        if len(on & self.front) < min_front:
            short.append(_FRONT)
        if len(on & self.rear) < min_rear:
            short.append(_REAR)
        if len(on) < min_on:
            short.append(_ANY)
        return short

    def _needed_for(self, light: str, on: set[str] | None = None) -> str | None:
        """The group a light keeps at its minimum (None: it is not needed)."""
        if light not in self.sim_lights:
            return None
        short = self._short((self._on_lights() if on is None else on) - {light})
        if _FRONT in short and light in self.front:
            return _FRONT
        if _REAR in short and light in self.rear:
            return _REAR
        if _ANY in short:
            return _ANY
        return None

    def _would_break(self, light: str) -> bool:
        """Switching this light off now would break a minimum."""
        return self._needed_for(light) is not None

    def _members(self, group: str) -> set[str]:
        if group == _FRONT:
            return self.front
        if group == _REAR:
            return self.rear
        return set(self.sim_lights)

    def _pick(self, group: str, exclude: set[str]) -> str | None:
        """An off light to fill a group: one the plan uses soon, else at random."""
        members = self._members(group)
        free = [
            light
            for light in self.sim_lights
            if light in members
            and light not in exclude
            and light not in self._silent
            and self._controller.effective_state(light) == STATE_OFF
            and not self._controller.is_locked(light)
            and light not in self._controller.failed_tonight
        ]
        if not free:
            return None
        plan = self.plan
        if plan is not None:
            local = dt_util.as_local(dt_util.utcnow())
            planned = self.planned_near(
                to_night_seconds(local, plan.night), MINIMUM_PLANNED_MARGIN_S
            )
            for light in free:
                if light in planned:
                    return light
        pool = [light for light in free if light != self._last_fill] or free
        return random.choice(pool)

    def _relief_delay(self) -> timedelta:
        """How long a filler stays before another may relieve it."""
        settings = self.settings
        assert settings is not None
        low, high = sorted((settings.min_dwell, settings.max_dwell))
        return timedelta(minutes=random.uniform(max(low, 0.5), max(high, 0.5)))

    def _min_dwell(self) -> timedelta:
        settings = self.settings
        assert settings is not None
        return timedelta(minutes=max(min(settings.min_dwell, settings.max_dwell), 0.5))

    @callback
    def _keep_lights_on(self, states: dict[str, str]) -> None:
        """Lights on at the start that the plan wants off stay on, up to the maximum.

        Those in the busiest rooms (Dream's model) first, else in configuration
        order; the rest go off one by one during the first minutes.
        """
        taken = set(self._fill) | self._kept | set(self._excess)
        candidates = [
            target
            for target, state in states.items()
            if state == STATE_OFF
            and target not in taken
            and self._is_on(target)
            and not self._controller.is_locked(target)
            and self._controller.owner_of(target) in (None, OWNER_SIMULATION)
        ]
        if not candidates:
            return
        on = {
            light
            for light in {*self.sim_lights, *states}
            if light not in candidates and self._is_on(light)
        }
        on |= {
            target
            for target, state in states.items()
            if state == STATE_ON
            and (current := self.hass.states.get(target)) is not None
            and current.state in (STATE_ON, STATE_OFF)
        }
        room = max(self._limits()[0] - len(on), 0)
        ranked = sorted(candidates, key=self._keep_rank)
        now = dt_util.utcnow()
        for index, light in enumerate(ranked):
            self._controller.claim(light, OWNER_SIMULATION)
            if index < room:
                self._kept.add(light)
            else:
                self._excess[light] = now + timedelta(
                    seconds=random.uniform(0, KEEP_STAGGER_S)
                )
        _LOGGER.debug(
            "Lights left on: kept %s, off soon %s", sorted(self._kept), sorted(self._excess)
        )

    def _keep_rank(self, light: str) -> tuple[float, int, str]:
        occupancy = self.occupancy(light) if self.occupancy is not None else None
        index = (
            self.sim_lights.index(light) if light in self.sim_lights else len(self.sim_lights)
        )
        return (-(occupancy or 0.0), index, light)

    @callback
    def _restore_minimum(self, plan: NightPlan) -> None:
        """After a restart: the lights kept on tonight stay kept."""
        saved = self._controller.get_value("minimum") or {}
        if saved.get("night") != plan.night.isoformat():
            return
        now = dt_util.utcnow()

        def ours(light: str) -> bool:
            if not self._is_on(light):
                return False
            if self._controller.owner_of(light) is None and self.real_absence():
                # Outside the simulation lights ownership does not survive a restart.
                self._controller.claim(light, OWNER_SIMULATION)
            return self._controller.owner_of(light) == OWNER_SIMULATION

        for light in saved.get("fill", []):
            if ours(light):
                self._fill[light] = (now, now + self._relief_delay())
                self._filled.add(light)
        for light in saved.get("kept", []):
            if ours(light):
                self._kept.add(light)
        for light in saved.get("excess", []):
            if ours(light):
                self._excess[light] = now + timedelta(
                    seconds=random.uniform(0, KEEP_STAGGER_S)
                )

    @callback
    def _start_minimum(self) -> None:
        """Follow the simulation lights and check the minimums now."""
        if self._unsub_lights is None and self.sim_lights:
            self._unsub_lights = async_track_state_change_event(
                self.hass, self.sim_lights, self._handle_light
            )
        self.async_check_minimum()

    @callback
    def _stop_minimum(self) -> None:
        for unsub in (self._unsub_lights, self._unsub_check):
            if unsub is not None:
                unsub()
        self._unsub_lights = self._unsub_check = None

    @callback
    def _clear_minimum(self) -> None:
        self._fill.clear()
        self._retiring.clear()
        self._kept.clear()
        self._excess.clear()
        self._filled.clear()

    @callback
    def _handle_light(self, event: Event[EventStateChangedData]) -> None:
        new, old = event.data["new_state"], event.data["old_state"]
        if new is not None and (old is None or old.state != new.state):
            self._silent.discard(event.data["entity_id"])
        # Once the controller has handled this same change.
        self.hass.loop.call_soon(self.async_check_minimum)

    @callback
    def _handle_expiry(self, entity_id: str) -> None:
        """A light never answered an order (nothing verifies it): do not insist."""
        if self._active:
            self._silent.add(entity_id)
            self.async_check_minimum()

    @callback
    def async_check_minimum(self) -> None:
        """Check the minimums soon (a light or a setting changed)."""
        if not self._active or self._check_queued:
            return
        self._check_queued = True
        self.hass.async_create_task(
            self._async_check(), f"{DOMAIN}_minimum_{self._entry_id}"
        )

    async def _async_check(self) -> None:
        async with self._check_lock:
            self._check_queued = False
            try:
                await self._async_check_now()
            except Exception:  # keep the night going
                _LOGGER.exception("Unexpected error checking the minimum lights")
            if self._keeping():
                self._save_minimum()
                self._schedule_check()

    async def _async_check_now(self) -> None:
        if not self._keeping():
            settings = self.settings
            task = self._task
            if (
                self._active
                and settings is not None
                and not settings.keep_minimum
                and task is not None
                and not task.cancelling()
            ):
                # Turned off tonight: those lights follow the plan again.
                lights = [*self._fill, *self._retiring, *self._kept, *self._excess]
                self._clear_minimum()
                self._controller.set_value("minimum", None)
                for light in lights:
                    # Lights outside the plan were only on for the minimums.
                    await self._async_apply(light, self._plan_state(light) or STATE_OFF, None)
            return

        controller = self._controller
        now = dt_util.utcnow()
        # Someone changed a light, or it went off: it is not ours any more.
        # One that is unavailable may come back on, still ours.
        for light in [*self._fill, *self._retiring, *self._kept, *self._excess]:
            if (
                controller.owner_of(light) != OWNER_SIMULATION
                or controller.effective_state(light) == STATE_OFF
            ):
                self._fill.pop(light, None)
                self._retiring.pop(light, None)
                self._kept.discard(light)
                self._excess.pop(light, None)
        # A filler that answered after it was given up: a filler again.
        for light in list(self._filled):
            if controller.owner_of(light) != OWNER_SIMULATION:
                self._filled.discard(light)
            elif (
                self._is_on(light)
                and light not in self._fill
                and light not in self._retiring
                and self._plan_state(light) != STATE_ON
            ):
                self._fill[light] = (now, now + self._relief_delay())

        # Lights left on beyond the maximum go off when their time comes.
        for light, due in list(self._excess.items()):
            if due <= now and self._keeping():
                del self._excess[light]
                if (desired := self._plan_state(light)) is not None:
                    await self._async_apply(light, desired, None)

        # A relieved light goes off once its replacement is on.
        for light, due in list(self._retiring.items()):
            if due <= now and self._keeping():
                if self._needed_for(light) is None and self._needed_for(
                    light, self._reported_on()
                ):
                    # Its replacement has not reported on yet: wait for it.
                    self._retiring[light] = now + timedelta(
                        seconds=MINIMUM_RELIEF_OVERLAP_S[0]
                    )
                    continue
                del self._retiring[light]
                if self._plan_state(light) == STATE_ON:
                    continue
                if self._would_break(light):
                    self._fill[light] = (now, now + self._relief_delay())
                else:
                    await self._async_switch_off(light)

        max_on = self._limits()[0]
        for light, (since, relief) in list(self._fill.items()):
            if light not in self._fill or not self._keeping():
                continue
            if self._plan_state(light) == STATE_ON:
                del self._fill[light]  # the plan uses it now
                continue
            if controller.is_locked(light):
                continue
            group = self._needed_for(light)
            if group is None:
                # The lights that replace it must have reported on; their
                # report, or their failure, checks again.
                if now >= since + self._min_dwell() and not self._needed_for(
                    light, self._reported_on()
                ):
                    await self._async_switch_off(light)
                continue
            if now < relief:
                continue
            # Still needed: another light of the same group takes over first.
            replacement = self._pick(group, {light})
            if (
                replacement is not None
                and len(self._on_lights()) < max_on
                and await self._async_switch_on(replacement)
            ):
                del self._fill[light]
                self._retiring[light] = now + timedelta(
                    seconds=random.uniform(*MINIMUM_RELIEF_OVERLAP_S)
                )
            else:
                self._fill[light] = (since, now + self._relief_delay())

        # Fill what is missing, front first, never above the maximum.
        tried: set[str] = set()
        for group in _GROUPS:
            while self._keeping():
                on = self._on_lights()
                if group not in self._short(on) or len(on) >= max_on:
                    break
                light = self._pick(group, tried)
                if light is None:
                    break
                tried.add(light)
                await self._async_switch_on(light)

    async def _async_switch_on(self, light: str) -> bool:
        if not self._keeping():
            return False
        # A filler from the order on, so its failure is one of a filler.
        now = dt_util.utcnow()
        self._fill[light] = (now, now + self._relief_delay())
        self._filled.add(light)
        self._last_fill = light
        if await self._controller.async_switch(
            light, True, OWNER_SIMULATION, mode=self._mode, reason=ACTION_REASON_MINIMUM
        ):
            return True
        self._fill.pop(light, None)
        self._filled.discard(light)
        return False

    async def _async_switch_off(self, light: str) -> None:
        self._fill.pop(light, None)
        self._retiring.pop(light, None)
        if (
            self._controller.owner_of(light) == OWNER_SIMULATION
            and self._is_on(light)
            and not self._controller.is_locked(light)
        ):
            await self._controller.async_switch(
                light, False, mode=self._mode, reason=ACTION_REASON_MINIMUM
            )

    @callback
    def _schedule_check(self) -> None:
        """Check again when a filler may go or be relieved, or a light goes off."""
        if self._unsub_check is not None:
            self._unsub_check()
            self._unsub_check = None
        now = dt_util.utcnow()
        dwell = self._min_dwell()
        dues = [
            *(since + dwell for since, _ in self._fill.values() if since + dwell > now),
            *(relief for _, relief in self._fill.values()),
            *self._retiring.values(),
            *self._excess.values(),
        ]
        if not dues:
            return
        when = max(min(dues), now + timedelta(seconds=1))

        @callback
        def _due(_now: datetime) -> None:
            self._unsub_check = None
            self.async_check_minimum()

        self._unsub_check = async_track_point_in_utc_time(self.hass, _due, when)

    @callback
    def _save_minimum(self) -> None:
        """Keep tonight's kept lights across a restart."""
        plan = self.plan
        lights = (
            {
                "night": plan.night.isoformat(),
                "fill": sorted({*self._fill, *self._retiring}),
                "kept": sorted(self._kept),
                "excess": sorted(self._excess),
            }
            if plan is not None and (self._fill or self._retiring or self._kept or self._excess)
            else None
        )
        if lights != self._controller.get_value("minimum"):
            self._controller.set_value("minimum", lights)

    @callback
    def _handle_failure(self, entity_id: str, turn_on: bool, owner: str) -> None:
        """A light did not obey: use another light of the same room tonight."""
        plan = self.plan
        filler = entity_id in self._fill or entity_id in self._retiring
        if self._active and owner == OWNER_SIMULATION:
            self.async_check_minimum()  # a filler may be missing now
        if (
            not self._active
            or plan is None
            or owner != OWNER_SIMULATION
            or self.alternatives is None
            or not self.map_by_room()
            or entity_id in self._remap
            or filler
        ):
            return
        for alternative in self.alternatives(entity_id):
            state = self.hass.states.get(alternative)
            if (
                alternative in self._controller.failed_tonight
                or alternative in self._remap.values()
                or self._controller.is_locked(alternative)
                or state is None
                or state.state not in (STATE_ON, STATE_OFF)
            ):
                continue
            self._remap[entity_id] = alternative
            _LOGGER.info("%s did not obey: using %s tonight", entity_id, alternative)
            self.hass.async_create_task(
                self._async_apply(alternative, STATE_ON if turn_on else STATE_OFF, entity_id),
                f"{DOMAIN}_plan_fallback_{self._entry_id}",
            )
            return

    @callback
    def _handle_unlock(self, entities: list[str]) -> None:
        if not self._active:
            return
        for entity_id in entities:
            if (desired := self._pending.pop(entity_id, None)) is not None:
                self.hass.async_create_task(
                    self._async_apply(entity_id, desired, None),
                    f"{DOMAIN}_plan_unlock_{self._entry_id}",
                )
        # A route or a deterrence reaction ended: check the minimums again.
        self.async_check_minimum()
