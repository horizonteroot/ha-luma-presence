// Mock of Home Assistant for the demo page: the LumaPresence WebSocket
// commands, the history of the lights, the states of five moments of a night
// and the services the card calls, which are recorded and answered like the
// integration does. Rooms and figures are generic: nothing here is a real home.

const params = new URLSearchParams(location.search);
const MINUTE = 60000;
const HOUR = 3600000;

// case: idle (standing by at midday), waiting (armed, before the window),
// simulating (22:40, Dream), late (01:10, late arrival and a night walk),
// stopping (the window just ended).
const scene = params.get("case") || "simulating";
const DEFAULT_NOW = { idle: "13:40", waiting: "17:10", simulating: "22:40", late: "01:10", stopping: "02:03" };

// Freeze the time of day so that the demo always shows the same moment.
const [demoHour, demoMinute] = (params.get("now") || DEFAULT_NOW[scene] || "22:40").split(":").map(Number);
const RealDate = Date;
const frozen = new RealDate();
frozen.setHours(demoHour, demoMinute || 0, 0, 0);
const offset = frozen.getTime() - RealDate.now();
class DemoDate extends RealDate {
  constructor(...args) {
    if (args.length) super(...args);
    else super(RealDate.now() + offset);
  }
  static now() {
    return RealDate.now() + offset;
  }
}
window.Date = DemoDate;

const now = Date.now();
// The night on screen starts at 16:00: yesterday's before 08:00.
const base = new Date();
base.setHours(16, 0, 0, 0);
if (new Date().getHours() < 8) base.setDate(base.getDate() - 1);
const night = base.getTime();
/** Instant of a time of the night ("18:30", "01:15"), from 16:00 onwards. */
function at(clock) {
  const [hours, minutes] = clock.split(":").map(Number);
  const fromStart = (((hours * 60 + minutes - 16 * 60) % 1440) + 1440) % 1440;
  return night + fromStart * MINUTE;
}
const iso = (time) => new Date(time).toISOString();

const language = params.get("lang") || "en";
const serverLanguage = params.get("server") || language;

const LIGHTS = {
  front: [
    ["light.living_room", "Living room"],
    ["light.bedroom_1", "Bedroom 1"],
    ["light.office", "Office"],
  ],
  rear: [
    ["light.kitchen", "Kitchen"],
    ["light.bedroom_2", "Bedroom 2"],
  ],
  interior: [
    ["light.hall", "Hall"],
    ["light.suite_bathroom", "Suite bathroom"],
  ],
};
const lightIds = (facade) => LIGHTS[facade].map((light) => light[0]);
const ALL_LIGHTS = [...LIGHTS.front, ...LIGHTS.rear, ...LIGHTS.interior];

// Tonight's plan: [light, on, off].
const PLAN = [
  ["light.living_room", "18:30", "23:35"],
  ["light.kitchen", "19:40", "20:25"],
  ["light.office", "20:05", "21:10"],
  ["light.hall", "20:55", "21:05"],
  ["light.kitchen", "21:50", "22:55"],
  ["light.bedroom_1", "22:15", "00:20"],
  ["light.bedroom_2", "23:10", "01:15"],
  ["light.hall", "23:30", "23:40"],
  ["light.suite_bathroom", "23:40", "23:58"],
  ["light.bedroom_1", "00:50", "02:00"],
];
const late = scene === "late" || params.get("late") === "1";
if (late) PLAN.push(["light.living_room", "01:40", "04:00"], ["light.kitchen", "02:20", "03:05"]);
const WALKS = ["00:52"];

const SCENES = {
  idle: { status: "idle", enabled: false, alarm: "disarmed", plan: false, running: false },
  waiting: { status: "waiting", enabled: true, alarm: "armed_away", plan: false, running: false },
  simulating: { status: "simulating", enabled: true, alarm: "armed_away", plan: true, running: true },
  late: { status: "simulating", enabled: true, alarm: "armed_away", plan: true, running: true },
  stopping: { status: "stopping", enabled: true, alarm: "armed_away", plan: true, running: false },
};
const data = SCENES[scene] || SCENES.simulating;
const mode = params.get("simmode") || "dream";
const windowEnd = late ? "04:00" : "02:00";

/** Whether the plan has a light on at an instant. */
const plannedOn = (id, time) => PLAN.some(([light, on, off]) => light === id && at(on) <= time && time < at(off));
const isOn = (id) => (data.running ? plannedOn(id, now) : scene === "stopping" && id === "light.bedroom_1");

