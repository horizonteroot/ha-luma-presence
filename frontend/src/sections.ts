/** The sections of the card that only show: every variant of each. */

import { html, nothing, type TemplateResult } from "lit";

import { RHYTHM_HOURS, heat, renderGauge, renderRing, renderTimeline } from "./charts";
import { renderClock } from "./clock";
import { clockText, hm, known, label, num, shortDate, t, weatherText } from "./i18n";
import { armingModes, modeText, nightMessage } from "./message";
import type { DayType, Light, Snapshot } from "./model";
import { renderScene } from "./scene";
import type { Facade } from "./types";

export interface Context {
  lang: string;
  snap: Snapshot;
  hideEmpty: boolean;
  /** Opens the more-info dialog of the entity of a key. */
  open: (key: string) => () => void;
  openId: (entityId: string | null | undefined) => void;
  /** Mode shown: the one just picked, until the integration confirms it. */
  mode: string | null;
  setMode: (option: string) => void;
  /** Whether the user may switch the simulation off from the card. */
  canStop: boolean;
  requestStop: () => void;
}

/** Enter and space press an element that stands in for a button. */
export function activate(event: KeyboardEvent): void {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).click();
}

export const ICONS = {
  moon: html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M14.500 3a9 9 0 1 0 6.400 13.600A7.500 7.500 0 0 1 14.500 3z"></path>
  </svg>`,
  shield: html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 3l7 3v5.500c0 4.300-2.900 7.700-7 9.500-4.100-1.800-7-5.200-7-9.500V6z"></path>
    <path d="M9 12l2.200 2.200L15.200 10" stroke-linecap="round"></path>
  </svg>`,
  stop: html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6.500" y="6.500" width="11" height="11" rx="2.500"></rect>
  </svg>`,
};

const FACADES: Facade[] = ["front", "rear", "interior"];

function statusText(lang: string, snap: Snapshot): string {
  return t(lang, `status_${snap.status || "unknown"}` as "status_idle");
}

/** What the simulation waits for while it stands by. */
function armsText(lang: string, snap: Snapshot): string {
  const modes = armingModes(snap);
  if (modes === "both") return t(lang, "arms_away_vacation");
  if (modes === "away") return t(lang, "arms_away");
  if (modes === "vacation") return t(lang, "arms_vacation");
  if (modes === "any") return t(lang, "arms_alarm");
  return t(lang, "arms_manual");
}

function block(
  name: string,
  title: string | null,
  body: TemplateResult,
  extra: TemplateResult | typeof nothing = nothing,
): TemplateResult {
  return html`<section class="block ${name}">
    ${title === null
      ? nothing
      : html`<div class="label"><span>${title}</span>${extra}</div>`}
    ${body}
  </section>`;
}

function empty(ctx: Context, name: string, title: string): TemplateResult | null {
  if (ctx.hideEmpty) return null;
  return block(`${name} empty`, title, html`<div class="none">— ${t(ctx.lang, "no_data")}</div>`);
}

// ----------------------------------------------------------------------
// Header
// ----------------------------------------------------------------------
export function renderHeader(ctx: Context, variant: string): TemplateResult {
  const { lang, snap } = ctx;
  const status = snap.status || "unknown";
  const text =
    statusText(lang, snap) +
    (snap.status === "simulating" && snap.mode ? ` · ${modeText(lang, snap.mode)}` : "");
  return html`<div class="header ${variant === "mode_pills" && snap.modes.length ? "with-modes" : ""}">
    <span class="logo ${status}">${ICONS.moon}</span>
    <span class="name">${t(lang, "title")}</span>
    ${variant === "mode_pills" && snap.modes.length
      ? html`<span
            class="dot ${status}"
            role="img"
            aria-label=${text}
            title=${text}
          ></span>
          <div class="modes" role="group" aria-label=${t(lang, "mode")}>
            ${snap.modes.map(
              (option) =>
                html`<button
                  type="button"
                  class="mode ${ctx.mode === option ? "active" : ""}"
                  aria-pressed=${ctx.mode === option ? "true" : "false"}
                  @click=${() => ctx.setMode(option)}
                >
                  ${modeText(lang, option)}
                </button>`,
            )}
          </div>`
      : html`<span></span>
          <button type="button" class="pill status ${status}" @click=${ctx.open("status")}>
            <i class="dot ${status}"></i>${text}
          </button>`}
  </div>`;
}

// ----------------------------------------------------------------------
// Now
// ----------------------------------------------------------------------
function nightPills(ctx: Context): TemplateResult {
  const { lang, snap } = ctx;
  return html`<div class="pills">
    ${snap.nightType
      ? html`<button type="button" class="pill ${snap.nightType}" @click=${ctx.open("context")}>
          ${t(lang, `night_${snap.nightType}` as "night_weekday")}
        </button>`
      : nothing}
    ${snap.weather
      ? html`<button
          type="button"
          class="pill ${snap.badWeather ? "amber" : ""}"
          @click=${ctx.open("context")}
        >
          ${weatherText(lang, snap.weather)}
        </button>`
      : nothing}
  </div>`;
}

function breakdown(ctx: Context): string {
  const { lang, snap } = ctx;
  return FACADES.filter((facade) => snap.byFacade[facade].length)
    .map(
      (facade) =>
        `${t(lang, `facade_${facade}` as "facade_front")} ${snap.byFacade[facade].filter((light) => light.on).length}/${snap.byFacade[facade].length}`,
    )
    .join(" · ");
}

function nowLine(ctx: Context): TemplateResult | string {
  const { lang, snap } = ctx;
  if (snap.status === "idle" || snap.status === null) return armsText(lang, snap);
  if (snap.status === "waiting") {
    return snap.nextEvent && snap.nextEvent.kind === "start"
      ? t(lang, "starts_at", { time: clockText(snap.nextEvent.time) })
      : "";
  }
  // The next change has a line of its own, so it never breaks in the middle.
  return html`<span class="line">${breakdown(ctx)}</span>
    ${snap.nextChange !== null
      ? html`<span class="line next">${t(lang, "next_change", { time: clockText(snap.nextChange) })}</span>`
      : nothing}`;
}

function stopButton(ctx: Context): TemplateResult | typeof nothing {
  const { snap } = ctx;
  if (!ctx.canStop || (snap.status !== "simulating" && snap.status !== "waiting")) return nothing;
  return html`<button type="button" class="stop" @click=${ctx.requestStop}>
    ${ICONS.stop}<span>${t(ctx.lang, "stop")}</span>
  </button>`;
}

function renderNowFacade(ctx: Context): TemplateResult {
  const { lang, snap } = ctx;
  const idle = snap.status === "idle" || snap.status === null;
  // Standing by, the house is dark whatever the family has switched on.
  const shown = (lights: Light[]): Light[] =>
    idle ? lights.map((light) => ({ ...light, on: false })) : lights;
  const total = snap.lights.length;
  return html`<section class="block now facade ${snap.status || "unknown"}">
    <div class="now-head">
      <div
        class="now-main"
        role="button"
        tabindex="0"
        @keydown=${activate}
        @click=${ctx.open(idle ? "status" : "simulation_lights")}
      >
        ${idle
          ? html`<span class="big word">${statusText(lang, snap)}</span>`
          : html`<span class="big">${snap.lightsOn}<small> / ${total}</small></span>
              <span class="unit">${t(lang, total === 1 ? "lights_one" : "lights")}</span>`}
      </div>
      ${nightPills(ctx)}
    </div>
    <div class="now-foot">
      <div class="now-sub">${nowLine(ctx)}</div>
      ${stopButton(ctx)}
    </div>
    <div class="scene-wrap">
      ${renderScene({
        front: shown(snap.byFacade.front),
        rear: shown(snap.byFacade.rear),
        interior: shown(snap.byFacade.interior),
        open: ctx.openId,
      })}
      <span class="sr"
        >${t(lang, "scene_label", { on: idle ? 0 : snap.lightsOn, total })}</span
      >
    </div>
  </section>`;
}

function clockOf(ctx: Context): TemplateResult {
  const { lang, snap } = ctx;
  const idle = snap.status === "idle" || snap.status === null;
  const total = snap.lights.length;
  const time = hm(snap.clock);
  return renderClock(snap, {
    label:
      snap.window.start !== null && snap.window.end !== null
        ? t(lang, "clock_label", { start: hm(snap.window.start), end: hm(snap.window.end), time })
        : t(lang, "clock_label_plain", { time }),
    status: statusText(lang, snap),
    time,
    lights: idle
      ? t(lang, "lights_total", { total })
      : t(lang, "lights_on", { on: snap.lightsOn, total }),
  });
}

function renderNowClock(ctx: Context): TemplateResult {
  const { snap } = ctx;
  return html`<section class="block now clockface ${snap.status || "unknown"}">
    <div class="clock-wrap" role="button" tabindex="0" @keydown=${activate} @click=${ctx.open("status")}>
      ${clockOf(ctx)}
    </div>
    <div class="clock-side">
      ${nightPills(ctx)}
      <div class="now-sub">${nowLine(ctx)}</div>
      ${stopButton(ctx)}
    </div>
  </section>`;
}

function windowLine(ctx: Context): string {
  const { lang, snap } = ctx;
  const { window } = snap;
  if (window.start === null || window.end === null) return "";
  const text = t(lang, "window_line", { start: hm(window.start), end: hm(window.end) });
  return window.lateEnd === null
    ? text
    : `${text} · ${t(lang, "window_late", { time: hm(window.lateEnd) })}`;
}

function renderStatusStrip(ctx: Context): TemplateResult {
  const { lang, snap } = ctx;
  let first: string;
  if (snap.status === "simulating") {
    first = t(lang, "strip_simulating", { on: snap.lightsOn, total: snap.lights.length });
  } else if (snap.status === "stopping") {
    first = t(lang, "strip_stopping");
  } else if (snap.status === "waiting") {
    first =
      snap.nextEvent && snap.nextEvent.kind === "start"
        ? t(lang, "strip_waiting", { time: clockText(snap.nextEvent.time) })
        : t(lang, "strip_waiting_plain");
  } else {
    const modes = armingModes(snap);
    first =
      modes === "away" || modes === "both"
        ? t(lang, "strip_wait_alarm")
        : modes === "vacation"
          ? t(lang, "strip_wait_alarm_vacation")
          : modes === "any"
            ? t(lang, "strip_wait_alarm_any")
            : t(lang, "strip_off");
  }
  const { window } = snap;
  const end = window.late && window.lateEnd !== null ? window.lateEnd : window.end;
  const second =
    window.start !== null && end !== null
      ? t(lang, snap.status === "simulating" ? "strip_window_now" : "strip_window", {
          start: hm(window.start),
          end: hm(end),
          mode: modeText(lang, snap.mode),
        })
      : "";
  return html`<section
    class="block now strip ${snap.status || "unknown"}"
    role="button"
    tabindex="0"
    @keydown=${activate}
    @click=${ctx.open("status")}
  >
    <span class="strip-icon">${ICONS.shield}</span>
    <span class="strip-text">
      <span class="first">${first}</span>
      ${second ? html`<span class="second">${second}</span>` : nothing}
    </span>
  </section>`;
}

export function renderNow(ctx: Context, variant: string): TemplateResult {
  if (variant === "clock") return renderNowClock(ctx);
  if (variant === "status_strip") return renderStatusStrip(ctx);
  return renderNowFacade(ctx);
}

// ----------------------------------------------------------------------
// Figures
// ----------------------------------------------------------------------
function realismLabel(ctx: Context): string {
  const { lang, snap } = ctx;
  const score = num(lang, snap.realism.score, 1);
  return snap.realism.min === null
    ? t(lang, "realism_label_plain", { score })
    : t(lang, "realism_label", { score, minimum: num(lang, snap.realism.min) });
}

function realismNotes(ctx: Context): string {
  const { lang, snap } = ctx;
  const notes: string[] = [];
  if (snap.realism.candidates) notes.push(t(lang, "best_of", { count: snap.realism.candidates }));
  if (snap.realism.min !== null) notes.push(t(lang, "minimum", { value: num(lang, snap.realism.min) }));
  return notes.join(" · ");
}

function splitBar(ctx: Context): TemplateResult | typeof nothing {
  const { weekday, weekend } = ctx.snap.model;
  if (weekday === null || weekend === null || weekday + weekend <= 0) return nothing;
  const share = (weekday / (weekday + weekend)) * 100;
  return html`<div class="split" aria-hidden="true">
    <i class="weekday" style="width:${share.toFixed(1)}%"></i
    ><i class="weekend" style="width:${(100 - share).toFixed(1)}%"></i>
  </div>`;
}

function splitText(ctx: Context): string {
  const { lang, snap } = ctx;
  const { weekday, weekend } = snap.model;
  if (weekday === null || weekend === null) return "";
  return t(lang, "split", { weekday: num(lang, weekday), weekend: num(lang, weekend) });
}

export function renderFigures(ctx: Context, variant: string): TemplateResult | null {
  const { lang, snap } = ctx;
  const { realism, model, learning } = snap;
  if (realism.score === null && model.nights === null && learning.valid === null) {
    return empty(ctx, "figures", t(lang, "realism"));
  }
  const score = num(lang, realism.score, 1);
  if (variant === "ring") {
    const reason =
      realism.reason === "best_candidate"
        ? realism.candidates
          ? t(lang, "reason_best_candidate", { count: realism.candidates })
          : t(lang, "reason_best_candidate_plain")
        : realism.reason
          ? label(lang, `reason_${realism.reason}`, "")
          : "";
    return html`<section
      class="block figures ringed"
      role="button"
      tabindex="0"
      @keydown=${activate}
      @click=${ctx.open("realism")}
    >
      <div class="ring-wrap">
        ${renderRing(realism.score, realism.min, realismLabel(ctx))}
        <div class="ring-value"><b>${score}</b><span>%</span></div>
      </div>
      <div class="ring-side">
        <div class="label"><span>${t(lang, "realism")}</span></div>
        ${reason ? html`<p class="reason">${reason}</p>` : nothing}
        <p class="notes">${realismNotes(ctx)}</p>
      </div>
    </section>`;
  }
  if (variant === "tiles") {
    const share = realism.score === null ? 0 : Math.min(Math.max(realism.score, 0), 100);
    return html`<div class="grid three figures tiles">
      <div class="tile" role="button" tabindex="0" @keydown=${activate} @click=${ctx.open("realism")}>
        <div class="label"><span>${t(lang, "realism")}</span></div>
        <div class="figure"><b>${score}</b><span>%</span></div>
        <div class="thin" aria-hidden="true">
          <i style="width:${share}%"></i>
          ${realism.min === null
            ? nothing
            : html`<u style="left:${Math.min(Math.max(realism.min, 0), 100)}%"></u>`}
        </div>
        <div class="sub">${realismNotes(ctx)}</div>
      </div>
      <div class="tile" role="button" tabindex="0" @keydown=${activate} @click=${ctx.open("model")}>
        <div class="label"><span>${t(lang, "model")}</span></div>
        <div class="figure">
          <b>${num(lang, model.nights)}</b
          ><span>${t(lang, model.nights === 1 ? "nights_one" : "nights")}</span>
        </div>
        ${splitBar(ctx)}
        <div class="sub">${splitText(ctx)}</div>
      </div>
      <div
        class="tile"
        role="button"
        tabindex="0"
        @keydown=${activate}
        @click=${ctx.open("learning_days")}
      >
        <div class="label"><span>${t(lang, "learning")}</span></div>
        <div class="figure">
          <b>${num(lang, learning.valid)}</b
          ><span>${t(lang, learning.valid === 1 ? "valid_days_one" : "valid_days")}</span>
        </div>
        <div class="sub">
          ${learning.events === null
            ? ""
            : t(lang, "events_count", { count: num(lang, learning.events) })}
        </div>
      </div>
    </div>`;
  }
  const notes: string[] = [];
  if (model.minDays !== null) notes.push(t(lang, "min_nights", { value: num(lang, model.minDays) }));
  if (model.builtAt !== null) notes.push(t(lang, "rebuilt", { time: clockText(model.builtAt) }));
  return html`<div class="grid two figures gauges">
    <div class="tile" role="button" tabindex="0" @keydown=${activate} @click=${ctx.open("realism")}>
      <div class="label"><span>${t(lang, "realism")}</span></div>
      <div class="gauge-wrap">
        ${renderGauge(realism.score, realism.min, realismLabel(ctx))}
        <div class="gauge-value"><b>${score}</b><span>%</span></div>
      </div>
      <div class="sub centre">${realismNotes(ctx)}</div>
    </div>
    <div class="tile" role="button" tabindex="0" @keydown=${activate} @click=${ctx.open("model")}>
      <div class="label"><span>${t(lang, "dream_model")}</span></div>
      <div class="figure">
        <b>${num(lang, model.nights)}</b
        ><span>${t(lang, model.nights === 1 ? "nights_one" : "nights")}</span>
      </div>
      ${splitBar(ctx)}
      <div class="sub">${splitText(ctx)}</div>
      <div class="sub dim">${notes.join(" · ")}</div>
    </div>
  </div>`;
}

// ----------------------------------------------------------------------
// Tonight
// ----------------------------------------------------------------------
function legend(ctx: Context): TemplateResult {
  const { lang, snap } = ctx;
  const items: Array<[string, string]> = [["window", t(lang, "legend_window")]];
  if (snap.window.lateEnd !== null) items.push(["late", t(lang, "legend_late")]);
  if (snap.lit.length) items.push(["lights", t(lang, "legend_lights")]);
  if (snap.plan && snap.plan.bars.length) items.push(["planned", t(lang, "legend_planned")]);
  if (snap.sequences.enabled) items.push(["walks", t(lang, "legend_walks")]);
  if (snap.morning) items.push(["morning", t(lang, "legend_morning")]);
  return html`<div class="legend">
    ${items.map(([name, text]) => html`<span><i class=${name}></i>${text}</span>`)}
  </div>`;
}

export function renderTonight(ctx: Context, variant: string): TemplateResult | null {
  const { lang, snap } = ctx;
  const title = t(lang, "tonight");
  if (variant === "facades") {
    if (!snap.lights.length) return empty(ctx, "tonight", title);
    const limits =
      snap.maxLights === null
        ? ""
        : snap.minLights === null
          ? t(lang, "max_only", { max: num(lang, snap.maxLights) })
          : t(lang, "max_min", { max: num(lang, snap.maxLights), min: num(lang, snap.minLights) });
    return block(
      "tonight facades",
      title,
      html`${FACADES.filter((facade) => snap.byFacade[facade].length).map((facade) => {
        const lights = snap.byFacade[facade];
        const on = lights.filter((light) => light.on).length;
        return html`<div class="facade-row">
          <span class="facade-name">${t(lang, `facade_${facade}` as "facade_front")}</span>
          <span class="squares">
            ${lights.map(
              (light) =>
                html`<button
                  type="button"
                  class="square ${light.on ? "on" : ""}"
                  aria-label="${light.name}: ${t(lang, light.on ? "on" : "off")}"
                  title=${light.name}
                  @click=${() => ctx.openId(light.id)}
                ></button>`,
            )}
          </span>
          <span class="facade-count">${t(lang, "of", { on, total: lights.length })}</span>
        </div>`;
      })}
      ${limits
        ? html`<button type="button" class="sub link" @click=${ctx.open("max_lights")}>${limits}</button>`
        : nothing}`,
    );
  }
  if (variant === "clock") {
    return block(
      "tonight clockface",
      title,
      html`<div class="clock-wrap">${clockOf(ctx)}</div>
        ${legend(ctx)}
        <div class="sub centre">${windowLine(ctx)}</div>`,
    );
  }
  // Nothing to draw without a simulation and without a plan.
  const quiet = (snap.status === "idle" || snap.status === null) && !snap.plan && !snap.lit.length;
  if (quiet && ctx.hideEmpty) return null;
  return block(
    "tonight timeline-block",
    title,
    html`<div
        class="timeline-wrap"
        role="button"
        tabindex="0"
        @keydown=${activate}
        @click=${ctx.open("tonight_plan")}
      >
        ${renderTimeline(snap, t(lang, "timeline_label"))}
      </div>
      ${legend(ctx)}
      <div class="sub">${windowLine(ctx)}</div>`,
    snap.plan && snap.plan.preview ? html`<em class="tag">${t(lang, "preview")}</em>` : nothing,
  );
}

// ----------------------------------------------------------------------
// Model
// ----------------------------------------------------------------------
export function renderModel(ctx: Context, variant: string): TemplateResult | null {
  const { lang, snap } = ctx;
  const { model } = snap;
  if (variant === "rhythm") {
    if (!model.hourly) return empty(ctx, "model", t(lang, "rhythm"));
    const row = (kind: DayType): TemplateResult =>
      html`<span class="rhythm-name">${t(lang, `row_${kind}` as "row_weekday")}</span>
        ${RHYTHM_HOURS.map(
          (hour) => html`<i class="cell ${kind}" style="opacity:${heat(model.hourly![kind][hour])}"></i>`,
        )}`;
    return block(
      "model rhythm",
      t(lang, "rhythm"),
      html`<div
        class="rhythm-grid"
        role="img"
        aria-label=${t(lang, "rhythm_label")}
        @click=${ctx.open("model")}
      >
        ${row("weekday")} ${row("weekend")}
        <span></span>
        ${RHYTHM_HOURS.map((hour) => html`<span class="rhythm-hour">${String(hour).padStart(2, "0")}</span>`)}
      </div>`,
    );
  }
  if (model.nights === null || (model.weekday === null && model.weekend === null)) {
    return empty(ctx, "model", t(lang, "model"));
  }
  const tile = (kind: DayType): TemplateResult => {
    const nights = model[kind];
    return html`<div
      class="tile ${kind}"
      role="button"
      tabindex="0"
      @keydown=${activate}
      @click=${ctx.open("model")}
    >
      <div class="label"><span>${t(lang, `${kind}_nights` as "weekday_nights")}</span></div>
      <div class="figure">
        <b>${num(lang, nights)}</b><span>${t(lang, nights === 1 ? "nights_one" : "nights")}</span>
      </div>
      ${model.firstOn[kind]
        ? html`<div class="sub">${t(lang, "first_light", { time: model.firstOn[kind]! })}</div>
            ${model.mornings[kind] === null
              ? nothing
              : html`<div class="sub dim">
                  ${t(lang, "from_mornings", { count: num(lang, model.mornings[kind]) })}
                </div>`}`
        : nothing}
    </div>`;
  };
  return html`<div class="grid two model split-tiles">${tile("weekday")}${tile("weekend")}</div>`;
}

// ----------------------------------------------------------------------
// Learning
// ----------------------------------------------------------------------
export function renderLearning(ctx: Context, variant: string): TemplateResult | null {
  const { lang, snap } = ctx;
  const { learning, deterrence } = snap;
  if (learning.valid === null) return empty(ctx, "learning", t(lang, "learning"));
  if (variant === "breakdown") {
    const valid = learning.valid;
    const partial = learning.partial ?? 0;
    // The sensor counts as excluded every day that is not valid, the partial
    // ones included: only the rest is shown apart.
    const other = Math.max((learning.excluded ?? 0) - partial, 0);
    const total = Math.max(valid + partial + other, 1);
    const atypical = [...snap.model.atypical.weekday, ...snap.model.atypical.weekend].sort();
    const facts: string[] = [];
    if (learning.firstDay) facts.push(t(lang, "since", { date: shortDate(lang, learning.firstDay) }));
    if (learning.events !== null) {
      facts.push(t(lang, "events_count", { count: num(lang, learning.events) }));
    }
    if (learning.lights !== null) {
      facts.push(t(lang, "lights_count", { count: num(lang, learning.lights) }));
    }
    return block(
      "learning breakdown",
      t(lang, "learning"),
      html`<div
          class="days"
          role="img"
          aria-label=${t(lang, other > 0 ? "breakdown_label_other" : "breakdown_label", { valid, partial, other })}
          @click=${ctx.open("learning_days")}
        >
          <i class="valid" style="width:${((valid / total) * 100).toFixed(1)}%"></i
          ><i class="partial" style="width:${((partial / total) * 100).toFixed(1)}%"></i
          >${other > 0
            ? html`<i class="excluded" style="width:${((other / total) * 100).toFixed(1)}%"></i>`
            : nothing}
        </div>
        <div class="legend">
          <span><i class="valid"></i><b>${num(lang, valid)}</b> ${t(lang, "days_valid")}</span>
          <span><i class="partial"></i><b>${num(lang, partial)}</b> ${t(lang, "days_partial")}</span>
          ${other > 0
            ? html`<span><i class="excluded"></i><b>${num(lang, other)}</b> ${t(lang, "days_other")}</span>`
            : nothing}
        </div>
        <div class="sub">${facts.join(" · ")}</div>
        ${atypical.length
          ? html`<div class="atypical">
              <span class="sub dim">${t(lang, "atypical")}</span>
              <span class="pills"
                >${atypical.map((night) => html`<span class="pill small">${shortDate(lang, night)}</span>`)}</span
              >
            </div>`
          : nothing}`,
    );
  }
  const reactions = deterrence.reactions ?? 0;
  let reactionLine = t(lang, "reactions_tonight");
  if (reactions > 0 && deterrence.last !== null) {
    const facade = deterrence.facade;
    reactionLine = t(lang, "last_reaction", { time: clockText(deterrence.last) });
    if (facade) {
      const key = `facade_${facade}`;
      reactionLine += ` · ${known(key) ? t(lang, key as "facade_front") : facade}`;
    }
  }
  return html`<div class="grid three learning tiles">
    <div
      class="tile"
      role="button"
      tabindex="0"
      @keydown=${activate}
      @click=${ctx.open("learning_days")}
    >
      <div class="label"><span>${t(lang, "learning")}</span></div>
      <div class="figure">
        <b>${num(lang, learning.valid)}</b
        ><span>${t(lang, learning.valid === 1 ? "valid_days_one" : "valid_days")}</span>
      </div>
      <div class="sub">
        ${learning.events === null ? "" : t(lang, "events_count", { count: num(lang, learning.events) })}
      </div>
    </div>
    <div
      class="tile"
      role="button"
      tabindex="0"
      @keydown=${activate}
      @click=${ctx.open("simulation_lights")}
    >
      <div class="label"><span>${t(lang, "simulation_lights")}</span></div>
      <div class="figure">
        <b>${num(lang, learning.simulationLights)}</b
        ><span>${t(lang, learning.simulationLights === 1 ? "lights_one" : "lights")}</span>
      </div>
      <div class="sub">
        ${learning.lights === null
          ? ""
          : `${t(lang, "learned_lights")}: ${num(lang, learning.lights)}`}
      </div>
    </div>
    <div
      class="tile ${deterrence.active ? "alert" : ""}"
      role="button"
      tabindex="0"
      @keydown=${activate}
      @click=${ctx.open("last_deterrence")}
    >
      <div class="label"><span>${t(lang, "deterrence")}</span></div>
      <div class="figure"><b>${num(lang, reactions)}</b></div>
      <div class="sub">
        ${reactionLine}
      </div>
    </div>
  </div>`;
}

// ----------------------------------------------------------------------
// Chips
// ----------------------------------------------------------------------
export function renderChips(ctx: Context): TemplateResult | null {
  const { lang, snap } = ctx;
  const chips: TemplateResult[] = [];
  if (snap.alarm.id && snap.alarm.state) {
    const armed = snap.alarm.states.indexOf(snap.alarm.state) >= 0;
    chips.push(
      html`<button
        type="button"
        class="chip ${armed ? "amber" : ""}"
        @click=${() => ctx.openId(snap.alarm.id)}
      >
        ${t(lang, "chip_alarm", {
          state: label(lang, `alarm_${snap.alarm.state}`, snap.alarm.state.replace(/_/g, " ")),
        })}
      </button>`,
    );
  }
  if (snap.learning.active !== null || snap.learning.paused !== null) {
    const active = snap.learning.active === true;
    chips.push(
      html`<button
        type="button"
        class="chip ${active ? "green" : ""}"
        @click=${ctx.open("learning_active")}
      >
        ${t(
          lang,
          active
            ? "chip_learning_on"
            : snap.status === "simulating" && snap.learning.paused !== true
              ? "chip_learning_simulating"
              : "chip_learning_paused",
        )}
      </button>`,
    );
  }
  if (snap.delayedStart !== null || snap.delayedEnd !== null) {
    const start = snap.delayedStart === true;
    const end = snap.delayedEnd === true;
    chips.push(
      html`<button
        type="button"
        class="chip ${start || end ? "indigo" : ""}"
        @click=${ctx.open(start || !end ? "delayed_start" : "delayed_end")}
      >
        ${t(
          lang,
          start && end
            ? "chip_random_on"
            : start
              ? "chip_random_start"
              : end
                ? "chip_random_end"
                : "chip_random_off",
        )}
      </button>`,
    );
  }
  if (snap.window.lateEnd !== null) {
    chips.push(
      html`<button
        type="button"
        class="chip ${snap.window.late ? "amber" : ""}"
        @click=${ctx.open("late_arrival")}
      >
        ${t(lang, snap.window.late ? "chip_late_on" : "chip_late_off")}
      </button>`,
    );
  }
  if (!chips.length) return null;
  return html`<div class="chips">${chips}</div>`;
}

// ----------------------------------------------------------------------
// Message
// ----------------------------------------------------------------------
export function renderMessage(ctx: Context): TemplateResult | null {
  const lines = nightMessage(ctx.lang, ctx.snap);
  if (!lines.length) return null;
  return html`<p class="night-message">${lines.join(" ")}</p>`;
}
