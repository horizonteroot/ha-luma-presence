/** The options of the card: presets, sections, tabs and controls. */

import type {
  CardConfig,
  ControlKey,
  Layout,
  Preset,
  Section,
  SectionName,
  Tab,
  TabPlace,
} from "./types";

/** Every section and its variants; the first one is the default. */
export const VARIANTS: Record<SectionName, string[]> = {
  header: ["compact", "mode_pills"],
  now: ["facade", "clock", "status_strip"],
  figures: ["gauges", "tiles", "ring"],
  tonight: ["timeline", "facades", "clock"],
  model: ["weekday_weekend", "rhythm"],
  learning: ["tiles", "breakdown"],
  chips: ["chips"],
  controls: ["quick", "full"],
  message: ["message"],
};
export const SECTION_NAMES = Object.keys(VARIANTS) as SectionName[];

export const TABS: Tab[] = ["tonight", "model", "learning"];
export const TAB_PLACES: TabPlace[] = ["all", ...TABS];
/** Where each section goes with the tabs layout unless `tabs` says otherwise. */
export const DEFAULT_TABS: Record<SectionName, TabPlace> = {
  header: "all",
  now: "tonight",
  tonight: "tonight",
  chips: "tonight",
  controls: "tonight",
  message: "tonight",
  figures: "model",
  model: "model",
  learning: "learning",
};

type PresetSections = Array<[SectionName, string]>;
interface PresetDefinition {
  layout: Layout;
  sections: PresetSections;
}
export const PRESETS: Record<Exclude<Preset, "custom">, PresetDefinition> = {
  facade: {
    layout: "stack",
    sections: [
      ["header", "compact"],
      ["now", "facade"],
      ["figures", "gauges"],
      ["tonight", "timeline"],
      ["learning", "tiles"],
      ["chips", "chips"],
      ["message", "message"],
    ],
  },
  clock: {
    layout: "stack",
    sections: [
      ["header", "mode_pills"],
      ["now", "clock"],
      ["figures", "tiles"],
      ["tonight", "facades"],
      ["controls", "quick"],
      ["message", "message"],
    ],
  },
  insight: {
    layout: "tabs",
    sections: [
      ["header", "compact"],
      ["now", "status_strip"],
      ["figures", "ring"],
      ["model", "weekday_weekend"],
      ["model", "rhythm"],
      ["learning", "breakdown"],
      ["message", "message"],
    ],
  },
};
export const PRESET_NAMES: Preset[] = ["facade", "clock", "insight", "custom"];

/** Every control, in the order the card draws them. */
export const CONTROL_KEYS: ControlKey[] = [
  "simulation",
  "mode",
  "late_arrival",
  "night_walks",
  "pause_learning",
  "window",
  "late_end",
  "sequence_start",
  "max_lights",
  "min_lights",
  "stop_behavior",
  "random_start_end",
  "keep_minimum",
  "dream_a_night",
  "test_walk",
  "test_deterrence",
];
/** The controls of the `quick` variant; `full` shows them all. */
export const QUICK_CONTROLS: ControlKey[] = [
  "simulation",
  "mode",
  "late_arrival",
  "night_walks",
  "pause_learning",
  "window",
  "max_lights",
  "dream_a_night",
  "test_walk",
  "test_deterrence",
];

function isSection(name: unknown): name is SectionName {
  return typeof name === "string" && Object.prototype.hasOwnProperty.call(VARIANTS, name);
}

/** The preset a config starts from (`custom` without sections: facade). */
export function presetOf(config: CardConfig | undefined): Preset {
  const preset = config?.preset;
  return preset === "clock" || preset === "insight" || preset === "custom" ? preset : "facade";
}

function presetDefinition(config: CardConfig | undefined): PresetDefinition {
  const preset = presetOf(config);
  return PRESETS[preset === "custom" ? "facade" : preset];
}

/**
 * Sections of a config, in order. Anything that is not a known section is
 * left out; an unknown variant becomes the default one of its section.
 */
export function sectionsOf(config: CardConfig | undefined): Section[] {
  const raw = config?.sections;
  if (!Array.isArray(raw)) {
    return presetDefinition(config).sections.map(([name, variant]) => ({
      name,
      variant,
      hidden: false,
    }));
  }
  const sections: Section[] = [];
  for (const item of raw) {
    if (isSection(item)) {
      sections.push({ name: item, variant: VARIANTS[item][0], hidden: false });
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    const name = Object.keys(entry).find(isSection);
    if (!name) continue;
    const wanted = entry[name];
    const variant =
      typeof wanted === "string" && VARIANTS[name].indexOf(wanted) >= 0 ? wanted : VARIANTS[name][0];
    sections.push({ name, variant, hidden: entry.hidden === true });
  }
  return sections;
}

/** Sections as they are written in the YAML. */
export function sectionsToYaml(sections: Section[]): Array<Record<string, unknown>> {
  return sections.map((section) =>
    section.hidden
      ? { [section.name]: section.variant, hidden: true }
      : { [section.name]: section.variant },
  );
}

export function layoutOf(config: CardConfig | undefined): Layout {
  const layout = config?.layout;
  if (layout === "stack" || layout === "tabs") return layout;
  return presetDefinition(config).layout;
}

export function tabOf(config: CardConfig | undefined, name: SectionName): TabPlace {
  const wanted = config?.tabs?.[name];
  return TAB_PLACES.indexOf(wanted as TabPlace) >= 0 ? (wanted as TabPlace) : DEFAULT_TABS[name];
}

/**
 * Whether the mode buttons of the header are in sight next to the controls:
 * then the Controls section leaves its own mode selector out.
 */
export function modeInHeader(config: CardConfig | undefined): boolean {
  const header = sectionsOf(config).some(
    (section) => section.name === "header" && !section.hidden && section.variant === "mode_pills",
  );
  if (!header) return false;
  if (layoutOf(config) !== "tabs") return true;
  const place = tabOf(config, "header");
  return place === "all" || place === tabOf(config, "controls");
}

/** The controls a controls section shows. */
export function controlsOf(config: CardConfig | undefined, variant: string): ControlKey[] {
  const listed = config?.controls;
  if (Array.isArray(listed)) {
    return CONTROL_KEYS.filter((key) => listed.indexOf(key) >= 0);
  }
  return variant === "full" ? CONTROL_KEYS : QUICK_CONTROLS;
}
