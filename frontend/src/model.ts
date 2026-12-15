/**
 * What the card draws, read from the states of the LumaPresence entities.
 * Nothing is worked out again here: the figures are the ones the integration
 * publishes, only gathered in one place and put on the clock of the night.
 */

import { clockMinutes, finite, instant, minutesOf, usable } from "./data";
import type { Facade, HassEntity, HomeAssistant, LumaConfig, Span } from "./types";

export type Status = "idle" | "waiting" | "simulating" | "stopping";
export type DayType = "weekday" | "weekend";

/** The night axis of the timeline: 16:00 to 08:00. */
export const AXIS_START = 16 * 60;
export const AXIS_MINUTES = 16 * 60;
const MINUTE = 60000;
const FACADES: Facade[] = ["front", "rear", "interior"];

export interface Light {
  id: string;
  name: string;
  facade: Facade;
  on: boolean;
}

/** A light or a room lit between two moments, in minutes of the night axis. */
export interface Bar {
  target: string;
  name: string;
  start: number;
  end: number;
}

export interface Snapshot {
  now: number;
  /** Local minutes since midnight. */
  clock: number;
  status: Status | null;
  enabled: boolean | null;
  mode: string | null;
  modes: string[];
  lights: Light[];
  byFacade: Record<Facade, Light[]>;
  lightsOn: number;
  nightType: DayType | null;
  weather: string | null;
  badWeather: boolean;
  window: { start: number | null; end: number | null; lateEnd: number | null; late: boolean };
  morning: { start: number; end: number } | null;
  nextEvent: { time: number; kind: string | null } | null;
  nextChange: number | null;
  sequences: {
    enabled: boolean | null;
    start: number | null;
    min: number | null;
    max: number | null;
    next: number | null;
    running: boolean;
    /** Walks of this night, in minutes of the night axis. */
    past: number[];
  };
  plan: { bars: Bar[]; preview: boolean; source: string | null; score: number | null } | null;
  /** When each simulation light was on this night, in minutes of the night axis. */
  lit: Bar[];
  realism: {
    score: number | null;
    min: number | null;
    candidates: number | null;
    reason: string | null;
    source: string | null;
  };
  model: {
    nights: number | null;
    weekday: number | null;
    weekend: number | null;
    minDays: number | null;
    builtAt: number | null;
    firstOn: Record<DayType, string | null>;
    mornings: Record<DayType, number | null>;
    atypical: Record<DayType, string[]>;
    hourly: Record<DayType, number[]> | null;
  };
  learning: {
    valid: number | null;
    partial: number | null;
    excluded: number | null;
    events: number | null;
    firstDay: string | null;
    lights: number | null;
    simulationLights: number | null;
    active: boolean | null;
    paused: boolean | null;
  };
  deterrence: { last: number | null; facade: string | null; reactions: number | null; active: boolean };
  alarm: { id: string | null; state: string | null; control: boolean; states: string[] };
  delayedStart: boolean | null;
  delayedEnd: boolean | null;
  maxLights: number | null;
  minLights: number | null;
}

/** Start (ms) of the night on the timeline: 16:00 of the evening it begins. */
export function nightBase(now: number): number {
  const date = new Date(now);
  const base = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 16, 0, 0, 0);
  if (date.getHours() < 8) base.setDate(base.getDate() - 1);
  return base.getTime();
}

/** Minutes of the night axis of a time of day (minutes since midnight). */
export function axisMinutes(clock: number): number {
  return (((clock - AXIS_START) % 1440) + 1440) % 1440;
}

function onOff(state: HassEntity | undefined): boolean | null {
  if (!state) return null;
  return state.state === "on" ? true : state.state === "off" ? false : null;
}

function dayType(value: unknown): DayType | null {
  return value === "weekday" || value === "weekend" ? value : null;
}

function lightName(hass: HomeAssistant, id: string): string {
  const name = hass.states[id]?.attributes.friendly_name;
  return typeof name === "string" && name ? name : id.split(".").pop()!.replace(/_/g, " ");
}

function planBars(hass: HomeAssistant, plan: HassEntity | undefined): Bar[] {
  const timeline = plan?.attributes.timeline;
  if (!Array.isArray(timeline)) return [];
  const windowEnd = clockMinutes(plan?.attributes.window?.[1]);
  const open: Record<string, number> = {};
  const bars: Bar[] = [];
  for (const row of timeline) {
    if (!Array.isArray(row) || row.length < 3) continue;
    const clock = clockMinutes(row[0]);
    const target = String(row[1]);
    if (clock === null) continue;
    const at = axisMinutes(clock);
    if (row[2] === "on") {
      if (open[target] === undefined) open[target] = at;
    } else if (open[target] !== undefined) {
      if (at > open[target]) {
        bars.push({ target, name: lightName(hass, target), start: open[target], end: at });
      }
      delete open[target];
    }
  }
  const last = windowEnd === null ? AXIS_MINUTES : axisMinutes(windowEnd);
  for (const target of Object.keys(open)) {
    if (last > open[target]) {
      bars.push({ target, name: lightName(hass, target), start: open[target], end: last });
    }
  }
  return bars;
}

