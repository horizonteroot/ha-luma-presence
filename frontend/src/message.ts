/** The night in plain words, put together from the states only. */

import { clockText, hm, label, num, t } from "./i18n";
import type { Snapshot } from "./model";

/** The alarm modes that arm the simulation, as a text key ending. */
export function armingModes(snap: Snapshot): "away" | "vacation" | "both" | "any" | null {
  if (!snap.alarm.control || !snap.alarm.id) return null;
  const away = snap.alarm.states.indexOf("armed_away") >= 0;
  const vacation = snap.alarm.states.indexOf("armed_vacation") >= 0;
  if (away && vacation) return "both";
  if (away) return "away";
  if (vacation) return "vacation";
  return "any";
}

export function modeText(lang: string, mode: string | null): string {
  return mode === null ? "—" : label(lang, `mode_${mode}`, mode);
}

/** Sentences about tonight; empty when there is nothing to say. */
export function nightMessage(lang: string, snap: Snapshot): string[] {
  const lines: string[] = [];
  const { status, window, realism, model, sequences } = snap;
  if (status === "idle") {
    const modes = armingModes(snap);
    lines.push(
      modes && snap.enabled !== true
        ? t(lang, "msg_idle_alarm", { modes: t(lang, `msg_modes_${modes}` as "msg_modes_away") })
        : t(lang, "msg_idle"),
    );
  } else if (status === "waiting") {
    lines.push(
      snap.nextEvent && snap.nextEvent.kind === "start"
        ? t(lang, "msg_waiting", { time: clockText(snap.nextEvent.time) })
        : t(lang, "msg_waiting_plain"),
    );
  } else if (status === "simulating") {
    lines.push(
      t(lang, "msg_simulating", {
        mode: modeText(lang, snap.mode),
        on: snap.lightsOn,
        total: snap.lights.length,
      }),
    );
  } else if (status === "stopping") {
    lines.push(t(lang, "msg_stopping"));
  }

  const end = window.late && window.lateEnd !== null ? window.lateEnd : window.end;
  if (snap.nightType && window.start !== null && end !== null) {
    lines.push(
      t(lang, window.late ? "msg_window_late" : "msg_window", {
        night: t(lang, `msg_night_${snap.nightType}` as "msg_night_weekday"),
        start: hm(window.start),
        end: hm(end),
      }),
    );
  }

  if (snap.mode === "dream" && realism.score !== null) {
    const score = num(lang, realism.score, 1);
    if (realism.reason === "low_score" && realism.min !== null) {
      lines.push(t(lang, "msg_realism_low", { score, minimum: num(lang, realism.min) }));
    } else if (realism.reason === "best_candidate" && realism.candidates) {
      lines.push(t(lang, "msg_realism", { score, count: realism.candidates }));
    } else {
      lines.push(t(lang, "msg_realism_plain", { score }));
    }
  }
  if (
    (snap.mode === "dream" || status === "idle") &&
    model.nights !== null &&
    model.weekday !== null &&
    model.weekend !== null
  ) {
    lines.push(
      t(lang, "msg_model", {
        nights: num(lang, model.nights),
        weekday: num(lang, model.weekday),
        weekend: num(lang, model.weekend),
      }),
    );
  }
  if (snap.badWeather && status !== "idle") lines.push(t(lang, "msg_weather"));

  if (sequences.running) lines.push(t(lang, "msg_walk_running"));
  else if (sequences.enabled && sequences.next !== null) {
    lines.push(t(lang, "msg_walk_next", { time: clockText(sequences.next) }));
  } else if (sequences.enabled && sequences.start !== null) {
    lines.push(t(lang, "msg_walk_from", { time: hm(sequences.start) }));
  }
  if (snap.morning && status !== "idle") {
    lines.push(t(lang, "msg_morning", { time: hm(snap.morning.start) }));
  }
  return lines;
}
