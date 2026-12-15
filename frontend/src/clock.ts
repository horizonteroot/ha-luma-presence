/** The 24-hour clock of the night: windows, walks, lights and the hand. */

import { html, svg, type TemplateResult } from "lit";

import { AXIS_START, type Snapshot } from "./model";

const SIZE = 240;
const CENTRE = SIZE / 2;
const RING = 88;
const INNER = 72;

function point(radius: number, minutes: number): [number, number] {
  const angle = (minutes / 1440) * 2 * Math.PI;
  return [CENTRE + radius * Math.sin(angle), CENTRE - radius * Math.cos(angle)];
}

/** Arc of a ring from one time of day to another, clockwise (minutes). */
export function arc(radius: number, from: number, to: number): string {
  const span = (((to - from) % 1440) + 1440) % 1440;
  if (span <= 0) return "";
  const [x1, y1] = point(radius, from);
  // A full turn cannot be drawn as one arc.
  const [x2, y2] = point(radius, from + Math.min(span, 1439.5));
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${radius} ${radius} 0 ${span > 720 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export interface ClockTexts {
  label: string;
  status: string;
  time: string;
  lights: string;
}

/** The clock, with midnight on top. The texts of its centre are given. */
export function renderClock(snap: Snapshot, texts: ClockTexts): TemplateResult {
  const { window, morning, sequences } = snap;
  const hasWindow = window.start !== null && window.end !== null;
  const dots: number[] = sequences.past.map((minute) => minute + AXIS_START);
  if (sequences.enabled && sequences.next !== null) {
    const date = new Date(sequences.next);
    dots.push(date.getHours() * 60 + date.getMinutes());
  }
  const [hx, hy] = point(RING + 9, snap.clock);
  const [bx, by] = point(INNER - 14, snap.clock);
  return html`<svg class="clock" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label=${texts.label}>
    <circle class="track" cx=${CENTRE} cy=${CENTRE} r=${RING}></circle>
    <circle class="track inner" cx=${CENTRE} cy=${CENTRE} r=${INNER}></circle>
    ${[0, 3, 6, 9, 12, 15, 18, 21].map((hour) => {
      const [x1, y1] = point(RING + 7, hour * 60);
      const [x2, y2] = point(RING + (hour % 6 ? 10 : 12), hour * 60);
      return svg`<path class="tick" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"></path>`;
    })}
    ${[0, 6, 12, 18].map((hour) => {
      const [x, y] = point(RING + 21, hour * 60);
      return svg`<text class="hour" x=${x.toFixed(1)} y=${(y + 3.5).toFixed(1)}>${String(hour).padStart(2, "0")}</text>`;
    })}
    ${hasWindow && window.lateEnd !== null
      ? svg`<path class="late ${window.late ? "active" : ""}" d=${arc(RING, window.end!, window.lateEnd)}></path>`
      : null}
    ${hasWindow ? svg`<path class="window-arc" d=${arc(RING, window.start!, window.end!)}></path>` : null}
    ${morning ? svg`<path class="morning-arc" d=${arc(RING, morning.start, morning.end)}></path>` : null}
    ${snap.lit.map(
      (bar) =>
        svg`<path class="lit-arc" d=${arc(INNER, bar.start + AXIS_START, bar.end + AXIS_START)}></path>`,
    )}
    ${dots.map((minute) => {
      const [x, y] = point(RING, minute);
      return svg`<circle class="walk" cx=${x.toFixed(1)} cy=${y.toFixed(1)} r="4"></circle>`;
    })}
    <path class="hand" d="M${bx.toFixed(1)} ${by.toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}"></path>
    <circle class="hand-tip" cx=${hx.toFixed(1)} cy=${hy.toFixed(1)} r="3.5"></circle>
    <text class="centre-status" x=${CENTRE} y=${CENTRE - 22}>${texts.status}</text>
    <text class="centre-time" x=${CENTRE} y=${CENTRE + 9}>${texts.time}</text>
    <text class="centre-lights" x=${CENTRE} y=${CENTRE + 30}>${texts.lights}</text>
  </svg>`;
}