const KEYS = {
  sensor: [
    "status", "next_event", "next_sequence", "replay_source", "realism", "tonight_plan", "model",
    "context", "last_deterrence", "last_action", "learning_days", "simulation_lights", "learning_lights",
  ],
  binary_sensor: ["simulating", "sequence_running", "learning_active"],
  switch: ["simulation", "late_arrival", "delayed_start", "delayed_end", "learning_paused", "sequences", "replay_by_room", "keep_minimum"],
  select: ["mode", "stop_behavior"],
  number: [
    "min_lights", "max_lights", "min_front_lights", "min_rear_lights", "sequence_min_interval",
    "sequence_max_interval", "dream_min_days", "dream_min_score",
  ],
  time: ["start_time", "end_time", "late_end_time", "sequence_start_time"],
  button: ["test_sequence", "dream_night", "test_deterrence"],
};
const entities = {};
for (const [domain, keys] of Object.entries(KEYS)) {
  for (const key of keys) entities[key] = `${domain}.luma_presence_${key}`;
}

const states = {};
function put(id, state, attributes) {
  states[id] = { entity_id: id, state: String(state), attributes: attributes || {} };
}
const set = (key, state, attributes) => put(entities[key], state, attributes);

for (const [id, name] of ALL_LIGHTS) put(id, isOn(id) ? "on" : "off", { friendly_name: name });
put("alarm_control_panel.home_alarm", params.get("alarm") || data.alarm, { friendly_name: "Home alarm" });
const sunset = new Date();
sunset.setHours(18, 30, 0, 0);
if (sunset.getTime() < now) sunset.setDate(sunset.getDate() + 1);
put("sun.sun", "below_horizon", { next_setting: iso(sunset.getTime()) });

function timeline() {
  const rows = [];
  for (const [light, on, off] of PLAN) rows.push([on, light, "on"], [off, light, "off"]);
  return rows.sort((a, b) => at(a[0]) - at(b[0]));
}
const noPlan = { preview: false, covers: [] };
const plan = (preview) => ({
  night: iso(night).slice(0, 10),
  source: "dream",
  preview,
  score: 63.9,
  reason: "best_candidate",
  min_score: 60,
  window: ["18:30", windowEnd],
  summary: "Living room 18:30–23:35 · Kitchen 19:40–20:25 · Office 20:05–21:10",
  rooms: ALL_LIGHTS.map((light) => light[1]),
  timeline: timeline(),
  covers: [],
  scenario: null,
  explanation: null,
});

