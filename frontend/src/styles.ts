/** Look of the card: a night of its own by default, or the Home Assistant theme. */

import { css } from "lit";

// Written for old WebViews too (Chromium 80): no `inset`, no `aspect-ratio`,
// no `gap` in flex containers (grids and margins instead), no `color-mix()`.
export const cardStyles = css`
  :host {
    display: block;
    --lp-bg: linear-gradient(170deg, #0f1b30 0%, #0a1322 100%);
    --lp-border: #1d2d45;
    --lp-radius: 28px;
    --lp-shadow: 0 14px 36px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.04);
    --lp-block: #0d1729;
    --lp-block-border: #1d2d45;
    --lp-block-radius: 20px;
    --lp-text: #eef2f8;
    --lp-muted: #93a0b6;
    --lp-track: #243249;
    --lp-button: #16233a;
    --lp-button-border: #2a3c5a;
    --lp-amber: #f5b84a;
    --lp-amber-light: #ffd27a;
    --lp-amber-text: #f5b84a;
    --lp-amber-soft: rgba(245, 184, 74, 0.14);
    --lp-on-amber: #1c1404;
    --lp-window: #ffcc6b;
    --lp-indigo: #8b9cff;
    --lp-indigo-text: #a3b1ff;
    --lp-indigo-soft: rgba(139, 156, 255, 0.14);
    --lp-lilac: #c084fc;
    --lp-lilac-text: #cf9dfd;
    --lp-lilac-soft: rgba(192, 132, 252, 0.14);
    --lp-green: #34d399;
    --lp-green-text: #4ade9f;
    --lp-green-soft: rgba(52, 211, 153, 0.14);
    --lp-red: #f87171;
    --lp-red-text: #fca5a5;
    --lp-idle: #5b6b85;
    --lp-font: var(
      --paper-font-body1_-_font-family,
      var(--ha-font-family-body, Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)
    );
  }
  :host([theme="auto"]) {
    --lp-bg: var(--ha-card-background, var(--card-background-color, #fff));
    --lp-border: var(--ha-card-border-color, var(--divider-color, #e0e0e0));
    --lp-radius: var(--ha-card-border-radius, 12px);
    --lp-shadow: var(--ha-card-box-shadow, none);
    --lp-block: rgba(127, 127, 127, 0.08);
    --lp-block-border: rgba(127, 127, 127, 0.16);
    --lp-block-radius: 16px;
    --lp-text: var(--primary-text-color, #e8edf5);
    --lp-muted: var(--secondary-text-color, #9aa4b5);
    --lp-track: rgba(127, 127, 127, 0.24);
    --lp-button: rgba(127, 127, 127, 0.12);
    --lp-button-border: rgba(127, 127, 127, 0.3);
    --lp-idle: rgba(127, 127, 127, 0.7);
  }
  /* A light theme needs darker accents to stay readable (4.5:1 on white). */
  :host([theme="auto"][scheme="light"]) {
    --lp-text: var(--primary-text-color, #1c2733);
    --lp-muted: var(--secondary-text-color, #55616f);
    --lp-amber: #e09a17;
    --lp-window: #eda825;
    --lp-amber-text: #8a5200;
    --lp-amber-soft: rgba(224, 154, 23, 0.16);
    --lp-indigo: #5b6ee8;
    --lp-indigo-text: #3d4fc4;
    --lp-indigo-soft: rgba(91, 110, 232, 0.13);
    --lp-lilac: #a855f7;
    --lp-lilac-text: #7e30cf;
    --lp-lilac-soft: rgba(168, 85, 247, 0.13);
    --lp-green: #10a877;
    --lp-green-text: #0a7250;
    --lp-green-soft: rgba(16, 168, 119, 0.14);
    --lp-red: #dc2626;
    --lp-red-text: #b91c1c;
  }
  ha-card {
    display: block;
    position: relative;
    overflow: hidden;
    box-sizing: border-box;
    height: 100%;
    padding: 18px;
    color: var(--lp-text);
    background: var(--lp-bg);
    border: 1px solid var(--lp-border);
    border-radius: var(--lp-radius);
    box-shadow: var(--lp-shadow);
    font-family: var(--lp-font);
    font-size: 14px;
    line-height: 1.35;
    -webkit-font-smoothing: antialiased;
  }
  :host(.lp-narrow) ha-card {
    padding: 14px;
  }
  * {
    box-sizing: border-box;
  }
  button,
  select,
  input {
    font: inherit;
    color: inherit;
  }
  button {
    background: none;
    border: 0;
    padding: 0;
    margin: 0;
    cursor: pointer;
    text-align: inherit;
    -webkit-tap-highlight-color: transparent;
  }
  button:disabled,
  input:disabled,
  select:disabled {
    cursor: default;
    opacity: 0.55;
  }
  [role="button"] {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  button:focus-visible,
  input:focus-visible,
  select:focus-visible,
  [role="button"]:focus-visible {
    outline: 2px solid var(--lp-amber);
    outline-offset: 2px;
  }
  p {
    margin: 0;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .stack {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .notice {
    padding: 28px 12px;
    text-align: center;
    color: var(--lp-muted);
  }
  .notice b {
    display: block;
    color: var(--lp-text);
    margin-bottom: 4px;
  }
  .notice code {
    display: block;
    margin-top: 8px;
    font-size: 12px;
    white-space: pre-wrap;
    word-break: break-word;
    color: var(--lp-red-text);
  }

  /* Header */
  .header {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    min-height: 34px;
  }
  .logo {
    width: 32px;
    height: 32px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    color: var(--lp-amber);
    background: var(--lp-amber-soft);
  }
  .logo svg {
    width: 18px;
    height: 18px;
  }
  .logo.idle,
  .logo.unknown {
    color: var(--lp-muted);
    background: var(--lp-block);
  }
  .name {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }
  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--lp-idle);
    flex: none;
  }
  .dot.waiting {
    background: var(--lp-indigo);
  }
  .dot.simulating {
    background: var(--lp-amber);
    box-shadow: 0 0 0 4px var(--lp-amber-soft);
  }
  .dot.stopping {
    background: var(--lp-lilac);
  }
  .pill {
    display: inline-block;
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    color: var(--lp-muted);
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
  }
  .pill.small {
    padding: 3px 9px;
    font-size: 11px;
  }
  .pill.status {
    color: var(--lp-text);
  }
  .pill.status .dot {
    margin-right: 7px;
    vertical-align: 1px;
  }
  .pill.status.simulating,
  .pill.amber {
    color: var(--lp-amber-text);
    background: var(--lp-amber-soft);
    border-color: transparent;
  }
  .pill.weekday {
    color: var(--lp-indigo-text);
    background: var(--lp-indigo-soft);
    border-color: transparent;
  }
  .pill.weekend {
    color: var(--lp-lilac-text);
    background: var(--lp-lilac-soft);
    border-color: transparent;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    margin: -3px;
  }
  .pills > * {
    margin: 3px;
  }
  .modes {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 3px;
    padding: 3px;
    border-radius: 999px;
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
  }
  .mode {
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    text-align: center;
    white-space: nowrap;
    color: var(--lp-muted);
  }
  .mode.active {
    color: var(--lp-on-amber);
    background: var(--lp-amber);
  }
  /* The mode buttons take a row of their own unless the card is wide. */
  .header.with-modes .modes {
    grid-column: 1 / -1;
  }
  .header.with-modes .mode {
    padding: 7px 6px;
  }
  :host(.lp-wide) .header.with-modes .modes {
    grid-column: auto;
  }
  :host(.lp-wide) .header.with-modes .mode {
    padding: 5px 14px;
  }

  /* Blocks */
  .block,
  .tile {
    position: relative;
    display: block;
    padding: 14px 16px;
    border-radius: var(--lp-block-radius);
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
    min-width: 0;
  }
  .label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--lp-muted);
  }
  .tag {
    font-style: normal;
    letter-spacing: 0.04em;
    padding: 2px 8px;
    border-radius: 999px;
    color: var(--lp-indigo-text);
    background: var(--lp-indigo-soft);
  }
  .none {
    color: var(--lp-muted);
  }
  .grid {
    display: grid;
    gap: 12px;
  }
  .grid.two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .grid.three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  :host(.lp-narrow) .grid.three {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  :host(.lp-narrow) .grid.three > :last-child {
    grid-column: 1 / -1;
  }
  .figure {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    line-height: 1.05;
  }
  .figure b {
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin-right: 6px;
  }
  .figure span {
    font-size: 13px;
    color: var(--lp-muted);
  }
  .sub {
    display: block;
    margin-top: 6px;
    font-size: 12.5px;
    color: var(--lp-muted);
  }
  .sub:empty {
    display: none;
  }
  .sub.dim {
    margin-top: 2px;
    font-size: 12px;
  }
  .sub.centre {
    text-align: center;
  }
  .sub.link {
    text-decoration: underline;
    text-decoration-color: var(--lp-track);
    text-underline-offset: 3px;
  }
  .split,
  .days,
  .thin {
    position: relative;
    display: flex;
    height: 8px;
    margin-top: 10px;
    border-radius: 999px;
    overflow: hidden;
    background: var(--lp-track);
  }
  .split i,
  .days i,
  .thin i {
    display: block;
    height: 100%;
  }
  .split .weekday {
    background: var(--lp-indigo);
  }
  .split .weekend {
    background: var(--lp-lilac);
  }
  .thin {
    height: 5px;
    overflow: visible;
  }
  .thin i {
    border-radius: 999px;
    background: var(--lp-amber);
  }
  .thin u {
    position: absolute;
    top: -4px;
    width: 2px;
    height: 13px;
    margin-left: -1px;
    border-radius: 1px;
    background: var(--lp-text);
  }

  /* Now: the house at night. Always a night, whatever the theme. */
  .now.facade {
    --lp-text: #eef2f8;
    --lp-muted: #a4b0c4;
    --lp-amber-text: #f5b84a;
    --lp-indigo-text: #a3b1ff;
    --lp-lilac-text: #cf9dfd;
    --lp-block: rgba(13, 23, 41, 0.6);
    --lp-block-border: rgba(147, 160, 182, 0.2);
    padding: 16px 16px 0;
    overflow: hidden;
    color: var(--lp-text);
    background: linear-gradient(180deg, #0c1a35 0%, #10233f 62%, #132845 100%);
    border-color: #1d2d45;
  }
  .now-head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 10px;
  }
  .now-head .pills {
    justify-content: flex-end;
    max-width: 210px;
  }
  .now-main {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    line-height: 1;
    border-radius: 8px;
  }
  .big {
    font-size: 44px;
    font-weight: 800;
    letter-spacing: -0.03em;
    margin-right: 8px;
  }
  .big small {
    font-size: 24px;
    font-weight: 700;
    color: var(--lp-muted);
  }
  .big.word {
    font-size: 30px;
    letter-spacing: -0.02em;
  }
  .unit {
    font-size: 15px;
    color: var(--lp-muted);
  }
  .now-sub .line {
    display: block;
  }
  .now-sub .next {
    white-space: nowrap;
  }
  .now-sub {
    margin-top: 6px;
    font-size: 13px;
    color: var(--lp-muted);
    min-height: 18px;
  }
  .scene-wrap {
    position: relative;
    margin: 4px -16px 0;
  }
  .scene {
    display: block;
    width: 100%;
    height: auto;
  }
  .now-foot {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
  }
  .stop {
    display: inline-block;
    padding: 7px 14px 7px 10px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
    color: var(--lp-text);
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
  }
  .now.facade .stop {
    color: #eef2f8;
    background: rgba(13, 23, 41, 0.7);
    border-color: rgba(147, 160, 182, 0.35);
  }
  .stop svg {
    width: 16px;
    height: 16px;
    margin-right: 5px;
    vertical-align: -3px;
    color: var(--lp-red);
  }
  .scene .star {
    fill: #dfe7f5;
    opacity: 0.75;
  }
  .scene .moon path {
    fill: #f4ecd2;
  }
  .scene .moon-halo {
    fill: #f4ecd2;
    opacity: 0.06;
  }
  .scene .hill {
    fill: #0b1629;
  }
  .scene .ground {
    fill: #091322;
  }
  .scene .wall {
    fill: #17263f;
  }
  .scene .roof {
    fill: #1f3050;
  }
  .scene .chimney {
    fill: #1a2a46;
  }
  .scene .eaves,
  .scene .step {
    fill: none;
    stroke: #2c4063;
    stroke-width: 3;
    stroke-linecap: round;
  }
  .scene .door {
    fill: #0f1b30;
    stroke: #2c4063;
    stroke-width: 1.5;
  }
  .scene .door-glass {
    fill: #0b1526;
  }
  .scene .door-glass.lit {
    fill: #ffcc6b;
  }
  .scene .knob {
    fill: #93a0b6;
  }
  .scene .window,
  .scene .skylight,
  .scene .pool {
    cursor: pointer;
  }
  .scene .glass {
    fill: #0b1526;
    stroke: #2c4063;
    stroke-width: 1.5;
  }
  .scene .bars {
    fill: none;
    stroke: #2c4063;
    stroke-width: 1.5;
  }
  .scene .lit .glass {
    fill: url(#lp-pane);
    stroke: #ffe2a3;
  }
  .scene .lit .bars {
    stroke: rgba(122, 78, 8, 0.55);
  }
  .scene .halo {
    fill: #ffcc6b;
    opacity: 0.5;
    filter: url(#lp-blur);
  }
  .scene .pool .spill {
    fill: #ffcc6b;
    opacity: 0;
  }
  .scene .pool .post {
    stroke: #2c4063;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .scene .pool .lamp {
    fill: #3a4f75;
  }
  .scene .pool.lit .spill {
    opacity: 0.45;
    filter: url(#lp-blur);
  }
  .scene .pool.lit .lamp {
    fill: #ffd27a;
  }
  @keyframes lp-twinkle {
    0%,
    100% {
      opacity: 0.75;
    }
    50% {
      opacity: 0.25;
    }
  }
  @keyframes lp-flicker {
    0%,
    100% {
      opacity: 0.5;
    }
    45% {
      opacity: 0.62;
    }
    70% {
      opacity: 0.42;
    }
  }
  .scene .star.s0 {
    animation: lp-twinkle 5s ease-in-out infinite;
  }
  .scene .star.s1 {
    animation: lp-twinkle 7s ease-in-out 1.5s infinite;
  }
  .scene .lit .halo {
    animation: lp-flicker 6s ease-in-out infinite;
  }
  :host(.lp-still) .scene .star,
  :host(.lp-still) .scene .halo {
    animation: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .scene .star,
    .scene .halo {
      animation: none;
    }
    * {
      transition: none !important;
    }
  }

  /* Clock */
  .clockface.now {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    justify-items: center;
    text-align: center;
  }
  :host(.lp-wide) .clockface.now {
    grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
    align-items: center;
    justify-items: start;
    text-align: left;
    gap: 20px;
  }
  .clock-wrap {
    width: 100%;
    max-width: 300px;
    margin: 0 auto;
    border-radius: 50%;
  }
  :host(.lp-narrow) .clock-wrap {
    max-width: 230px;
  }
  .clock-side {
    display: grid;
    gap: 8px;
    justify-items: center;
  }
  :host(.lp-wide) .clock-side {
    justify-items: start;
  }
  .clock-side .pills {
    justify-content: center;
  }
  .clock {
    display: block;
    width: 100%;
    height: auto;
  }
  .clock .track {
    fill: none;
    stroke: var(--lp-track);
    stroke-width: 10;
  }
  .clock .track.inner {
    stroke-width: 5;
    opacity: 0.55;
  }
  .clock .tick {
    stroke: var(--lp-muted);
    stroke-width: 1.5;
    stroke-linecap: round;
    opacity: 0.7;
  }
  .clock .hour {
    fill: var(--lp-muted);
    font-size: 10px;
    font-weight: 600;
    text-anchor: middle;
  }
  .clock .window-arc,
  .clock .late,
  .clock .morning-arc,
  .clock .lit-arc {
    fill: none;
    stroke-linecap: round;
  }
  .clock .window-arc {
    stroke: var(--lp-amber);
    stroke-width: 10;
  }
  .clock .late {
    stroke: var(--lp-amber);
    stroke-width: 6;
    stroke-dasharray: 2 9;
    opacity: 0.45;
  }
  .clock .late.active {
    opacity: 1;
  }
  .clock .morning-arc {
    stroke: var(--lp-green);
    stroke-width: 10;
  }
  .clock .lit-arc {
    stroke: var(--lp-window);
    stroke-width: 5;
    opacity: 0.5;
  }
  .clock .walk,
  .timeline .walk {
    fill: var(--lp-indigo);
    stroke: var(--lp-block);
    stroke-width: 1.5;
  }
  .clock .hand {
    stroke: var(--lp-text);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .clock .hand-tip {
    fill: var(--lp-text);
  }
  .clock text {
    text-anchor: middle;
    fill: var(--lp-text);
    font-family: var(--lp-font);
  }
  .clock .centre-status {
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    fill: var(--lp-muted);
  }
  .clock .centre-time {
    font-size: 34px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .clock .centre-lights {
    font-size: 12px;
    fill: var(--lp-muted);
  }
  .status-simulating .clock .centre-status {
    fill: var(--lp-amber-text);
  }

  /* Status strip */
  .strip {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
  }
  .strip-icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    color: var(--lp-muted);
    background: var(--lp-track);
  }
  .strip-icon svg {
    width: 20px;
    height: 20px;
  }
  .strip.waiting .strip-icon {
    color: var(--lp-indigo-text);
    background: var(--lp-indigo-soft);
  }
  .strip.simulating .strip-icon {
    color: var(--lp-amber-text);
    background: var(--lp-amber-soft);
  }
  .strip-text .first,
  .switch-row .first {
    display: block;
    font-weight: 600;
  }
  .strip-text .second,
  .switch-row .second {
    display: block;
    margin-top: 1px;
    font-size: 12.5px;
    color: var(--lp-muted);
  }

  /* Gauges and ring */
  .gauge-wrap,
  .ring-wrap {
    position: relative;
  }
  .gauge-wrap {
    max-width: 210px;
    margin: 0 auto;
  }
  .gauge,
  .ring {
    display: block;
    width: 100%;
    height: auto;
  }
  .gauge .track,
  .ring .track {
    fill: none;
    stroke: var(--lp-track);
    stroke-width: 12;
    stroke-linecap: round;
  }
  .gauge .value,
  .ring .value {
    fill: none;
    stroke: var(--lp-amber);
    stroke-width: 12;
    stroke-linecap: round;
  }
  .gauge .value.low,
  .ring .value.low {
    stroke: var(--lp-muted);
  }
  .gauge .mark,
  .ring .mark {
    stroke: var(--lp-text);
    stroke-width: 2.5;
    stroke-linecap: round;
  }
  .gauge-value,
  .ring-value {
    position: absolute;
    left: 0;
    right: 0;
    text-align: center;
    line-height: 1;
  }
  .gauge-value {
    bottom: 8%;
  }
  .ring-value {
    top: 50%;
    transform: translateY(-50%);
  }
  .gauge-value b,
  .ring-value b {
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .ring-value b {
    font-size: 34px;
  }
  .gauge-value span,
  .ring-value span {
    margin-left: 2px;
    font-size: 14px;
    color: var(--lp-muted);
  }
  .ringed {
    display: grid;
    grid-template-columns: minmax(0, 150px) minmax(0, 1fr);
    align-items: center;
    gap: 16px;
  }
  :host(.lp-narrow) .ringed {
    grid-template-columns: minmax(0, 116px) minmax(0, 1fr);
    gap: 12px;
  }
  .reason {
    font-size: 15px;
    font-weight: 600;
  }
  .notes {
    margin-top: 6px;
    font-size: 12.5px;
    color: var(--lp-muted);
  }

  /* Timeline */
  .timeline-wrap {
    border-radius: 10px;
  }
  .timeline {
    display: block;
    width: 100%;
    height: auto;
  }
  .timeline .lane {
    fill: var(--lp-track);
    opacity: 0.45;
  }
  .timeline .band.window {
    fill: var(--lp-amber);
    opacity: 0.1;
  }
  .timeline .band.late {
    fill: none;
    stroke: var(--lp-amber);
    stroke-width: 1.5;
    stroke-dasharray: 4 5;
    opacity: 0.5;
  }
  .timeline .band.late.active {
    fill: var(--lp-amber);
    fill-opacity: 0.12;
    opacity: 1;
  }
  .timeline .band.morning {
    fill: var(--lp-green);
    opacity: 0.22;
  }
  .timeline .bar {
    fill: var(--lp-window);
  }
  .timeline .bar.plan {
    fill: none;
    stroke: var(--lp-amber);
    stroke-width: 1.5;
    opacity: 0.8;
  }
  .timeline .hour {
    fill: var(--lp-muted);
    font-size: 15px;
    font-family: var(--lp-font);
  }
  .timeline .needle path {
    stroke: var(--lp-text);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .timeline .needle circle {
    fill: var(--lp-text);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    margin: 6px -7px -2px;
    font-size: 12px;
    color: var(--lp-muted);
  }
  .legend span {
    margin: 2px 7px;
    white-space: nowrap;
  }
  .legend b {
    color: var(--lp-text);
  }
  .legend i {
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-right: 5px;
    border-radius: 3px;
    vertical-align: -1px;
  }
  .legend .window {
    background: var(--lp-amber);
    opacity: 0.3;
  }
  .legend .late {
    border: 1.5px dashed var(--lp-amber);
  }
  .legend .lights {
    background: var(--lp-window);
  }
  .legend .planned {
    border: 1.5px solid var(--lp-amber);
  }
  .legend .walks {
    border-radius: 50%;
    background: var(--lp-indigo);
  }
  .legend .morning,
  .legend .valid,
  .days .valid {
    background: var(--lp-green);
  }
  .legend .partial,
  .days .partial {
    background: var(--lp-amber);
  }
  .legend .excluded,
  .days .excluded {
    background: var(--lp-idle);
  }
  .days {
    height: 10px;
    margin-top: 2px;
    cursor: pointer;
  }
  .days i + i {
    border-left: 2px solid var(--lp-block);
  }
  .atypical {
    margin-top: 10px;
  }
  .atypical .pills {
    margin-top: 3px;
  }

  /* Facades */
  .facade-row {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    min-height: 34px;
  }
  .facade-name {
    font-weight: 600;
  }
  .squares {
    display: flex;
    flex-wrap: wrap;
    margin: -3px;
  }
  .square {
    width: 22px;
    height: 22px;
    margin: 3px;
    border-radius: 7px;
    background: var(--lp-track);
    border: 1px solid var(--lp-block-border);
  }
  .square.on {
    background: var(--lp-window);
    border-color: var(--lp-amber-light);
    box-shadow: 0 0 12px rgba(255, 204, 107, 0.65);
  }
  .facade-count {
    font-size: 12.5px;
    color: var(--lp-muted);
    white-space: nowrap;
  }

  /* Model */
  .tile.weekday {
    background: var(--lp-indigo-soft);
    border-color: transparent;
  }
  .tile.weekend {
    background: var(--lp-lilac-soft);
    border-color: transparent;
  }
  .tile.weekday .label {
    color: var(--lp-indigo-text);
  }
  .tile.weekend .label {
    color: var(--lp-lilac-text);
  }
  .tile.alert {
    border-color: var(--lp-amber);
  }
  .rhythm-grid {
    display: grid;
    grid-template-columns: auto repeat(9, minmax(0, 1fr));
    align-items: center;
    gap: 4px;
    cursor: pointer;
  }
  .rhythm-name {
    padding-right: 8px;
    font-size: 12.5px;
    color: var(--lp-muted);
    white-space: nowrap;
  }
  .cell {
    display: block;
    height: 24px;
    border-radius: 6px;
  }
  .cell.weekday {
    background: var(--lp-indigo);
  }
  .cell.weekend {
    background: var(--lp-lilac);
  }
  .rhythm-hour {
    font-size: 11px;
    text-align: center;
    color: var(--lp-muted);
  }

  /* Chips and message */
  .chips {
    display: flex;
    flex-wrap: wrap;
    margin: -4px;
  }
  .chip {
    margin: 4px;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--lp-muted);
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
  }
  .chip.amber {
    color: var(--lp-amber-text);
    background: var(--lp-amber-soft);
    border-color: transparent;
  }
  .chip.green {
    color: var(--lp-green-text);
    background: var(--lp-green-soft);
    border-color: transparent;
  }
  .chip.indigo {
    color: var(--lp-indigo-text);
    background: var(--lp-indigo-soft);
    border-color: transparent;
  }
  .night-message {
    padding: 2px 4px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--lp-muted);
  }

  /* Tabs */
  .tabs {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 4px;
    padding: 4px;
    border-radius: 14px;
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
  }
  .tab {
    padding: 8px 6px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    text-align: center;
    color: var(--lp-muted);
  }
  .tab.active {
    color: var(--lp-on-amber);
    background: var(--lp-amber);
  }

  /* Controls */
  .modes.wide {
    margin-bottom: 12px;
  }
  .modes.wide .mode {
    padding: 8px 6px;
    font-size: 13px;
  }
  .switches {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  :host(.lp-narrow) .switches {
    grid-template-columns: minmax(0, 1fr);
  }
  .switch-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
  }
  .switch-row .text {
    border-radius: 6px;
  }
  .toggle {
    position: relative;
    width: 46px;
    height: 28px;
    border-radius: 999px;
    background: var(--lp-track);
    border: 1px solid var(--lp-button-border);
    transition: background 0.15s;
  }
  .toggle i {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--lp-muted);
    transition: transform 0.15s, background 0.15s;
  }
  .toggle.on {
    background: var(--lp-amber);
    border-color: var(--lp-amber);
  }
  .toggle.on i {
    transform: translateX(18px);
    background: #fff;
  }
  .settings {
    display: grid;
    gap: 2px;
    margin-top: 12px;
  }
  .setting {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    min-height: 44px;
  }
  .setting-name {
    font-weight: 600;
    border-radius: 6px;
  }
  .times {
    display: flex;
    align-items: center;
  }
  .arrow {
    margin: 0 8px;
    color: var(--lp-muted);
  }
  .time,
  .setting select {
    min-height: 36px;
    padding: 5px 10px;
    border-radius: 10px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--lp-text);
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
    color-scheme: dark;
  }
  :host([theme="auto"][scheme="light"]) .time,
  :host([theme="auto"][scheme="light"]) .setting select {
    color-scheme: light;
  }
  .setting select {
    max-width: 190px;
    font-weight: 600;
  }
  .stepper {
    display: grid;
    grid-template-columns: 36px minmax(34px, auto) 36px;
    align-items: center;
    text-align: center;
    border-radius: 10px;
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
  }
  .stepper button {
    height: 36px;
    font-size: 18px;
    font-weight: 700;
    text-align: center;
    border-radius: 9px;
  }
  .stepper b {
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }
  .actions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-top: 12px;
  }
  :host(.lp-narrow) .actions {
    grid-template-columns: minmax(0, 1fr);
  }
  .action {
    min-height: 40px;
    padding: 8px 10px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 600;
    text-align: center;
    color: var(--lp-text);
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
  }
  .locked {
    margin-top: 10px;
  }
  @keyframes lp-pending {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.55;
    }
  }
  .pending {
    animation: lp-pending 1s ease-in-out infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    .pending {
      animation: none;
      opacity: 0.7;
    }
  }

  /* Question and notice, inside the card */
  .scrim {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background: rgba(5, 10, 20, 0.6);
  }
  .confirm,
  .toast {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 12px;
    padding: 14px 16px;
    border-radius: 18px;
    color: #eef2f8;
    background: #16233a;
    border: 1px solid #2a3c5a;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
  }
  .confirm b {
    display: block;
    font-size: 16px;
  }
  .confirm span {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    color: #a4b0c4;
  }
  .confirm-buttons {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-top: 12px;
  }
  .confirm-buttons button {
    min-height: 42px;
    border-radius: 12px;
    font-weight: 700;
    text-align: center;
    background: #22324f;
    border: 1px solid #34486b;
  }
  .confirm-buttons .go {
    color: #1c1404;
    background: #f5b84a;
    border-color: #f5b84a;
  }
  .toast {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 10px 10px 10px 16px;
    border-color: #f87171;
  }
  .toast button {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    font-size: 20px;
    line-height: 1;
    text-align: center;
  }
`;
