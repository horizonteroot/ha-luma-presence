/** Minimal types of what the card uses from Home Assistant and LumaPresence. */

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed?: string;
  last_updated?: string;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  language?: string;
  locale?: { language: string };
  config?: { language?: string };
  themes?: { darkMode?: boolean };
  user?: { is_admin?: boolean };
  callWS<T>(message: Record<string, unknown>): Promise<T>;
  callService(
    domain: string,
    service: string,
    data?: Record<string, unknown>,
  ): Promise<unknown>;
}

export type Facade = "front" | "rear" | "interior";

/** Answer of the `luma_presence/config` command. */
export interface LumaConfig {
  entry_id: string;
  title: string;
  version: string;
  /** Entity ID of every LumaPresence entity, by key. */
  entities: Record<string, string>;
  /** Simulation lights of each facade. */
  lights: Record<Facade, string[]>;
  alarm: { entity_id: string | null; control: boolean; activate_states: string[] };
}

export interface EntryInfo {
  entry_id: string;
  title: string;
}

export type Theme = "glass" | "auto";
export type LanguageOption = "auto" | "es" | "en";
export type Preset = "facade" | "clock" | "insight" | "custom";
export type Layout = "stack" | "tabs";
export type Tab = "tonight" | "model" | "learning";
/** Where a section goes with the tabs layout: a tab, or above them. */
export type TabPlace = Tab | "all";

export type SectionName =
  | "header"
  | "now"
  | "figures"
  | "tonight"
  | "model"
  | "learning"
  | "chips"
  | "controls"
  | "message";

/** One section of the card, in the order it is drawn. */
export interface Section {
  name: SectionName;
  variant: string;
  hidden: boolean;
}

export type ControlKey =
  | "simulation"
  | "mode"
  | "late_arrival"
  | "night_walks"
  | "pause_learning"
  | "window"
  | "late_end"
  | "sequence_start"
  | "max_lights"
  | "min_lights"
  | "stop_behavior"
  | "random_start_end"
  | "keep_minimum"
  | "dream_a_night"
  | "test_walk"
  | "test_deterrence";

export interface CardConfig {
  type: string;
  entry_id?: string;
  preset?: Preset;
  layout?: Layout;
  hide_empty?: boolean;
  /** `- header: compact`, in order; `hidden: true` keeps a section switched off. */
  sections?: unknown[];
  /** Tab of a section with the tabs layout, by section name. */
  tabs?: Record<string, string>;
  controls?: string[];
  confirm_stop?: boolean;
  theme?: Theme;
  language?: LanguageOption;
  animations?: boolean;
  /** Entities that replace the ones found from the config entry, by key. */
  entities?: Record<string, string>;
}

/** A span of time, in ms since the epoch. */
export type Span = [start: number, end: number];