const nextEnd = at(windowEnd);
set("status", data.status, { options: ["idle", "waiting", "simulating", "stopping"] });
set(
  "next_event",
  data.status === "waiting" ? iso(at("18:30")) : data.running ? iso(nextEnd) : "unknown",
  { kind: data.status === "waiting" ? "start" : data.running ? "end" : null, start_reason: data.enabled ? "darkness" : null },
);
const walksOn = params.get("walks") !== "0";
const nextWalk = scene === "late" ? at("02:05") : at("00:45");
set("next_sequence", walksOn && data.running && nextWalk > now ? iso(nextWalk) : "unknown", {
  routes: ["Suite", "Bedroom 1", "Bedroom 2"],
});
set("replay_source", "unknown", { reason: null, events: 0, eligible_nights: 0, by_room: true });
set("realism", params.get("score") || 63.9, {
  source: "dream",
  reason: Number(params.get("score") || 63.9) < 60 ? "low_score" : "best_candidate",
  replay_reason: null,
  candidates: 20,
  similarity_max: 0,
  day_type: "weekday",
  preview: null,
  unit_of_measurement: "%",
});
set("tonight_plan", data.plan ? PLAN.length * 2 : "unknown", data.plan ? plan(false) : noPlan);
const builtAt = new Date();
builtAt.setHours(1, 14, 53, 0);
const profile = (evening, small) => {
  const hours = new Array(24).fill(0);
  evening.forEach((value, index) => (hours[(17 + index) % 24] = value));
  small.forEach((value, index) => (hours[5 + index] = value));
  return hours;
};
set("model", params.get("model") === "none" ? "unknown" : 33, params.get("model") === "none" ? {} : {
  built_at: iso(builtAt.getTime()),
  night_type_source: "workday",
  hourly_profile: {
    weekday: profile([0.22, 0.44, 0.71, 0.9, 1, 0.78, 0.43, 0.14, 0.04], [0.12, 0.2, 0.1]),
    weekend: profile([0.18, 0.33, 0.56, 0.74, 0.9, 0.95, 0.8, 0.52, 0.24], [0, 0.04, 0.13]),
  },
  mornings: {
    weekday: { nights: 18, first_on: "05:31:00" },
    weekend: { nights: 17, first_on: "07:47:00" },
  },
  weekday: {
    nights: 21,
    rooms: ["Bedroom 1", "Bedroom 2", "Hall", "Kitchen", "Living room", "Office", "Suite", "Suite bathroom"],
    atypical_nights: ["2026-11-18"],
  },
  weekend: {
    nights: 12,
    rooms: ["Bedroom 1", "Bedroom 2", "Hall", "Kitchen", "Living room", "Suite", "Suite bathroom"],
    atypical_nights: ["2026-11-27", "2026-12-12"],
  },
});
const morning = new Date(night);
morning.setDate(morning.getDate() + 1);
const morningAt = (hours, minutes) => {
  const time = new Date(morning);
  time.setHours(hours, minutes, 0, 0);
  return iso(time.getTime());
};
set("context", "modified", {
  options: ["normal", "modified"],
  night_type: params.get("night") || "weekday",
  night_type_source: "workday",
  weather_condition: params.get("weather") || "cloudy",
  bad_weather: params.get("weather") === "rainy",
  boost_applied: params.get("weather") === "rainy",
  boost_skipped: null,
  evening_start_reason: "darkness",
  morning_window: params.get("morning") === "0" ? null : { start: morningAt(5, 30), end: morningAt(7, 30), rule: "learned" },
});
const reactions = Number(params.get("reactions")) || 0;
set(
  "last_deterrence",
  reactions ? iso(at("21:52")) : "unknown",
  reactions
    ? { trigger: "binary_sensor.garden_motion", facade: "rear", lights: ["light.kitchen"], reactions_tonight: reactions, active: false }
    : { trigger: null, facade: null, lights: [], reactions_tonight: 0, active: false },
);
set("last_action", data.running ? "turn_on: light.bedroom_1" : "unknown", {});
set("learning_days", params.get("learning") === "none" ? "unknown" : 39, {
  valid_days: 39,
  partial_days: 22,
  excluded_days: Number(params.get("excluded")) || 22,
  events: 8835,
  first_day: "2026-10-15",
});
set("simulation_lights", ALL_LIGHTS.length, {
  front: lightIds("front"),
  rear: lightIds("rear"),
  interior: lightIds("interior"),
});
set("learning_lights", 42, {});
set("simulating", data.running ? "on" : "off", {});
set("sequence_running", "off", { route: null, step: null });
set("learning_active", data.enabled ? "off" : "on", {
  paused_reasons: data.enabled ? ["simulation_enabled", "alarm_armed_away"] : [],
  blocked_until: null,
});
set("simulation", data.enabled ? "on" : "off", {
  owned_lights: ALL_LIGHTS.map((light) => light[0]).filter(isOn),
  activated_by: data.enabled ? "alarm" : null,
  activated_at: data.enabled ? iso(at("16:42")) : null,
});
set("late_arrival", late ? "on" : "off", {});
set("delayed_start", "on", {});
set("delayed_end", "on", {});
set("learning_paused", "off", {});
set("sequences", walksOn ? "on" : "off", {});
set("replay_by_room", "on", {});
set("keep_minimum", "on", {});
set("mode", mode, { options: ["sun", "time", "replay", "dream"] });
set("stop_behavior", "keep_if_night", { options: ["keep_on", "off_now", "off_gradual", "keep_if_night"] });
const number = (key, value, min, max, step) => set(key, value, { min, max, step: step || 1 });
number("min_lights", 2, 0, 20);
number("max_lights", 5, 0, 20);
number("min_front_lights", 2, 0, 10);
number("min_rear_lights", 1, 0, 10);
number("sequence_min_interval", 45, 5, 360, 5);
number("sequence_max_interval", 90, 5, 360, 5);
number("dream_min_days", 14, 7, 60);
number("dream_min_score", 60, 0, 100);
set("start_time", "18:30:00", {});
set("end_time", "02:00:00", {});
set("late_end_time", "04:00:00", {});
set("sequence_start_time", "00:45:00", {});
set("test_sequence", "unknown", {});
set("dream_night", "unknown", {});
set("test_deterrence", "unknown", {});

// fail=1: a state the card cannot draw, to see its error message.
if (params.get("fail") === "1") {
  Object.defineProperty(states[entities.context], "attributes", {
    get() {
      throw new Error("Demo failure");
    },
  });
}

