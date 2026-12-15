/** Data access: the LumaPresence config of an entry, states and history. */

import type { EntryInfo, HassEntity, HomeAssistant, LumaConfig, Span } from "./types";

const UNUSABLE = new Set(["unknown", "unavailable", "", "none"]);

export function fetchEntries(hass: HomeAssistant): Promise<EntryInfo[]> {
  return hass.callWS<EntryInfo[]>({ type: "luma_presence/entries" });
}

export function fetchConfig(hass: HomeAssistant, entryId?: string): Promise<LumaConfig> {
  const message: Record<string, unknown> = { type: "luma_presence/config" };
  if (entryId) message.entry_id = entryId;
  return hass.callWS<LumaConfig>(message);
}

/**
 * When each entity was on since `start` (ms), from the recorder of Home
 * Assistant. A span still open ends at `now`.
 */
export function fetchOnSpans(
  hass: HomeAssistant,
  entityIds: string[],
  start: number,
  now: number,
): Promise<Record<string, Span[]>> {
  if (!entityIds.length) return Promise.resolve({});
  return hass
    .callWS<Record<string, Array<Record<string, unknown>>>>({
      type: "history/history_during_period",
      start_time: new Date(start).toISOString(),
      end_time: new Date(now).toISOString(),
      entity_ids: entityIds,
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: false,
    })
    .then((history) => {
      const spans: Record<string, Span[]> = {};
      for (const id of entityIds) {
        const rows = (history && history[id]) || [];
        const list: Span[] = [];
        let since: number | null = null;
        for (const row of rows) {
          const state = (row.s ?? row.state) as string | undefined;
          const stamp = row.lu ?? row.lc ?? row.last_changed ?? row.last_updated;
          const time =
            typeof stamp === "number" ? stamp * 1000 : typeof stamp === "string" ? Date.parse(stamp) : NaN;
          if (!Number.isFinite(time)) continue;
          const at = Math.max(time, start);
          if (state === "on") {
            if (since === null) since = at;
          } else if (since !== null) {
            if (at > since) list.push([since, at]);
            since = null;
          }
        }
        if (since !== null && now > since) list.push([since, now]);
        spans[id] = list;
      }
      return spans;
    });
}

/** State object of an entity, undefined when it does not exist or is not usable. */
export function usable(
  hass: HomeAssistant | undefined,
  entityId: string | null | undefined,
): HassEntity | undefined {
  if (!hass || !entityId) return undefined;
  const state = hass.states[entityId];
  if (!state || UNUSABLE.has(state.state)) return undefined;
  return state;
}

/** A finite number, or null. */
export function finite(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** Milliseconds of an ISO time, or null. */
export function instant(value: unknown): number | null {
  if (typeof value !== "string" || !value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

/** Minutes since midnight of `HH:MM` or `HH:MM:SS`, or null. */
export function clockMinutes(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return null;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return minutes >= 0 && minutes < 1440 ? minutes : null;
}

/** Local minutes since midnight of an instant (ms). */
export function minutesOf(time: number): number {
  const date = new Date(time);
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}
