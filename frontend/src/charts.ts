/** Gauges, the timeline of the night and the heat map of the model. */

import { html, svg, type TemplateResult } from "lit";

import { clamp } from "./data";
import { AXIS_MINUTES, AXIS_START, axisMinutes, type Bar, type Snapshot } from "./model";

// ----------------------------------------------------------------------
// Realism: half gauge and full ring
// ----------------------------------------------------------------------
const GAUGE_WIDTH = 200;
const GAUGE_RADIUS = 84;
const GAUGE_Y = 100;

function gaugePoint(share: number, radius: number): [number, number] {
  const angle = Math.PI * (1 - clamp(share, 0, 1));
  return [GAUGE_WIDTH / 2 + radius * Math.cos(angle), GAUGE_Y - radius * Math.sin(angle)];
}

function gaugeArc(share: number): string {
  const [x1, y1] = gaugePoint(0, GAUGE_RADIUS);
  const [x2, y2] = gaugePoint(share, GAUGE_RADIUS);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${GAUGE_RADIUS} ${GAUGE_RADIUS} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/** Half circle from 0 to 100 with the mark of the minimum. */
export function renderGauge(
  score: number | null,
  minimum: number | null,
  label: string,
): TemplateResult {
  const mark = minimum === null ? null : [gaugePoint(minimum / 100, GAUGE_RADIUS - 11), gaugePoint(minimum / 100, GAUGE_RADIUS + 11)];
  return html`<svg class="gauge" viewBox="0 0 ${GAUGE_WIDTH} 112" role="img" aria-label=${label}>
    <path class="track" d=${gaugeArc(1)}></path>
    ${score !== null && score > 0
      ? svg`<path class="value ${minimum !== null && score < minimum ? "low" : ""}" d=${gaugeArc(score / 100)}></path>`
      : null}
    ${mark
      ? svg`<path class="mark" d="M${mark[0][0].toFixed(1)} ${mark[0][1].toFixed(1)}L${mark[1][0].toFixed(1)} ${mark[1][1].toFixed(1)}"></path>`
      : null}
  </svg>`;
}

const RING_SIZE = 160;
const RING_RADIUS = 66;

/** Full ring from 0 to 100, starting on top, with the mark of the minimum. */
export function renderRing(
  score: number | null,
  minimum: number | null,
  label: string,
): TemplateResult {
  const centre = RING_SIZE / 2;
  const length = 2 * Math.PI * RING_RADIUS;
  const share = score === null ? 0 : clamp(score / 100, 0, 1);
  const angle = minimum === null ? 0 : (clamp(minimum, 0, 100) / 100) * 2 * Math.PI;
  const at = (radius: number): string =>
    `${(centre + radius * Math.sin(angle)).toFixed(1)} ${(centre - radius * Math.cos(angle)).toFixed(1)}`;
  return html`<svg class="ring" viewBox="0 0 ${RING_SIZE} ${RING_SIZE}" role="img" aria-label=${label}>
    <circle class="track" cx=${centre} cy=${centre} r=${RING_RADIUS}></circle>
    ${share > 0
      ? svg`<circle
          class="value ${minimum !== null && score !== null && score < minimum ? "low" : ""}"
          cx=${centre}
          cy=${centre}
          r=${RING_RADIUS}
          stroke-dasharray="${(length * share).toFixed(1)} ${length.toFixed(1)}"
          transform="rotate(-90 ${centre} ${centre})"
        ></circle>`
      : null}
    ${minimum === null
      ? null
      : svg`<path class="mark" d="M${at(RING_RADIUS - 11)}L${at(RING_RADIUS + 11)}"></path>`}
  </svg>`;
}

// ----------------------------------------------------------------------
// Timeline of the night, 16:00 to 08:00
// ----------------------------------------------------------------------
const TIMELINE_WIDTH = 640;
const LEFT = 8;
const RIGHT = 8;
const TOP = 6;
const LANE = 11;
const LANE_GAP = 5;
const MAX_LANES = 8;
const INNER_WIDTH = TIMELINE_WIDTH - LEFT - RIGHT;

const x = (minute: number): number => LEFT + (clamp(minute, 0, AXIS_MINUTES) / AXIS_MINUTES) * INNER_WIDTH;

/** [from, to] on the axis of a span between two times of day, or null when it is off the axis. */
function axisSpan(from: number, to: number): [number, number] | null {
  const start = axisMinutes(from);
  let end = axisMinutes(to);
  if (start >= AXIS_MINUTES) return null;
  if (end <= start) end = AXIS_MINUTES;
  return [start, Math.min(end, AXIS_MINUTES)];
}

export function renderTimeline(snap: Snapshot, label: string): TemplateResult {
  // One lane per light or room: what was on this night, and what the plan holds.
  const order: string[] = [];
  const lane = (bar: Bar): number => {
    let index = order.indexOf(bar.target);
    if (index < 0) {
      order.push(bar.target);
      index = order.length - 1;
    }
    return index;
  };
  for (const light of snap.lights) if (snap.lit.some((bar) => bar.target === light.id)) order.push(light.id);
  const planned = snap.plan ? snap.plan.bars : [];
  const now = snap.status === null ? null : axisMinutes(snap.clock);
  const onAxis = now !== null && now <= AXIS_MINUTES;
  const drawn: Array<{ bar: Bar; row: number; plan: boolean }> = [];
  for (const bar of snap.lit) drawn.push({ bar, row: lane(bar), plan: false });
  for (const bar of planned) {
    // What already happened is drawn from the history: the plan adds the rest.
    const start = onAxis && !snap.plan!.preview && snap.lit.length ? Math.max(bar.start, now!) : bar.start;
    if (bar.end > start) drawn.push({ bar: { ...bar, start }, row: lane(bar), plan: true });
  }
  const lanes = clamp(order.length, 3, MAX_LANES);
  const lanesHeight = lanes * LANE + (lanes - 1) * LANE_GAP;
  const walksY = TOP + lanesHeight + 12;
  const axisY = walksY + 10;
  const height = axisY + 16;
  const { window, morning, sequences } = snap;
  const main = window.start !== null && window.end !== null ? axisSpan(window.start, window.end) : null;
  const late =
    window.end !== null && window.lateEnd !== null ? axisSpan(window.end, window.lateEnd) : null;
  const dawn = morning ? axisSpan(morning.start, morning.end) : null;
  const walks = sequences.past.slice();
  if (sequences.enabled && sequences.next !== null) {
    const date = new Date(sequences.next);
    walks.push(axisMinutes(date.getHours() * 60 + date.getMinutes()));
  }
  const band = (span: [number, number], name: string): TemplateResult =>
    svg`<rect class=${name} x=${x(span[0]).toFixed(1)} y=${TOP - 4} width=${Math.max(x(span[1]) - x(span[0]), 1).toFixed(1)} height=${lanesHeight + 8} rx="6"></rect>`;
  return html`<svg class="timeline" viewBox="0 0 ${TIMELINE_WIDTH} ${height}" role="img" aria-label=${label}>
    ${main ? band(main, "band window") : null}
    ${late ? band(late, `band late ${window.late ? "active" : ""}`) : null}
    ${dawn ? band(dawn, "band morning") : null}
    ${[...Array(lanes).keys()].map(
      (row) =>
        svg`<rect class="lane" x=${LEFT} y=${TOP + row * (LANE + LANE_GAP)} width=${INNER_WIDTH} height=${LANE} rx="5.5"></rect>`,
    )}
    ${drawn
      .filter((item) => item.row < MAX_LANES)
      .map(
        ({ bar, row, plan }) => svg`<rect
          class="bar ${plan ? "plan" : ""}"
          x=${x(bar.start).toFixed(1)}
          y=${TOP + row * (LANE + LANE_GAP)}
          width=${Math.max(x(bar.end) - x(bar.start), 3).toFixed(1)}
          height=${LANE}
          rx="5.5"
        ><title>${bar.name}</title></rect>`,
      )}
    ${walks
      .filter((minute) => minute >= 0 && minute <= AXIS_MINUTES)
      .map((minute) => svg`<circle class="walk" cx=${x(minute).toFixed(1)} cy=${walksY} r="4"></circle>`)}
    ${[0, 2, 4, 6, 8, 10, 12, 14, 16].map((offset) => {
      const hour = ((AXIS_START / 60 + offset) % 24).toString().padStart(2, "0");
      const anchor = offset === 0 ? "start" : offset === 16 ? "end" : "middle";
      return svg`<text class="hour" x=${x(offset * 60).toFixed(1)} y=${axisY + 12} text-anchor=${anchor}>${hour}</text>`;
    })}
    ${onAxis
      ? svg`<g class="needle">
          <path d="M${x(now!).toFixed(1)} ${TOP - 6}V${walksY + 6}"></path>
          <circle cx=${x(now!).toFixed(1)} cy=${TOP - 6} r="3.5"></circle>
        </g>`
      : null}
  </svg>`;
}

// ----------------------------------------------------------------------
// Rhythm: light per hour, 17:00 to 02:00
// ----------------------------------------------------------------------
export const RHYTHM_HOURS = [17, 18, 19, 20, 21, 22, 23, 0, 1];

/** Opacity of a cell of the heat map: never invisible, so the grid reads. */
export function heat(value: number): string {
  return (0.08 + 0.92 * clamp(value, 0, 1)).toFixed(2);
}
