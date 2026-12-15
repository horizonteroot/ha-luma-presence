/** The night scene: sky, moon, stars and a generic house whose windows are the lights. */

import { html, svg, type TemplateResult } from "lit";

import type { Light } from "./model";

export const SCENE_WIDTH = 400;
export const SCENE_HEIGHT = 196;

const WINDOW_WIDTH = 24;
const WINDOW_HEIGHT = 26;
const UPPER = 100;
const LOWER = 140;
/** Window places of the facade, in the order they are taken. */
const SLOTS: Array<[x: number, y: number]> = [
  [158, UPPER],
  [218, UPPER],
  [126, LOWER],
  [250, LOWER],
  [126, UPPER],
  [250, UPPER],
  [158, LOWER],
  [218, LOWER],
];
/** Skylights of the roof, from the middle outwards. */
const SKYLIGHTS: Array<[x: number, y: number]> = [
  [176, 70],
  [212, 70],
  [150, 78],
  [238, 78],
];
/** Light pools of the back garden, alternating sides. */
const POOLS: number[] = [72, 328, 40, 360, 96, 304];
const STARS: Array<[x: number, y: number, r: number]> = [
  [22, 20, 1.1], [58, 46, 0.8], [84, 14, 1.3], [118, 34, 0.9], [146, 12, 1], [38, 78, 0.8],
  [96, 66, 1], [232, 18, 0.9], [262, 40, 1.2], [290, 14, 0.8], [372, 20, 1], [386, 62, 0.9],
  [352, 84, 0.8], [16, 112, 0.9], [66, 104, 0.7], [310, 70, 0.7], [278, 62, 0.8], [196, 22, 0.7],
];

export interface SceneOptions {
  front: Light[];
  rear: Light[];
  interior: Light[];
  open: (entityId: string) => void;
}

function pane(light: Light, x: number, y: number, open: (id: string) => void): TemplateResult {
  return svg`<g class="window ${light.on ? "lit" : ""}" @click=${() => open(light.id)}>
    <title>${light.name}</title>
    ${light.on
      ? svg`<rect class="halo" x=${x - 7} y=${y - 7} width=${WINDOW_WIDTH + 14} height=${WINDOW_HEIGHT + 14} rx="8"></rect>`
      : null}
    <rect class="glass" x=${x} y=${y} width=${WINDOW_WIDTH} height=${WINDOW_HEIGHT} rx="3"></rect>
    <path class="bars" d="M${x + WINDOW_WIDTH / 2} ${y}v${WINDOW_HEIGHT}M${x} ${y + WINDOW_HEIGHT / 2}h${WINDOW_WIDTH}"></path>
  </g>`;
}

/** The scene; decorative for a screen reader, which gets the figures next to it. */
export function renderScene(options: SceneOptions): TemplateResult {
  const { front, rear, interior, open } = options;
  const rearOn = rear.filter((light) => light.on).length;
  const interiorOn = interior.filter((light) => light.on).length;
  const rearShare = rear.length ? rearOn / rear.length : 0;
  const interiorShare = interior.length ? interiorOn / interior.length : 0;
  return html`<svg class="scene" viewBox="0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="lp-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffcc6b" stop-opacity="0.75"></stop>
        <stop offset="60%" stop-color="#f5b84a" stop-opacity="0.18"></stop>
        <stop offset="100%" stop-color="#f5b84a" stop-opacity="0"></stop>
      </radialGradient>
      <linearGradient id="lp-pane" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffe2a3"></stop>
        <stop offset="100%" stop-color="#ffcc6b"></stop>
      </linearGradient>
      <filter id="lp-blur" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="5"></feGaussianBlur>
      </filter>
    </defs>
    <g class="stars">
      ${STARS.map(
        ([x, y, r], index) =>
          svg`<circle class="star s${index % 3}" cx=${x} cy=${y} r=${r}></circle>`,
      )}
    </g>
    <g class="moon">
      <circle class="moon-halo" cx="338" cy="42" r="26"></circle>
      <path d="M346 24a19 19 0 1 0 12 30a15 15 0 0 1-12-30z"></path>
    </g>
    <!-- Rear lights: a glow behind the house and pools of light in the garden. -->
    <ellipse class="rear-glow" cx="200" cy="112" rx="170" ry="74" fill="url(#lp-glow)" opacity=${(rearShare * 0.9).toFixed(2)}></ellipse>
    ${rear.slice(0, POOLS.length).map(
      (light, index) => svg`<g class="pool ${light.on ? "lit" : ""}" @click=${() => open(light.id)}>
        <title>${light.name}</title>
        <ellipse class="spill" cx=${POOLS[index]} cy="172" rx="22" ry="7"></ellipse>
        <path class="post" d="M${POOLS[index]} 172v-16"></path>
        <circle class="lamp" cx=${POOLS[index]} cy="154" r="4.2"></circle>
      </g>`,
    )}
    <path class="hill" d="M0 168q60-16 120-4t120 2 160-6v36H0z"></path>
    <rect class="ground" x="0" y="172" width=${SCENE_WIDTH} height="24"></rect>
    <!-- The house. -->
    <rect class="chimney" x="246" y="50" width="16" height="30"></rect>
    <path class="roof" d="M96 96 200 40l104 56z"></path>
    <rect class="wall" x="112" y="92" width="176" height="82"></rect>
    <path class="eaves" d="M96 96h208"></path>
    <!-- Interior lights: skylights and the glass of the door. -->
    ${interior.slice(0, SKYLIGHTS.length).map(
      (light, index) => svg`<g class="skylight ${light.on ? "lit" : ""}" @click=${() => open(light.id)}>
        <title>${light.name}</title>
        ${light.on
          ? svg`<rect class="halo" x=${SKYLIGHTS[index][0] - 6} y=${SKYLIGHTS[index][1] - 6} width="26" height="20" rx="6"></rect>`
          : null}
        <rect class="glass" x=${SKYLIGHTS[index][0]} y=${SKYLIGHTS[index][1]} width="14" height="9" rx="2"></rect>
      </g>`,
    )}
    <ellipse class="door-glow" cx="200" cy="176" rx="34" ry="8" fill="url(#lp-glow)" opacity=${(interiorShare * 0.9).toFixed(2)}></ellipse>
    <rect class="door" x="189" y="142" width="22" height="32" rx="2"></rect>
    <rect class="door-glass ${interiorOn ? "lit" : ""}" x="193" y="146" width="14" height="9" rx="1.5"></rect>
    <circle class="knob" cx="206.500" cy="160" r="1.2"></circle>
    ${front.slice(0, SLOTS.length).map((light, index) => pane(light, SLOTS[index][0], SLOTS[index][1], open))}
    <path class="step" d="M182 174h36"></path>
  </svg>`;
}
