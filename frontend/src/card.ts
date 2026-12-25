/** The LumaPresence card: a dashboard of the simulation made of sections. */

import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from "lit";

import { controlsOf, layoutOf, modeInHeader, sectionsOf, tabOf, TABS } from "./config";
import { fetchConfig, fetchOnSpans, usable } from "./data";
import { hm, label, num, profileLanguage, resolveLanguage, t, type TextKey } from "./i18n";
import { modeText } from "./message";
import { nightBase, snapshot, type Snapshot } from "./model";
import {
  activate,
  renderChips,
  renderFigures,
  renderHeader,
  renderLearning,
  renderMessage,
  renderModel,
  renderNow,
  renderTonight,
  type Context,
} from "./sections";
import { cardStyles } from "./styles";
import type {
  CardConfig,
  ControlKey,
  HassEntity,
  HomeAssistant,
  LumaConfig,
  Section,
  SectionName,
  Span,
  Tab,
} from "./types";

const RETRY_MS = 30000;
const NARROW = 420;
const WIDE = 640;
const TICK_MS = 30000;
/** How long a value just sent is shown before the entity confirms it. */
const HOLD_MS = 4000;
const TOAST_MS = 6000;
const HISTORY_EVERY_MS = 5 * 60000;
const HISTORY_AFTER_CHANGE_MS = 3000;
/** Rows of a dashboard each section takes, roughly, for `getCardSize`. */
const SIZE: Record<SectionName, number> = {
  header: 1,
  now: 4,
  figures: 3,
  tonight: 3,
  model: 2,
  learning: 2,
  chips: 1,
  controls: 5,
  message: 2,
};
/** Settings of the integration: only an administrator changes them. */
const ADMIN_ONLY: ControlKey[] = [
  "late_arrival",
  "night_walks",
  "window",
  "late_end",
  "sequence_start",
  "max_lights",
  "min_lights",
  "stop_behavior",
  "random_start_end",
  "keep_minimum",
];

type Confirm = "stop" | "deterrence" | null;

