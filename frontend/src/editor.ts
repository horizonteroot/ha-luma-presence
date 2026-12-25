/** Visual editor of the card: presets, sections, controls and appearance. */

import { LitElement, css, html, nothing, svg, type TemplateResult } from "lit";

import {
  CONTROL_KEYS,
  PRESETS,
  PRESET_NAMES,
  QUICK_CONTROLS,
  SECTION_NAMES,
  TAB_PLACES,
  VARIANTS,
  DEFAULT_TABS,
  controlsOf,
  modeInHeader,
  layoutOf,
  presetOf,
  sectionsOf,
  sectionsToYaml,
  tabOf,
} from "./config";
import { fetchEntries } from "./data";
import { resolveLanguage, t, type TextKey } from "./i18n";
import type {
  CardConfig,
  ControlKey,
  EntryInfo,
  HomeAssistant,
  Layout,
  Preset,
  Section,
  SectionName,
} from "./types";

type AnyConfig = Record<string, any>;

const LANGUAGES = ["auto", "es", "en"];
/** Options and the value they have when they are left out of the YAML. */
const DEFAULTS: AnyConfig = {
  theme: "glass",
  language: "auto",
  hide_empty: true,
  confirm_stop: true,
  animations: true,
};
/** Entities that can be replaced, by key, and the domain of each. */
const OVERRIDES: Array<[key: string, domain: string]> = [
  ["status", "sensor"],
  ["simulation", "switch"],
  ["mode", "select"],
  ["context", "sensor"],
  ["realism", "sensor"],
  ["model", "sensor"],
  ["learning_days", "sensor"],
  ["learning_active", "binary_sensor"],
  ["learning_lights", "sensor"],
  ["simulation_lights", "sensor"],
  ["tonight_plan", "sensor"],
  ["next_event", "sensor"],
  ["next_sequence", "sensor"],
  ["sequence_running", "binary_sensor"],
  ["last_deterrence", "sensor"],
  ["late_arrival", "switch"],
  ["sequences", "switch"],
  ["learning_paused", "switch"],
  ["delayed_start", "switch"],
  ["delayed_end", "switch"],
  ["keep_minimum", "switch"],
  ["start_time", "time"],
  ["end_time", "time"],
  ["late_end_time", "time"],
  ["sequence_start_time", "time"],
  ["max_lights", "number"],
  ["min_lights", "number"],
  ["dream_min_score", "number"],
  ["dream_min_days", "number"],
  ["stop_behavior", "select"],
  ["dream_night", "button"],
  ["test_sequence", "button"],
  ["test_deterrence", "button"],
];

/** A sketch of each preset, for its card in "Start from". */
const THUMBNAILS: Record<Preset, TemplateResult> = {
  facade: svg`<rect x="6" y="6" width="84" height="30" rx="6" class="sky"></rect>
    <path d="M34 34V22l14-9 14 9v12z" class="house"></path>
    <rect x="40" y="24" width="5" height="6" rx="1" class="lit"></rect>
    <rect x="51" y="24" width="5" height="6" rx="1" class="lit"></rect>
    <circle cx="78" cy="14" r="4" class="moon"></circle>
    <rect x="6" y="40" width="40" height="12" rx="4" class="box"></rect>
    <rect x="50" y="40" width="40" height="12" rx="4" class="box"></rect>
    <rect x="6" y="56" width="84" height="6" rx="3" class="bar"></rect>`,
  clock: svg`<circle cx="48" cy="26" r="19" class="ringtrack"></circle>
    <path d="M32.500 15A19 19 0 0 1 60 11.300" class="arc"></path>
    <path d="M48 26V12" class="hand"></path>
    <rect x="6" y="50" width="26" height="12" rx="4" class="box"></rect>
    <rect x="35" y="50" width="26" height="12" rx="4" class="box"></rect>
    <rect x="64" y="50" width="26" height="12" rx="4" class="box"></rect>`,
  insight: svg`<rect x="6" y="6" width="84" height="10" rx="5" class="box"></rect>
    <rect x="8" y="8" width="26" height="6" rx="3" class="lit"></rect>
    <circle cx="26" cy="40" r="13" class="ringtrack"></circle>
    <path d="M26 27a13 13 0 1 1-12.400 9" class="arc"></path>
    <rect x="48" y="26" width="42" height="12" rx="4" class="indigo"></rect>
    <rect x="48" y="42" width="42" height="12" rx="4" class="lilac"></rect>`,
  custom: svg`<rect x="6" y="6" width="84" height="16" rx="5" class="dashed"></rect>
    <rect x="6" y="26" width="40" height="16" rx="5" class="dashed"></rect>
    <rect x="50" y="26" width="40" height="16" rx="5" class="dashed"></rect>
    <rect x="6" y="46" width="84" height="16" rx="5" class="dashed"></rect>
    <path d="M48 49v10M43 54h10" class="plus"></path>`,
};

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