const config = {
  entry_id: "demo",
  title: "LumaPresence",
  version: "0.12.0",
  entities,
  lights: { front: lightIds("front"), rear: lightIds("rear"), interior: lightIds("interior") },
  alarm: {
    entity_id: "alarm_control_panel.home_alarm",
    control: params.get("alarmcontrol") !== "0",
    activate_states: ["armed_away", "armed_vacation"],
  },
};

/** What the recorder holds of this night: the plan as it was played. */
function history(ids, start, end) {
  const answer = {};
  const played = data.plan ? PLAN : [];
  for (const id of ids) {
    const rows = [{ s: "off", lu: start / 1000 }];
    if (id === entities.sequence_running) {
      for (const clock of WALKS) {
        if (at(clock) < end) rows.push({ s: "on", lu: at(clock) / 1000 }, { s: "off", lu: (at(clock) + 4 * MINUTE) / 1000 });
      }
    }
    for (const [light, on, off] of played) {
      if (light !== id || at(on) >= end) continue;
      rows.push({ s: "on", lu: at(on) / 1000 });
      if (at(off) < end) rows.push({ s: "off", lu: at(off) / 1000 });
    }
    answer[id] = rows;
  }
  return answer;
}

/** Every service call and every command, for the smoke test. */
export const calls = [];
window.__calls = calls;
window.__commands = [];
let cards = [];
export function setCards(list) {
  cards = list;
}

function replace(id, state, attributes) {
  const previous = states[id];
  states[id] = {
    entity_id: id,
    state: String(state),
    attributes: { ...(previous ? previous.attributes : {}), ...(attributes || {}) },
  };
}

/** Hand the cards a new `hass`, like Home Assistant does on every change. */
function push() {
  hass = { ...hass, states: { ...states } };
  window.__hass = hass;
  for (const card of cards) card.hass = hass;
}
window.__push = push;
window.__set = (id, state, attributes) => {
  replace(id, state, attributes);
  push();
};

// What the integration does with the calls of the card; ?react=0 leaves the
// states alone, ?failcalls=1 refuses every call and ?delay= makes them slow.
const react = params.get("react") !== "0";
const refuse = params.get("failcalls") === "1";
const delay = Number(params.get("delay")) || 0;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function simulate(on) {
  replace(entities.simulation, on ? "on" : "off", { activated_by: on ? "manual" : null });
  const inside = at("18:30") <= now && now < nextEnd;
  replace(entities.status, on ? (inside ? "simulating" : "waiting") : "idle");
  replace(entities.simulating, on && inside ? "on" : "off");
  replace(entities.next_event, on ? iso(inside ? nextEnd : at("18:30")) : "unknown", {
    kind: on ? (inside ? "end" : "start") : null,
  });
  if (!on) for (const [id] of ALL_LIGHTS) replace(id, "off");
}

export let hass = {
  states: { ...states },
  language,
  locale: { language },
  config: { language: serverLanguage },
  themes: { darkMode: params.get("mode") !== "light" },
  user: { is_admin: params.get("admin") !== "0" },
  async callWS(message) {
    window.__commands.push(message.type);
    switch (message.type) {
      case "luma_presence/entries":
        return [{ entry_id: "demo", title: "LumaPresence" }];
      case "luma_presence/config":
        if (params.get("noentry") === "1") throw new Error("LumaPresence entry not found");
        return config;
      case "history/history_during_period":
        if (params.get("history") === "0") throw new Error("No recorder");
        return history(message.entity_ids, Date.parse(message.start_time), Date.parse(message.end_time));
      default:
        throw new Error(`Unknown command ${message.type}`);
    }
  },
  async callService(domain, service, serviceData) {
    calls.push({ domain, service, data: serviceData });
    if (delay) await sleep(delay);
    if (refuse) throw new Error("Demo refusal");
    if (!react) return;
    const id = serviceData && serviceData.entity_id;
    if (domain === "switch" && id === entities.simulation) simulate(service === "turn_on");
    else if (domain === "switch") replace(id, service === "turn_on" ? "on" : "off");
    else if (domain === "select") replace(id, serviceData.option);
    else if (domain === "number") replace(id, serviceData.value);
    else if (domain === "time") replace(id, serviceData.time);
    else if (domain === "button" && id === entities.dream_night && states[entities.tonight_plan].state === "unknown") {
      replace(entities.tonight_plan, PLAN.length * 2, plan(true));
    }
    push();
  },
};
window.__hass = hass;