export function snapshot(
  hass: HomeAssistant,
  luma: LumaConfig,
  eid: (key: string) => string | undefined,
  history: Record<string, Span[]>,
  now: number,
): Snapshot {
  const entity = (key: string): HassEntity | undefined => usable(hass, eid(key));
  const value = (key: string): number | null => {
    const state = entity(key);
    return state ? finite(state.state) : null;
  };
  const clock = minutesOf(now);
  const base = nightBase(now);

  const statusState = entity("status")?.state;
  const status: Status | null =
    statusState === "idle" ||
    statusState === "waiting" ||
    statusState === "simulating" ||
    statusState === "stopping"
      ? statusState
      : null;
  const modeState = entity("mode");
  const mode = modeState ? modeState.state : null;

  // Lights: from the config entry, or from the sensor when the card is given
  // its entities by hand.
  const groups = entity("simulation_lights")?.attributes || {};
  const byFacade = {} as Record<Facade, Light[]>;
  const lights: Light[] = [];
  for (const facade of FACADES) {
    const configured = luma.lights?.[facade];
    const ids: string[] = Array.isArray(configured) && configured.length
      ? configured
      : Array.isArray(groups[facade])
        ? groups[facade]
        : [];
    byFacade[facade] = ids.map((id) => ({
      id,
      name: lightName(hass, id),
      facade,
      on: hass.states[id]?.state === "on",
    }));
    lights.push(...byFacade[facade]);
  }

  const context = entity("context")?.attributes || {};
  const morningStart = instant(context.morning_window?.start);
  const morningEnd = instant(context.morning_window?.end);

  const planState = entity("tonight_plan");
  const bars = planBars(hass, planState);
  const plan = planState?.attributes.timeline
    ? {
        bars,
        preview: planState.attributes.preview === true,
        source: typeof planState.attributes.source === "string" ? planState.attributes.source : null,
        score: finite(planState.attributes.score),
      }
    : null;

  const nextEventState = entity("next_event");
  const nextEventTime = nextEventState ? instant(nextEventState.state) : null;
  const nextEvent =
    nextEventTime === null
      ? null
      : { time: nextEventTime, kind: (nextEventState!.attributes.kind as string | null) || null };

  // The window: the times of the Time mode, or where the night really starts
  // (the plan, the next start or the sunset) in the modes that follow the sun.
  const startTime = clockMinutes(entity("start_time")?.state);
  const endTime = clockMinutes(entity("end_time")?.state);
  const lateEnd = clockMinutes(entity("late_end_time")?.state);
  const late = onOff(entity("late_arrival")) === true;
  let start = startTime;
  if (mode !== null && mode !== "time") {
    const planned = plan && !plan.preview ? clockMinutes(planState!.attributes.window?.[0]) : null;
    const sunset = instant(hass.states["sun.sun"]?.attributes.next_setting);
    if (planned !== null) start = planned;
    else if (nextEvent && nextEvent.kind === "start") start = minutesOf(nextEvent.time);
    else if (sunset !== null) start = minutesOf(sunset);
  }

  // Next change: the next step of the plan while it plays, else the next
  // start or end of the window.
  let nextChange: number | null = null;
  if (status === "simulating" && plan && !plan.preview) {
    const at = (now - base) / MINUTE;
    const steps = bars
      .reduce<number[]>((all, bar) => all.concat(bar.start, bar.end), [])
      .filter((minute) => minute > at)
      .sort((a, b) => a - b);
    if (steps.length) nextChange = base + steps[0] * MINUTE;
  }
  if (nextChange === null && nextEvent && status !== "idle") nextChange = nextEvent.time;

  const sequenceState = entity("next_sequence");
  const running = entity("sequence_running");
  const walks = (history[eid("sequence_running") || ""] || []).map(
    (span) => (span[0] - base) / MINUTE,
  );
  const lit: Bar[] = [];
  for (const light of lights) {
    for (const span of history[light.id] || []) {
      const from = (span[0] - base) / MINUTE;
      const to = (span[1] - base) / MINUTE;
      if (to > 0 && from < AXIS_MINUTES && to > from) {
        lit.push({ target: light.id, name: light.name, start: Math.max(from, 0), end: Math.min(to, AXIS_MINUTES) });
      }
    }
  }

  const realism = entity("realism");
  const model = entity("model");
  const modelAttributes = model?.attributes || {};
  const hourly = modelAttributes.hourly_profile;
  const profile = (kind: DayType): number[] | null => {
    const values = hourly?.[kind];
    return Array.isArray(values) && values.length === 24
      ? values.map((item: unknown) => finite(item) ?? 0)
      : null;
  };
  const weekdayProfile = profile("weekday");
  const weekendProfile = profile("weekend");
  const firstOn = (kind: DayType): string | null => {
    const minutes = clockMinutes(modelAttributes.mornings?.[kind]?.first_on);
    if (minutes === null) return null;
    const pad = (item: number): string => String(item).padStart(2, "0");
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  };
  const atypical = (kind: DayType): string[] => {
    const nights = modelAttributes[kind]?.atypical_nights;
    return Array.isArray(nights) ? nights.map(String) : [];
  };

  const learning = entity("learning_days");
  const learningAttributes = learning?.attributes || {};
  const deterrence = entity("last_deterrence");
  const deterrenceAttributes = hass.states[eid("last_deterrence") || ""]?.attributes || {};
  const alarmId = luma.alarm?.entity_id || null;

  return {
    now,
    clock,
    status,
    enabled: onOff(entity("simulation")),
    mode,
    modes: Array.isArray(modeState?.attributes.options) ? modeState!.attributes.options : [],
    lights,
    byFacade,
    lightsOn: lights.filter((light) => light.on).length,
    nightType: dayType(context.night_type),
    weather: typeof context.weather_condition === "string" ? context.weather_condition : null,
    badWeather: context.bad_weather === true,
    window: { start, end: endTime, lateEnd, late },
    morning:
      morningStart !== null && morningEnd !== null
        ? { start: minutesOf(morningStart), end: minutesOf(morningEnd) }
        : null,
    nextEvent,
    nextChange,
    sequences: {
      enabled: onOff(entity("sequences")),
      start: clockMinutes(entity("sequence_start_time")?.state),
      min: value("sequence_min_interval"),
      max: value("sequence_max_interval"),
      next: sequenceState ? instant(sequenceState.state) : null,
      running: running?.state === "on",
      past: walks.filter((minute) => minute >= 0 && minute <= AXIS_MINUTES),
    },
    plan,
    lit,
    realism: {
      score: realism ? finite(realism.state) : null,
      min: value("dream_min_score"),
      candidates: finite(realism?.attributes.candidates) || null,
      reason: typeof realism?.attributes.reason === "string" ? realism.attributes.reason : null,
      source: typeof realism?.attributes.source === "string" ? realism.attributes.source : null,
    },
    model: {
      nights: model ? finite(model.state) : null,
      weekday: finite(modelAttributes.weekday?.nights),
      weekend: finite(modelAttributes.weekend?.nights),
      minDays: value("dream_min_days"),
      builtAt: instant(modelAttributes.built_at),
      firstOn: { weekday: firstOn("weekday"), weekend: firstOn("weekend") },
      mornings: {
        weekday: finite(modelAttributes.mornings?.weekday?.nights),
        weekend: finite(modelAttributes.mornings?.weekend?.nights),
      },
      atypical: { weekday: atypical("weekday"), weekend: atypical("weekend") },
      hourly:
        weekdayProfile && weekendProfile ? { weekday: weekdayProfile, weekend: weekendProfile } : null,
    },
    learning: {
      valid: learning ? finite(learning.state) : null,
      partial: finite(learningAttributes.partial_days),
      excluded: finite(learningAttributes.excluded_days),
      events: finite(learningAttributes.events),
      firstDay: typeof learningAttributes.first_day === "string" ? learningAttributes.first_day : null,
      lights: value("learning_lights"),
      simulationLights: value("simulation_lights") ?? (lights.length || null),
      active: onOff(entity("learning_active")),
      paused: onOff(entity("learning_paused")),
    },
    deterrence: {
      last: deterrence ? instant(deterrence.state) : null,
      facade: typeof deterrenceAttributes.facade === "string" ? deterrenceAttributes.facade : null,
      reactions: finite(deterrenceAttributes.reactions_tonight),
      active: deterrenceAttributes.active === true,
    },
    alarm: {
      id: alarmId,
      state: usable(hass, alarmId)?.state ?? null,
      control: luma.alarm?.control === true,
      states: Array.isArray(luma.alarm?.activate_states) ? luma.alarm.activate_states : [],
    },
    delayedStart: onOff(entity("delayed_start")),
    delayedEnd: onOff(entity("delayed_end")),
    maxLights: value("max_lights"),
    minLights: value("min_lights"),
  };
}