export class LumaPresenceCard extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _luma: { state: true },
    _failed: { state: true },
    _tab: { state: true },
    _pending: { state: true },
    _toast: { state: true },
    _confirm: { state: true },
    _history: { state: true },
    _now: { state: true },
  };

  static styles = cardStyles;

  hass?: HomeAssistant;

  protected _config?: CardConfig;
  protected _luma?: LumaConfig;
  protected _failed = false;
  protected _tab: Tab | null = null;
  /** Values just sent, by entity key, until the entity confirms them. */
  protected _pending: Record<string, unknown> = {};
  protected _toast: string | null = null;
  protected _confirm: Confirm = null;
  protected _history: Record<string, Span[]> = {};
  protected _now = Date.now();

  private _loading = false;
  private _loadedEntry?: string | null;
  private _retryAt = 0;
  private _sizer?: ResizeObserver;
  private _lastError?: string;
  private _ticker?: number;
  private _toastTimer?: number;
  private _historyTimer?: number;
  private _historyAt = 0;
  private _historyBase = 0;
  private _historyLoading = false;
  private _sent = 0;
  private _tokens: Record<string, number> = {};

  static getConfigElement(): HTMLElement {
    return document.createElement("luma-presence-card-editor");
  }

  static getStubConfig(): Partial<CardConfig> {
    return { preset: "facade" };
  }

  setConfig(config: CardConfig): void {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    this._config = { ...config };
  }

  getCardSize(): number {
    const sections = sectionsOf(this._config).filter((section) => !section.hidden);
    const tabs = layoutOf(this._config) === "tabs";
    const size = sections.reduce((sum, section) => sum + SIZE[section.name], 0);
    return Math.max(3, tabs ? Math.ceil(size / 2) + 1 : size);
  }

  getGridOptions(): Record<string, number | string> {
    return { columns: 12, min_columns: 6, rows: "auto", min_rows: 3 };
  }

  private get _lang(): string {
    return resolveLanguage(this.hass, this._config?.language);
  }

  connectedCallback(): void {
    super.connectedCallback();
    if ("ResizeObserver" in window && !this._sizer) {
      this._sizer = new ResizeObserver((entries) => {
        const width = entries[0].contentRect.width;
        if (!width) return;
        // On the next frame: changing the layout inside the observer makes
        // the browser report a resize loop.
        window.requestAnimationFrame(() => {
          this.classList.toggle("lp-narrow", width <= NARROW);
          this.classList.toggle("lp-wide", width >= WIDE);
        });
      });
      this._sizer.observe(this);
    }
    if (this._ticker === undefined) {
      // The hand of the clock and the needle of the timeline follow the time.
      this._ticker = window.setInterval(() => {
        this._now = Date.now();
        if (this._now - this._historyAt > HISTORY_EVERY_MS) this._loadHistory();
      }, TICK_MS);
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._sizer) {
      this._sizer.disconnect();
      this._sizer = undefined;
    }
    window.clearInterval(this._ticker);
    this._ticker = undefined;
    window.clearTimeout(this._toastTimer);
    window.clearTimeout(this._historyTimer);
    this._historyTimer = undefined;
    // Nothing is asked from a card that is no longer on screen.
    this._confirm = null;
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("_config")) {
      const config = this._config;
      const theme = config?.theme === "auto" ? "auto" : "glass";
      if (this.getAttribute("theme") !== theme) this.setAttribute("theme", theme);
      this.classList.toggle("lp-still", config?.animations === false);
    }
    if (changed.has("hass") || changed.has("_config")) {
      const scheme = this.hass?.themes?.darkMode === false ? "light" : "dark";
      if (this.getAttribute("scheme") !== scheme) this.setAttribute("scheme", scheme);
    }
    this._maybeLoad();
    if (changed.has("hass") && this.hass) {
      // A value the entity now reports is no longer pending.
      let pending = this._pending;
      for (const key of Object.keys(pending)) {
        const state = this.hass.states[this._eid(key) || ""];
        if (state && this._same(state.state, pending[key])) {
          pending = { ...pending };
          delete pending[key];
        }
      }
      this._pending = pending;
      const previous = changed.get("hass") as HomeAssistant | undefined;
      if (previous && this._luma && this._historyTimer === undefined) {
        const moved = this._historyIds().some((id) => previous.states[id] !== this.hass!.states[id]);
        if (moved) {
          this._historyTimer = window.setTimeout(() => {
            this._historyTimer = undefined;
            this._loadHistory();
          }, HISTORY_AFTER_CHANGE_MS);
        }
      }
    }
    if (changed.has("_luma") && this._luma) this._loadHistory();
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (changed.size > 1 || !changed.has("hass")) return true;
    const previous = changed.get("hass") as HomeAssistant | undefined;
    if (!previous || !this.hass || !this._luma) return true;
    const option = this._config?.language;
    if (
      resolveLanguage(previous, option) !== resolveLanguage(this.hass, option) ||
      profileLanguage(previous) !== profileLanguage(this.hass) ||
      previous.themes?.darkMode !== this.hass.themes?.darkMode ||
      previous.user?.is_admin !== this.hass.user?.is_admin
    ) {
      return true;
    }
    for (const id of this._watched()) {
      if (previous.states[id] !== this.hass.states[id]) return true;
    }
    return false;
  }

  /** Every entity the card draws from. */
  private _watched(): string[] {
    const luma = this._luma!;
    const lights = luma.lights || { front: [], rear: [], interior: [] };
    const ids: Array<string | null | undefined> = [
      ...Object.keys(luma.entities).map((key) => luma.entities[key]),
      ...Object.keys(this._config?.entities || {}).map((key) => this._config!.entities![key]),
      ...(lights.front || []),
      ...(lights.rear || []),
      ...(lights.interior || []),
      luma.alarm?.entity_id,
      "sun.sun",
    ];
    // Lights listed by the sensor, when the card is given its entities by hand.
    const listed = this.hass?.states[this._eid("simulation_lights") || ""]?.attributes;
    for (const facade of ["front", "rear", "interior"]) {
      if (listed && Array.isArray(listed[facade])) ids.push(...listed[facade]);
    }
    return ids.filter((id): id is string => !!id);
  }

  private _maybeLoad(): void {
    if (!this.hass || !this._config || this._loading) return;
    const wanted = this._config.entry_id || null;
    if (this._luma && this._loadedEntry === wanted) return;
    if (this._failed && this._loadedEntry === wanted && Date.now() < this._retryAt) return;
    this._loading = true;
    this._loadedEntry = wanted;
    fetchConfig(this.hass, wanted || undefined)
      .then((luma) => {
        this._luma = luma;
        this._failed = false;
      })
      .catch(() => {
        this._luma = undefined;
        this._failed = true;
        this._retryAt = Date.now() + RETRY_MS;
        window.setTimeout(() => this.requestUpdate(), RETRY_MS + 100);
      })
      .finally(() => {
        this._loading = false;
      });
  }

  private _historyIds(): string[] {
    const luma = this._luma;
    if (!luma) return [];
    const lights = luma.lights || { front: [], rear: [], interior: [] };
    const walks = this._eid("sequence_running");
    return [...(lights.front || []), ...(lights.rear || []), ...(lights.interior || [])].concat(
      walks ? [walks] : [],
    );
  }

  /** When the lights were on this night, from the recorder. */
  private _loadHistory(): void {
    const hass = this.hass;
    if (!hass || !this._luma || this._historyLoading) return;
    const now = Date.now();
    const base = nightBase(now);
    this._historyAt = now;
    if (base >= now) {
      // The night has not started: nothing of it is in the history.
      if (Object.keys(this._history).length) this._history = {};
      this._historyBase = base;
      return;
    }
    this._historyLoading = true;
    fetchOnSpans(hass, this._historyIds(), base, now)
      .then((spans) => {
        this._history = spans;
        this._historyBase = base;
      })
      .catch(() => {
        // No recorder: the card draws the plan and the lights that are on now.
        if (this._historyBase !== base) this._history = {};
        this._historyBase = base;
      })
      .finally(() => {
        this._historyLoading = false;
      });
  }

  // ------------------------------------------------------------------
  // Entities
  // ------------------------------------------------------------------

  private _eid(key: string): string | undefined {
    return this._config?.entities?.[key] || this._luma?.entities[key];
  }

  private _entity(key: string): HassEntity | undefined {
    return usable(this.hass, this._eid(key));
  }

  private _moreInfo = (entityId: string | null | undefined): void => {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _open = (key: string): (() => void) => {
    return () => this._moreInfo(this._eid(key));
  };

  // ------------------------------------------------------------------
  // Actions
  // ------------------------------------------------------------------

  private get _admin(): boolean {
    return this.hass?.user?.is_admin !== false;
  }

  private _same(state: string, value: unknown): boolean {
    if (typeof value === "boolean") return state === (value ? "on" : "off");
    if (typeof value === "number") return Number(state) === value;
    return String(value) === state || `${value}:00` === state;
  }

  /** The value to show for a key: the one just sent, or the state. */
  private _shown<T>(key: string, actual: T): T {
    return Object.prototype.hasOwnProperty.call(this._pending, key)
      ? (this._pending[key] as T)
      : actual;
  }

  private _busy(key: string): boolean {
    return Object.prototype.hasOwnProperty.call(this._pending, key);
  }

  private _settle(key: string, token: number): void {
    if (this._tokens[key] !== token || !this._busy(key)) return;
    const pending = { ...this._pending };
    delete pending[key];
    this._pending = pending;
  }

  /**
   * Call a service on the entity of a key. The value is shown at once and
   * marked as pending; a failure takes it back and says so in the card.
   */
  private _send(
    key: string,
    value: unknown,
    domain: string,
    service: string,
    data: Record<string, unknown>,
    name: string,
  ): void {
    const hass = this.hass;
    const entityId = this._eid(key);
    if (!hass || !entityId) return;
    const token = ++this._sent;
    this._tokens[key] = token;
    this._pending = { ...this._pending, [key]: value };
    const press = domain === "button";
    Promise.resolve()
      .then(() => hass.callService(domain, service, { entity_id: entityId, ...data }))
      .then(() => {
        if (press) this._settle(key, token);
        // The state follows the answer; a state that never comes is given up.
        else window.setTimeout(() => this._settle(key, token), HOLD_MS);
      })
      .catch((error) => {
        console.error(`LumaPresence: ${domain}.${service} failed for ${entityId}`, error);
        this._settle(key, token);
        this._say(t(this._lang, press ? "failed_press" : "failed", { name }));
      });
  }

  private _say(text: string): void {
    this._toast = text;
    window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => (this._toast = null), TOAST_MS);
  }

  private _toggle(key: string, on: boolean, name: string): void {
    this._send(key, on, "switch", on ? "turn_on" : "turn_off", {}, name);
  }

  private _setMode = (option: string): void => {
    if (option === this._shown("mode", this._entity("mode")?.state)) return;
    this._send("mode", option, "select", "select_option", { option }, t(this._lang, "mode"));
  };

  private _requestStop = (): void => {
    if (this._config?.confirm_stop === false) this._stop();
    else this._ask("stop");
  };

  private _stop(): void {
    this._confirm = null;
    this._toggle("simulation", false, t(this._lang, "ctl_simulation"));
  }

  private _ask(what: Confirm): void {
    this._confirm = what;
    // The question takes the focus, and Escape answers no.
    this.updateComplete.then(() => {
      const button = this.renderRoot.querySelector<HTMLElement>(".confirm .cancel");
      if (button) button.focus();
    });
  }

  private _confirmKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") this._confirm = null;
  };

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  protected render(): TemplateResult {
    try {
      const card = this._renderCard();
      this._lastError = undefined;
      return card;
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      if (this._lastError !== text) {
        this._lastError = text;
        console.error("LumaPresence: the card could not be drawn", error);
      }
      return html`<ha-card>
        <div class="notice" role="alert">
          <b>${t(this._lang, "render_error")}</b>
          <code>${text}</code>
        </div>
      </ha-card>`;
    }
  }

  private _renderCard(): TemplateResult {
    const hass = this.hass;
    const config = this._config;
    if (!hass || !config) return html``;
    const lang = this._lang;
    const luma = this._luma;
    if (!luma) {
      return html`<ha-card>
        <div class="notice">
          ${this._failed
            ? html`<b>${t(lang, "error")}</b>${t(lang, "error_hint")}`
            : t(lang, "loading")}
        </div>
      </ha-card>`;
    }
    const snap = snapshot(hass, luma, (key) => this._eid(key), this._history, this._now);
    const context: Context = {
      lang,
      snap,
      hideEmpty: config.hide_empty !== false,
      open: this._open,
      openId: this._moreInfo,
      mode: this._shown("mode", snap.mode),
      setMode: this._setMode,
      canStop: !!this._eid("simulation") && this._shown("simulation", snap.enabled) === true,
      requestStop: this._requestStop,
    };
    const tabbed = layoutOf(config) === "tabs";
    const drawn: Array<{ place: string; body: TemplateResult }> = [];
    for (const section of sectionsOf(config)) {
      if (section.hidden) continue;
      const body = this._renderSection(section, context);
      if (body) drawn.push({ place: tabbed ? tabOf(config, section.name) : "all", body });
    }
    const tabs = TABS.filter((tab) => drawn.some((item) => item.place === tab));
    const active = this._tab && tabs.indexOf(this._tab) >= 0 ? this._tab : tabs[0];
    return html`<ha-card class="status-${snap.status || "unknown"}">
      <div class="stack">
        ${drawn.filter((item) => item.place === "all").map((item) => item.body)}
        ${tabs.length
          ? html`<div class="tabs" role="tablist" @keydown=${this._tabKey}>
                ${tabs.map(
                  (tab) =>
                    html`<button
                      type="button"
                      role="tab"
                      id="tab-${tab}"
                      class="tab ${tab === active ? "active" : ""}"
                      aria-selected=${tab === active ? "true" : "false"}
                      aria-controls="panel"
                      tabindex=${tab === active ? "0" : "-1"}
                      @click=${() => (this._tab = tab)}
                    >
                      ${t(lang, `tab_${tab}` as TextKey)}
                    </button>`,
                )}
              </div>
              <div class="stack panel" id="panel" role="tabpanel" aria-labelledby="tab-${active}">
                ${drawn.filter((item) => item.place === active).map((item) => item.body)}
              </div>`
          : nothing}
      </div>
      ${this._renderConfirm(lang)}
      ${this._toast
        ? html`<div class="toast" role="alert">
            <span>${this._toast}</span>
            <button type="button" aria-label=${t(lang, "dismiss")} @click=${() => (this._toast = null)}>
              ×
            </button>
          </div>`
        : nothing}
    </ha-card>`;
  }

  private _tabKey = (event: KeyboardEvent): void => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const buttons = Array.prototype.slice.call(
      this.renderRoot.querySelectorAll(".tabs .tab"),
    ) as HTMLElement[];
    const index = buttons.indexOf(event.target as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    const next = buttons[(index + (event.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length];
    next.click();
    this.updateComplete.then(() => next.focus());
  };

  private _renderSection(section: Section, context: Context): TemplateResult | null {
    switch (section.name) {
      case "header":
        return renderHeader(context, section.variant);
      case "now":
        return renderNow(context, section.variant);
      case "figures":
        return renderFigures(context, section.variant);
      case "tonight":
        return renderTonight(context, section.variant);
      case "model":
        return renderModel(context, section.variant);
      case "learning":
        return renderLearning(context, section.variant);
      case "chips":
        return renderChips(context);
      case "controls":
        return this._renderControls(context, section.variant);
      case "message":
        return renderMessage(context);
      default:
        return null;
    }
  }

  private _renderConfirm(lang: string): TemplateResult | typeof nothing {
    if (!this._confirm) return nothing;
    const stop = this._confirm === "stop";
    return html`<div class="scrim" @click=${() => (this._confirm = null)}></div>
      <div
        class="confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-hint"
        @keydown=${this._confirmKey}
      >
        <b id="confirm-title">${t(lang, stop ? "confirm_stop" : "confirm_deterrence")}</b>
        <span id="confirm-hint">${t(lang, stop ? "confirm_stop_hint" : "confirm_deterrence_hint")}</span>
        <div class="confirm-buttons">
          <button type="button" class="cancel" @click=${() => (this._confirm = null)}>
            ${t(lang, "cancel")}
          </button>
          <button
            type="button"
            class="go"
            @click=${() => {
              if (stop) this._stop();
              else {
                this._confirm = null;
                this._send("test_deterrence", true, "button", "press", {}, t(lang, "ctl_test_deterrence"));
              }
            }}
          >
            ${t(lang, stop ? "stop" : "run_test")}
          </button>
        </div>
      </div>`;
  }

  // ------------------------------------------------------------------
  // Controls
  // ------------------------------------------------------------------

  private _switch(
    key: string,
    name: string,
    line: string,
    locked: boolean,
    onChange?: (on: boolean) => void,
  ): TemplateResult | typeof nothing {
    const state = this._entity(key);
    if (!state) return nothing;
    const on = this._shown(key, state.state === "on");
    const busy = this._busy(key);
    return html`<div class="switch-row ${busy ? "pending" : ""}">
      <div class="text" role="button" tabindex="0" @keydown=${activate} @click=${this._open(key)}>
        <span class="first">${name}</span>
        ${line ? html`<span class="second">${line}</span>` : nothing}
      </div>
      <button
        type="button"
        role="switch"
        class="toggle ${on ? "on" : ""}"
        data-key=${key}
        aria-checked=${on ? "true" : "false"}
        aria-label=${name}
        aria-busy=${busy ? "true" : "false"}
        ?disabled=${locked}
        @click=${() => (onChange ? onChange(!on) : this._toggle(key, !on, name))}
      >
        <i></i>
      </button>
    </div>`;
  }

  private _time(key: string, name: string, locked: boolean): TemplateResult | typeof nothing {
    const state = this._entity(key);
    if (!state) return nothing;
    const value = String(this._shown(key, state.state)).slice(0, 5);
    return html`<input
      type="time"
      class="time ${this._busy(key) ? "pending" : ""}"
      data-key=${key}
      aria-label=${name}
      .value=${value}
      ?disabled=${locked}
      @change=${(event: Event) => {
        const time = (event.target as HTMLInputElement).value;
        if (/^\d{2}:\d{2}/.test(time) && time.slice(0, 5) !== value) {
          this._send(key, time.slice(0, 5), "time", "set_value", { time: `${time.slice(0, 5)}:00` }, name);
        }
      }}
    />`;
  }

  private _stepper(key: string, name: string, locked: boolean): TemplateResult | typeof nothing {
    const state = this._entity(key);
    if (!state) return nothing;
    const lang = this._lang;
    const value = Number(this._shown(key, Number(state.state)));
    const minimum = Number(state.attributes.min ?? 0);
    const maximum = Number(state.attributes.max ?? 20);
    const step = Number(state.attributes.step) || 1;
    const set = (next: number): void => {
      const clamped = Math.min(Math.max(next, minimum), maximum);
      if (clamped !== value) this._send(key, clamped, "number", "set_value", { value: clamped }, name);
    };
    return html`<div class="setting ${this._busy(key) ? "pending" : ""}">
      <span class="setting-name" role="button" tabindex="0" @keydown=${activate} @click=${this._open(key)}
        >${name}</span
      >
      <span class="stepper" data-key=${key}>
        <button
          type="button"
          aria-label=${t(lang, "decrease", { name })}
          ?disabled=${locked || value <= minimum}
          @click=${() => set(value - step)}
        >
          −
        </button>
        <b aria-live="polite">${num(lang, value)}</b>
        <button
          type="button"
          aria-label=${t(lang, "increase", { name })}
          ?disabled=${locked || value >= maximum}
          @click=${() => set(value + step)}
        >
          +
        </button>
      </span>
    </div>`;
  }

  private _action(key: string, name: string, onPress?: () => void): TemplateResult | typeof nothing {
    if (!this._eid(key) || !this.hass?.states[this._eid(key)!]) return nothing;
    const busy = this._busy(key);
    return html`<button
      type="button"
      class="action ${busy ? "pending" : ""}"
      data-key=${key}
      aria-busy=${busy ? "true" : "false"}
      ?disabled=${busy}
      @click=${onPress || (() => this._send(key, true, "button", "press", {}, name))}
    >
      ${name}
    </button>`;
  }

  private _simulationLine(lang: string, snap: Snapshot, on: boolean): string {
    if (!on) return t(lang, "off");
    const by = this._entity("simulation")?.attributes.activated_by;
    const short = `alarm_short_${snap.alarm.state}`;
    if (by === "alarm" && snap.alarm.state) {
      return t(lang, "sim_by_alarm", {
        state: label(lang, short, snap.alarm.state.replace(/_/g, " ")),
      });
    }
    return t(lang, "on");
  }

  private _renderControls(context: Context, variant: string): TemplateResult | null {
    const { lang, snap } = context;
    const keys = controlsOf(this._config, variant);
    const has = (key: ControlKey): boolean => keys.indexOf(key) >= 0;
    const admin = this._admin;
    const locked = (key: ControlKey): boolean => !admin && ADMIN_ONLY.indexOf(key) >= 0;
    const present = (item: TemplateResult | typeof nothing): item is TemplateResult => item !== nothing;

    const switches: Array<TemplateResult | typeof nothing> = [];
    if (has("simulation")) {
      const on = this._shown("simulation", snap.enabled === true);
      switches.push(
        this._switch("simulation", t(lang, "ctl_simulation"), this._simulationLine(lang, snap, on), false, (next) =>
          next ? this._toggle("simulation", true, t(lang, "ctl_simulation")) : this._requestStop(),
        ),
      );
    }
    if (has("late_arrival")) {
      const { window } = snap;
      switches.push(
        this._switch(
          "late_arrival",
          t(lang, "ctl_late_arrival"),
          window.lateEnd !== null && window.end !== null
            ? t(lang, "late_line", { late: hm(window.lateEnd), end: hm(window.end) })
            : "",
          locked("late_arrival"),
        ),
      );
    }
    if (has("night_walks")) {
      const { sequences } = snap;
      switches.push(
        this._switch(
          "sequences",
          t(lang, "ctl_night_walks"),
          sequences.start === null
            ? ""
            : sequences.min !== null && sequences.max !== null
              ? t(lang, "walks_line", {
                  time: hm(sequences.start),
                  min: num(lang, sequences.min),
                  max: num(lang, sequences.max),
                })
              : t(lang, "walks_line_plain", { time: hm(sequences.start) }),
          locked("night_walks"),
        ),
      );
    }
    if (has("pause_learning")) {
      const paused = this._shown("learning_paused", snap.learning.paused === true);
      switches.push(
        this._switch(
          "learning_paused",
          t(lang, "ctl_pause_learning"),
          t(lang, paused ? "learning_line_paused" : "learning_line_on"),
          false,
        ),
      );
    }
    if (has("random_start_end")) {
      switches.push(
        this._switch(
          "delayed_start",
          t(lang, "ctl_random_start"),
          t(lang, "random_start_line"),
          locked("random_start_end"),
        ),
        this._switch(
          "delayed_end",
          t(lang, "ctl_random_end"),
          t(lang, "random_end_line"),
          locked("random_start_end"),
        ),
      );
    }
    if (has("keep_minimum")) {
      switches.push(
        this._switch(
          "keep_minimum",
          t(lang, "ctl_keep_minimum"),
          t(lang, "keep_minimum_line"),
          locked("keep_minimum"),
        ),
      );
    }

    const settings: Array<TemplateResult | typeof nothing> = [];
    if (has("window")) {
      const start = this._time("start_time", t(lang, "ctl_start_time"), locked("window"));
      const end = this._time("end_time", t(lang, "ctl_end_time"), locked("window"));
      if (present(start) || present(end)) {
        settings.push(
          html`<div class="setting">
            <span class="setting-name">${t(lang, "ctl_window")}</span>
            <span class="times">${start}<span class="arrow" aria-hidden="true">→</span>${end}</span>
          </div>`,
        );
      }
    }
    const single = (control: ControlKey, key: string, name: string): void => {
      if (!has(control)) return;
      const input = this._time(key, name, locked(control));
      if (present(input)) {
        settings.push(
          html`<div class="setting">
            <span class="setting-name">${name}</span><span class="times">${input}</span>
          </div>`,
        );
      }
    };
    single("late_end", "late_end_time", t(lang, "ctl_late_end"));
    single("sequence_start", "sequence_start_time", t(lang, "ctl_sequence_start"));
    if (has("max_lights")) {
      settings.push(this._stepper("max_lights", t(lang, "ctl_max_lights"), locked("max_lights")));
    }
    if (has("min_lights")) {
      settings.push(this._stepper("min_lights", t(lang, "ctl_min_lights"), locked("min_lights")));
    }
    const stopState = has("stop_behavior") ? this._entity("stop_behavior") : undefined;
    if (stopState) {
      const name = t(lang, "ctl_stop_behavior");
      const current = this._shown("stop_behavior", stopState.state);
      const options: string[] = Array.isArray(stopState.attributes.options)
        ? stopState.attributes.options
        : [current];
      settings.push(
        html`<div class="setting ${this._busy("stop_behavior") ? "pending" : ""}">
          <span class="setting-name">${name}</span>
          <select
            data-key="stop_behavior"
            aria-label=${name}
            ?disabled=${locked("stop_behavior")}
            @change=${(event: Event) => {
              const option = (event.target as HTMLSelectElement).value;
              this._send("stop_behavior", option, "select", "select_option", { option }, name);
            }}
          >
            ${options.map(
              (option) =>
                html`<option value=${option} ?selected=${option === current}>
                  ${label(lang, `stop_${option}`, option)}
                </option>`,
            )}
          </select>
        </div>`,
      );
    }

    const actions: Array<TemplateResult | typeof nothing> = [];
    if (has("dream_a_night")) actions.push(this._action("dream_night", t(lang, "ctl_dream_a_night")));
    if (has("test_walk")) actions.push(this._action("test_sequence", t(lang, "ctl_test_walk")));
    if (has("test_deterrence")) {
      actions.push(
        this._action("test_deterrence", t(lang, "ctl_test_deterrence"), () => this._ask("deterrence")),
      );
    }

    // The header already has the mode buttons: once is enough.
    const modes = has("mode") && snap.modes.length && !modeInHeader(this._config) ? snap.modes : [];
    const shownSwitches = switches.filter(present);
    const shownSettings = settings.filter(present);
    const shownActions = actions.filter(present);
    if (!modes.length && !shownSwitches.length && !shownSettings.length && !shownActions.length) {
      return null;
    }
    const someLocked = !admin && keys.some((key) => ADMIN_ONLY.indexOf(key) >= 0);
    return html`<section class="block controls">
      <div class="label"><span>${t(lang, "controls")}</span></div>
      ${modes.length
        ? html`<div
            class="modes wide ${this._busy("mode") ? "pending" : ""}"
            role="group"
            aria-label=${t(lang, "mode")}
          >
            ${modes.map(
              (option) =>
                html`<button
                  type="button"
                  class="mode ${context.mode === option ? "active" : ""}"
                  aria-pressed=${context.mode === option ? "true" : "false"}
                  @click=${() => this._setMode(option)}
                >
                  ${modeText(lang, option)}
                </button>`,
            )}
          </div>`
        : nothing}
      ${shownSwitches.length ? html`<div class="switches">${shownSwitches}</div>` : nothing}
      ${shownSettings.length ? html`<div class="settings">${shownSettings}</div>` : nothing}
      ${shownActions.length ? html`<div class="actions">${shownActions}</div>` : nothing}
      ${someLocked ? html`<p class="sub dim locked">${t(lang, "read_only")}</p>` : nothing}
    </section>`;
  }
}