export class LumaPresenceCardEditor extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _entries: { state: true },
    _view: { state: true },
    _adding: { state: true },
    _drag: { state: true },
    _over: { state: true },
    _codeError: { state: true },
  };

  hass?: HomeAssistant;
  protected _config: AnyConfig = {};
  protected _entries?: EntryInfo[];
  protected _view: "visual" | "code" = "visual";
  protected _adding = false;
  /** Row being dragged and the place it would be dropped at. */
  protected _drag: number | null = null;
  protected _over: number | null = null;
  protected _codeError = false;
  private _asked = false;

  setConfig(config: AnyConfig): void {
    this._config = { ...config };
  }

  protected willUpdate(): void {
    if (this.hass && !this._asked) {
      this._asked = true;
      fetchEntries(this.hass)
        .then((entries) => (this._entries = entries))
        .catch(() => (this._entries = []));
    }
  }

  /** The editor speaks the language of the card it edits. */
  private get _lang(): string {
    return resolveLanguage(this.hass, this._config.language);
  }

  private _emit(config: AnyConfig): void {
    this._config = config;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _set(key: string, value: unknown): void {
    const config: AnyConfig = { ...this._config };
    // The defaults are left out: the YAML stays short.
    if (value === "" || value === undefined || value === null || value === DEFAULTS[key]) {
      delete config[key];
    } else config[key] = value;
    this._emit(config);
  }

  private _setEntity(key: string, value: unknown): void {
    const config: AnyConfig = { ...this._config };
    const entities: Record<string, string> = { ...(config.entities || {}) };
    if (typeof value === "string" && value.trim()) entities[key] = value.trim();
    else delete entities[key];
    if (Object.keys(entities).length) config.entities = entities;
    else delete config.entities;
    this._emit(config);
  }

  // ------------------------------------------------------------------
  // Presets, layout and sections
  // ------------------------------------------------------------------

  private _sections(): Section[] {
    return sectionsOf(this._config as CardConfig);
  }

  /** Start again from a preset: its sections, its layout and its tabs. */
  private _pickPreset(preset: Preset): void {
    const config: AnyConfig = { ...this._config };
    if (preset === "custom") {
      // The sections on screen become the user's own.
      config.sections = sectionsToYaml(this._sections());
      if (layoutOf(this._config as CardConfig) !== "stack") config.layout = "tabs";
      else delete config.layout;
      config.preset = "custom";
    } else {
      delete config.sections;
      delete config.layout;
      delete config.tabs;
      if (preset === "facade") delete config.preset;
      else config.preset = preset;
    }
    this._emit(config);
  }

  /** Any change to the sections makes the card a custom one. */
  private _writeSections(sections: Section[]): void {
    const config: AnyConfig = { ...this._config };
    // The layout of the preset the card came from is kept.
    const layout = layoutOf(this._config as CardConfig);
    config.sections = sectionsToYaml(sections);
    config.preset = "custom";
    if (layout === "tabs") config.layout = "tabs";
    else delete config.layout;
    this._emit(config);
  }

  private _setLayout(layout: Layout): void {
    const config: AnyConfig = { ...this._config };
    const preset = presetOf(config as CardConfig);
    const usual = preset === "custom" ? "stack" : PRESETS[preset].layout;
    if (layout === usual) delete config.layout;
    else config.layout = layout;
    this._emit(config);
  }

  private _setTab(name: SectionName, place: string): void {
    const config: AnyConfig = { ...this._config };
    const tabs: Record<string, string> = { ...(config.tabs || {}) };
    if (place === DEFAULT_TABS[name]) delete tabs[name];
    else tabs[name] = place;
    if (Object.keys(tabs).length) config.tabs = tabs;
    else delete config.tabs;
    this._emit(config);
  }

  private _change(index: number, change: Partial<Section>): void {
    const sections = this._sections();
    sections[index] = { ...sections[index], ...change };
    this._writeSections(sections);
  }

  private _move(from: number, to: number): void {
    const sections = this._sections();
    if (to < 0 || to >= sections.length || from === to) return;
    const [moved] = sections.splice(from, 1);
    sections.splice(to, 0, moved);
    this._writeSections(sections);
    // The button that moved the row keeps the focus on its new place.
    this.updateComplete.then(() => {
      const rows = this.renderRoot.querySelectorAll<HTMLElement>(".row");
      const button = rows[to]?.querySelector<HTMLElement>(to < from ? ".up" : ".down");
      const other = rows[to]?.querySelector<HTMLElement>(to < from ? ".down" : ".up");
      if (button && !(button as HTMLButtonElement).disabled) button.focus();
      else if (other) other.focus();
    });
  }

  private _remove(index: number): void {
    const sections = this._sections();
    sections.splice(index, 1);
    this._writeSections(sections);
  }

  /** What "Add section" offers: every section with a variant not used yet. */
  private _addable(): Array<[SectionName, string]> {
    const sections = this._sections();
    const offers: Array<[SectionName, string]> = [];
    for (const name of SECTION_NAMES) {
      const free = VARIANTS[name].find(
        (variant) => !sections.some((item) => item.name === name && item.variant === variant),
      );
      if (free) offers.push([name, free]);
    }
    return offers;
  }

  private _add(name: SectionName, variant: string): void {
    this._adding = false;
    this._writeSections([...this._sections(), { name, variant, hidden: false }]);
  }

  // Dragging a row by its handle: the pointer is followed over the list.
  private _dragStart(event: PointerEvent, index: number): void {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    try {
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    } catch {
      // Not every browser captures synthetic pointers.
    }
    this._drag = index;
    this._over = index;
  }

  private _dragMove(event: PointerEvent): void {
    if (this._drag === null) return;
    const rows = Array.prototype.slice.call(
      this.renderRoot.querySelectorAll(".row"),
    ) as HTMLElement[];
    // The row under the pointer is where the dragged one lands.
    let over = rows.length - 1;
    for (let index = 0; index < rows.length; index++) {
      if (event.clientY < rows[index].getBoundingClientRect().bottom) {
        over = index;
        break;
      }
    }
    this._over = over;
  }

  private _dragEnd(): void {
    const from = this._drag;
    const to = this._over;
    this._drag = null;
    this._over = null;
    if (from !== null && to !== null && from !== to) {
      const sections = this._sections();
      const [moved] = sections.splice(from, 1);
      sections.splice(to, 0, moved);
      this._writeSections(sections);
    }
  }

  // ------------------------------------------------------------------
  // Controls
  // ------------------------------------------------------------------

  private _controlsVariant(): string {
    const section = this._sections().find((item) => item.name === "controls");
    return section ? section.variant : "quick";
  }

  private _toggleControl(key: ControlKey, on: boolean): void {
    const variant = this._controlsVariant();
    const shown = controlsOf(this._config as CardConfig, variant);
    const next = CONTROL_KEYS.filter((item) => (item === key ? on : shown.indexOf(item) >= 0));
    const usual = variant === "full" ? CONTROL_KEYS : QUICK_CONTROLS;
    const config: AnyConfig = { ...this._config };
    if (sameList(next, usual)) delete config.controls;
    else config.controls = next;
    this._emit(config);
  }

  // ------------------------------------------------------------------
  // Fields
  // ------------------------------------------------------------------

  private _entrySelector(): TemplateResult {
    const lang = this._lang;
    const label = t(lang, "ed_entry");
    if (customElements.get("ha-selector")) {
      return html`<ha-selector
        .hass=${this.hass}
        .selector=${{ config_entry: { integration: "luma_presence" } }}
        .value=${this._config.entry_id}
        .label=${label}
        .required=${false}
        @value-changed=${(event: CustomEvent) => {
          event.stopPropagation();
          this._set("entry_id", event.detail.value);
        }}
      ></ha-selector>`;
    }
    const entries = this._entries || [];
    return html`<label class="field">
      <span>${label}</span>
      <select
        data-key="entry_id"
        @change=${(event: Event) => this._set("entry_id", (event.target as HTMLSelectElement).value)}
      >
        <option value="" ?selected=${!this._config.entry_id}>
          ${entries.length === 1 ? `${entries[0].title} ${t(lang, "ed_only_entry")}` : "—"}
        </option>
        ${entries.map(
          (entry) =>
            html`<option value=${entry.entry_id} ?selected=${entry.entry_id === this._config.entry_id}>
              ${entry.title}
            </option>`,
        )}
      </select>
    </label>`;
  }

  private _select(key: string, label: TextKey, options: Array<[string, TextKey]>): TemplateResult {
    const lang = this._lang;
    const current = this._config[key] ?? DEFAULTS[key];
    return html`<label class="field">
      <span>${t(lang, label)}</span>
      <select
        data-key=${key}
        @change=${(event: Event) => this._set(key, (event.target as HTMLSelectElement).value)}
      >
        ${options.map(
          ([value, text]) =>
            html`<option value=${value} ?selected=${current === value}>${t(lang, text)}</option>`,
        )}
      </select>
    </label>`;
  }

  /** A real switch for an on/off option, with its help under the name. */
  private _switch(key: string, hint?: TextKey): TemplateResult {
    const lang = this._lang;
    const on = (this._config[key] ?? DEFAULTS[key]) === true;
    const name = t(lang, `ed_${key}` as TextKey);
    return html`<div class="option">
      <span class="option-text">
        <span>${name}</span>
        ${hint ? html`<small>${t(lang, hint)}</small>` : nothing}
      </span>
      <button
        type="button"
        role="switch"
        class="toggle ${on ? "on" : ""}"
        data-key=${key}
        aria-checked=${on ? "true" : "false"}
        aria-label=${name}
        @click=${() => this._set(key, !on)}
      >
        <i></i>
      </button>
    </div>`;
  }

  private _entityField(key: string, domain: string): TemplateResult {
    const value: string = (this._config.entities || {})[key] || "";
    if (customElements.get("ha-selector")) {
      return html`<ha-selector
        .hass=${this.hass}
        .selector=${{ entity: { domain } }}
        .value=${value || undefined}
        .label=${key}
        .required=${false}
        @value-changed=${(event: CustomEvent) => {
          event.stopPropagation();
          this._setEntity(key, event.detail.value);
        }}
      ></ha-selector>`;
    }
    return html`<label class="field">
      <span>${key}</span>
      <input
        type="text"
        data-entity=${key}
        placeholder=${`${domain}.…`}
        .value=${value}
        @change=${(event: Event) => this._setEntity(key, (event.target as HTMLInputElement).value)}
      />
    </label>`;
  }

  private _renderRow(section: Section, index: number, count: number, tabbed: boolean): TemplateResult {
    const lang = this._lang;
    const name = t(lang, `sec_${section.name}` as TextKey);
    const variants = VARIANTS[section.name];
    const dragging = this._drag === index;
    const target = this._drag !== null && this._over === index && !dragging;
    return html`<li
      class="row ${section.hidden ? "off" : ""} ${dragging ? "dragging" : ""} ${target
        ? this._over! > this._drag!
          ? "drop-after"
          : "drop-before"
        : ""}"
      data-section=${section.name}
    >
      <span
        class="handle"
        role="img"
        aria-label=${t(lang, "ed_drag", { name })}
        title=${t(lang, "ed_drag", { name })}
        @pointerdown=${(event: PointerEvent) => this._dragStart(event, index)}
        @pointermove=${(event: PointerEvent) => this._dragMove(event)}
        @pointerup=${() => this._dragEnd()}
        @pointercancel=${() => {
          this._drag = null;
          this._over = null;
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 6h.010M15 6h.010M9 12h.010M15 12h.010M9 18h.010M15 18h.010"></path>
        </svg>
      </span>
      <span class="arrows">
        <button
          type="button"
          class="up"
          aria-label=${t(lang, "ed_move_up", { name })}
          title=${t(lang, "ed_move_up", { name })}
          ?disabled=${index === 0}
          @click=${() => this._move(index, index - 1)}
        >
          ▲
        </button>
        <button
          type="button"
          class="down"
          aria-label=${t(lang, "ed_move_down", { name })}
          title=${t(lang, "ed_move_down", { name })}
          ?disabled=${index === count - 1}
          @click=${() => this._move(index, index + 1)}
        >
          ▼
        </button>
      </span>
      <span class="row-main">
        <span class="row-name">${name}</span>
        ${variants.length > 1
          ? html`<span class="variants" role="group" aria-label=${name}>
              ${variants.map(
                (variant) =>
                  html`<button
                    type="button"
                    class="variant ${variant === section.variant ? "active" : ""}"
                    aria-pressed=${variant === section.variant ? "true" : "false"}
                    @click=${() => this._change(index, { variant })}
                  >
                    ${t(lang, `var_${variant}` as TextKey)}
                  </button>`,
              )}
            </span>`
          : nothing}
        ${tabbed
          ? html`<select
              class="tab-select"
              aria-label=${t(lang, "ed_tab", { name })}
              @change=${(event: Event) =>
                this._setTab(section.name, (event.target as HTMLSelectElement).value)}
            >
              ${TAB_PLACES.map(
                (place) =>
                  html`<option
                    value=${place}
                    ?selected=${tabOf(this._config as CardConfig, section.name) === place}
                  >
                    ${t(lang, `tab_${place}` as TextKey)}
                  </option>`,
              )}
            </select>`
          : nothing}
      </span>
      <button
        type="button"
        role="switch"
        class="onoff ${section.hidden ? "" : "on"}"
        aria-checked=${section.hidden ? "false" : "true"}
        aria-label=${t(lang, "ed_show", { name })}
        @click=${() => this._change(index, { hidden: !section.hidden })}
      >
        ${t(lang, section.hidden ? "off" : "on")}
      </button>
      <button
        type="button"
        class="remove"
        aria-label=${t(lang, "ed_remove", { name })}
        title=${t(lang, "ed_remove", { name })}
        @click=${() => this._remove(index)}
      >
        ×
      </button>
    </li>`;
  }

  private _renderControls(): TemplateResult | typeof nothing {
    const sections = this._sections();
    if (!sections.some((section) => section.name === "controls")) return nothing;
    const lang = this._lang;
    const shown = controlsOf(this._config as CardConfig, this._controlsVariant());
    const inHeader = modeInHeader(this._config as CardConfig);
    return html`<details class="group" open>
      <summary>${t(lang, "ed_controls")}</summary>
      <p class="hint">${t(lang, "ed_controls_hint")}</p>
      <div class="checks">
        ${CONTROL_KEYS.map(
          (key) =>
            html`<label class="check">
              <input
                type="checkbox"
                data-control=${key}
                .checked=${shown.indexOf(key) >= 0}
                @change=${(event: Event) =>
                  this._toggleControl(key, (event.target as HTMLInputElement).checked)}
              />
              <span
                >${t(lang, `ctl_${key}` as TextKey)}${key === "mode" && inHeader
                  ? html` <small class="note">${t(lang, "ed_in_header")}</small>`
                  : nothing}</span
              >
            </label>`,
        )}
      </div>
      ${this._switch("confirm_stop")}
    </details>`;
  }

  private _renderCode(): TemplateResult {
    const lang = this._lang;
    if (customElements.get("ha-yaml-editor")) {
      return html`<p class="hint">${t(lang, "ed_code_hint")}</p>
        <ha-yaml-editor
          .hass=${this.hass}
          .defaultValue=${this._config}
          @value-changed=${(event: CustomEvent) => {
            event.stopPropagation();
            this._codeError = event.detail.isValid === false;
            const value = event.detail.value;
            if (event.detail.isValid !== false && value && typeof value === "object") {
              this._emit(value);
            }
          }}
        ></ha-yaml-editor>
        ${this._codeError ? html`<p class="hint error">${t(lang, "ed_code_invalid")}</p>` : nothing}`;
    }
    // Outside Home Assistant there is no YAML editor: the same config, as JSON.
    return html`<p class="hint">${t(lang, "ed_code_hint")}</p>
      <textarea
        class="code"
        spellcheck="false"
        aria-label=${t(lang, "ed_code")}
        .value=${JSON.stringify(this._config, null, 2)}
        @change=${(event: Event) => {
          try {
            const value = JSON.parse((event.target as HTMLTextAreaElement).value);
            this._codeError = false;
            if (value && typeof value === "object") this._emit(value);
          } catch {
            this._codeError = true;
          }
        }}
      ></textarea>
      ${this._codeError ? html`<p class="hint error">${t(lang, "ed_code_invalid")}</p>` : nothing}`;
  }

  protected render(): TemplateResult {
    if (!this.hass) return html``;
    const lang = this._lang;
    const config = this._config;
    const preset = presetOf(config as CardConfig);
    const layout = layoutOf(config as CardConfig);
    const sections = this._sections();
    const addable = this._addable();
    return html`<div class="form">
      <div class="views" role="tablist">
        ${(["visual", "code"] as const).map(
          (view) =>
            html`<button
              type="button"
              role="tab"
              class="view ${this._view === view ? "active" : ""}"
              aria-selected=${this._view === view ? "true" : "false"}
              data-view=${view}
              @click=${() => (this._view = view)}
            >
              ${t(lang, `ed_${view}` as TextKey)}
            </button>`,
        )}
      </div>
      ${this._view === "code"
        ? this._renderCode()
        : html`${this._entrySelector()}
            <div class="group plain">
              <span class="legend">${t(lang, "ed_start_from")}</span>
              <div class="presets" role="group" aria-label=${t(lang, "ed_start_from")}>
                ${PRESET_NAMES.map(
                  (name) =>
                    html`<button
                      type="button"
                      class="preset ${preset === name ? "active" : ""}"
                      data-preset=${name}
                      aria-pressed=${preset === name ? "true" : "false"}
                      @click=${() => this._pickPreset(name)}
                    >
                      <svg viewBox="0 0 96 68" aria-hidden="true">${THUMBNAILS[name]}</svg>
                      <b>${t(lang, `ed_preset_${name}` as TextKey)}</b>
                      <small>${t(lang, `ed_preset_${name}_hint` as TextKey)}</small>
                    </button>`,
                )}
              </div>
            </div>
            <div class="group plain">
              <span class="legend">${t(lang, "ed_layout")}</span>
              <div class="segments" role="group" aria-label=${t(lang, "ed_layout")}>
                ${(["stack", "tabs"] as const).map(
                  (item) =>
                    html`<button
                      type="button"
                      class="segment ${layout === item ? "active" : ""}"
                      data-layout=${item}
                      aria-pressed=${layout === item ? "true" : "false"}
                      @click=${() => this._setLayout(item)}
                    >
                      <b>${t(lang, `ed_layout_${item}` as TextKey)}</b>
                      <small>${t(lang, `ed_layout_${item}_hint` as TextKey)}</small>
                    </button>`,
                )}
              </div>
              ${this._switch("hide_empty", "ed_hide_empty_hint")}
            </div>
            <div class="group plain">
              <span class="legend">${t(lang, "ed_sections")}</span>
              <p class="hint">${t(lang, "ed_sections_hint")}</p>
              <ol class="rows">
                ${sections.map((section, index) =>
                  this._renderRow(section, index, sections.length, layout === "tabs"),
                )}
              </ol>
              <div class="adder">
                <button
                  type="button"
                  class="add"
                  aria-haspopup="true"
                  aria-expanded=${this._adding ? "true" : "false"}
                  ?disabled=${!addable.length}
                  title=${addable.length ? "" : t(lang, "ed_add_none")}
                  @click=${() => (this._adding = !this._adding)}
                >
                  + ${t(lang, "ed_add")}
                </button>
                ${this._adding && addable.length
                  ? html`<div class="menu" role="menu">
                      ${addable.map(
                        ([name, variant]) =>
                          html`<button
                            type="button"
                            role="menuitem"
                            data-add=${name}
                            @click=${() => this._add(name, variant)}
                          >
                            ${t(lang, `sec_${name}` as TextKey)}
                            ${VARIANTS[name].length > 1
                              ? html`<small>${t(lang, `var_${variant}` as TextKey)}</small>`
                              : nothing}
                          </button>`,
                      )}
                    </div>`
                  : nothing}
              </div>
            </div>
            ${this._renderControls()}
            <div class="group plain">
              <span class="legend">${t(lang, "ed_appearance")}</span>
              <div class="pair">
                ${this._select("theme", "ed_theme", [
                  ["glass", "ed_theme_glass"],
                  ["auto", "ed_theme_auto"],
                ])}
                ${this._select(
                  "language",
                  "ed_language",
                  LANGUAGES.map((code) => [code, `ed_language_${code}` as TextKey] as [string, TextKey]),
                )}
              </div>
              ${this._switch("animations", "ed_animations_hint")}
            </div>
            <details
              class="group"
              ?open=${Boolean(config.entities && Object.keys(config.entities).length)}
            >
              <summary>${t(lang, "ed_entities")}</summary>
              <p class="hint">${t(lang, "ed_entities_hint")}</p>
              <div class="entities">
                ${OVERRIDES.map(([key, domain]) => this._entityField(key, domain))}
              </div>
            </details>`}
    </div>`;
  }

  static styles = css`
    :host {
      --ed-amber: #f5b84a;
      --ed-on-amber: #1c1404;
      --ed-line: var(--divider-color, rgba(127, 127, 127, 0.4));
      --ed-fill: var(--input-fill-color, var(--secondary-background-color, rgba(127, 127, 127, 0.1)));
    }
    * {
      box-sizing: border-box;
    }
    .form {
      display: grid;
      gap: 16px;
      color: var(--primary-text-color);
      font-size: 14px;
    }
    button,
    select,
    input,
    textarea {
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
    }
    button:disabled {
      cursor: default;
      opacity: 0.4;
    }
    button:focus-visible,
    select:focus-visible,
    input:focus-visible,
    textarea:focus-visible,
    summary:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }
    small,
    .hint,
    .legend,
    .field > span {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .hint {
      margin: 0;
    }
    .hint.error {
      color: var(--error-color, #db4437);
    }
    .views,
    .segments {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      gap: 4px;
      padding: 4px;
      border-radius: 12px;
      background: var(--ed-fill);
    }
    .view,
    .segment {
      padding: 8px 10px;
      border-radius: 9px;
      text-align: center;
      font-weight: 600;
    }
    .segment b,
    .segment small {
      display: block;
    }
    .view.active,
    .segment.active,
    .variant.active,
    .onoff.on {
      color: var(--ed-on-amber);
      background: var(--ed-amber);
    }
    .segment.active small {
      color: var(--ed-on-amber);
    }
    .group {
      display: grid;
      gap: 10px;
      border: 1px solid var(--ed-line);
      border-radius: 12px;
      padding: 12px;
    }
    .legend {
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    .presets {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    @media (max-width: 520px) {
      .presets {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .preset {
      display: block;
      padding: 8px;
      border-radius: 12px;
      border: 2px solid var(--ed-line);
      background: var(--ed-fill);
    }
    .preset.active {
      border-color: var(--ed-amber);
    }
    .preset svg {
      display: block;
      width: 100%;
      height: auto;
      margin-bottom: 6px;
      border-radius: 8px;
      background: #0d1729;
    }
    .preset b,
    .preset small {
      display: block;
    }
    .preset .sky {
      fill: #13233f;
    }
    .preset .house {
      fill: #22324f;
    }
    .preset .lit,
    .preset .moon {
      fill: #ffcc6b;
    }
    .preset .box {
      fill: #1d2d45;
    }
    .preset .bar {
      fill: #f5b84a;
      opacity: 0.5;
    }
    .preset .ringtrack {
      fill: none;
      stroke: #243249;
      stroke-width: 5;
    }
    .preset .arc {
      fill: none;
      stroke: #f5b84a;
      stroke-width: 5;
      stroke-linecap: round;
    }
    .preset .hand,
    .preset .plus {
      fill: none;
      stroke: #eef2f8;
      stroke-width: 2;
      stroke-linecap: round;
    }
    .preset .indigo {
      fill: #8b9cff;
      opacity: 0.6;
    }
    .preset .lilac {
      fill: #c084fc;
      opacity: 0.6;
    }
    .preset .dashed {
      fill: none;
      stroke: #93a0b6;
      stroke-width: 1.5;
      stroke-dasharray: 4 3;
    }
    .option {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      min-height: 40px;
    }
    .option-text span,
    .option-text small {
      display: block;
    }
    .toggle {
      position: relative;
      width: 46px;
      height: 28px;
      border-radius: 999px;
      background: var(--ed-fill);
      border: 1px solid var(--ed-line);
    }
    .toggle i {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--secondary-text-color, #888);
      transition: transform 0.15s;
    }
    .toggle.on {
      background: var(--ed-amber);
      border-color: var(--ed-amber);
    }
    .toggle.on i {
      transform: translateX(18px);
      background: #fff;
    }
    .rows {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 6px;
    }
    .row {
      display: grid;
      grid-template-columns: auto auto minmax(0, 1fr) auto auto;
      align-items: center;
      gap: 8px;
      padding: 8px;
      border-radius: 12px;
      background: var(--ed-fill);
      border: 1px solid transparent;
    }
    .row.off .row-main {
      opacity: 0.5;
    }
    .row.dragging {
      opacity: 0.5;
      border-color: var(--ed-amber);
    }
    .row.drop-before {
      box-shadow: 0 -3px 0 var(--ed-amber);
    }
    .row.drop-after {
      box-shadow: 0 3px 0 var(--ed-amber);
    }
    .handle {
      display: grid;
      place-items: center;
      width: 28px;
      height: 36px;
      cursor: grab;
      touch-action: none;
      color: var(--secondary-text-color);
    }
    .handle svg {
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.6;
      stroke-linecap: round;
    }
    .arrows {
      display: grid;
      gap: 2px;
    }
    .arrows button {
      width: 28px;
      height: 20px;
      border-radius: 6px;
      font-size: 10px;
      text-align: center;
      color: var(--secondary-text-color);
    }
    .row-main {
      display: grid;
      gap: 6px;
      min-width: 0;
    }
    .row-name {
      font-weight: 600;
    }
    .variants {
      display: flex;
      flex-wrap: wrap;
      margin: -3px;
    }
    .variant {
      margin: 3px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      border: 1px solid var(--ed-line);
    }
    .variant.active {
      border-color: var(--ed-amber);
    }
    .onoff {
      min-width: 46px;
      padding: 6px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      border: 1px solid var(--ed-line);
    }
    .onoff.on {
      border-color: var(--ed-amber);
    }
    .remove {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      font-size: 18px;
      line-height: 1;
      text-align: center;
      color: var(--secondary-text-color);
    }
    .adder {
      position: relative;
    }
    .add {
      padding: 8px 14px;
      border-radius: 999px;
      font-weight: 600;
      border: 1px dashed var(--ed-line);
    }
    .menu {
      display: grid;
      gap: 2px;
      margin-top: 6px;
      padding: 6px;
      border-radius: 12px;
      border: 1px solid var(--ed-line);
      background: var(--card-background-color, var(--ed-fill));
    }
    .menu button {
      padding: 8px 10px;
      border-radius: 8px;
    }
    .menu button:hover {
      background: var(--ed-fill);
    }
    .menu small {
      margin-left: 6px;
    }
    .field {
      display: grid;
      gap: 6px;
    }
    .pair {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    input[type="text"],
    select,
    textarea {
      font-size: 14px;
      color: var(--primary-text-color);
      background: var(--ed-fill);
      border: 1px solid var(--ed-line);
      border-radius: 8px;
      padding: 10px 12px;
      min-height: 42px;
      width: 100%;
    }
    .tab-select {
      min-height: 34px;
      padding: 4px 8px;
      max-width: 170px;
    }
    textarea.code {
      min-height: 280px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
      resize: vertical;
    }
    .checks {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 6px 12px;
    }
    .check {
      display: grid;
      grid-template-columns: auto 1fr;
      align-items: center;
      gap: 8px;
      min-height: 32px;
      cursor: pointer;
    }
    .check .note {
      display: block;
      font-size: 11px;
      color: var(--ed-muted);
    }
    .check input {
      width: 18px;
      height: 18px;
      accent-color: var(--ed-amber);
    }
    summary {
      cursor: pointer;
      font-weight: 600;
    }
    .entities {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 12px;
    }
  `;
}
