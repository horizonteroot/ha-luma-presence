/** LumaPresence card and its editor. */

import { LumaPresenceCard } from "./card";
import { LumaPresenceCardEditor } from "./editor";
import { t } from "./i18n";

const ELEMENTS: Array<[string, CustomElementConstructor]> = [
  ["luma-presence-card", LumaPresenceCard as unknown as CustomElementConstructor],
  ["luma-presence-card-editor", LumaPresenceCardEditor as unknown as CustomElementConstructor],
];

for (const [name, element] of ELEMENTS) {
  if (!customElements.get(name)) customElements.define(name, element);
}

interface CardEntry {
  type: string;
  name: string;
  description: string;
  preview: boolean;
  documentationURL: string;
}

const registry = window as unknown as { customCards?: CardEntry[] };
registry.customCards = registry.customCards || [];
// The card picker reads this once, before any card exists: the language of
// the page (Home Assistant sets it from the user profile) is all there is.
const language = (document.documentElement.lang || navigator.language || "en").toLowerCase();
const CARD: CardEntry = {
  type: "luma-presence-card",
  name: "LumaPresence",
  description: t(language, "picker"),
  preview: true,
  documentationURL: "https://github.com/horizonteroot/ha-luma-presence#lovelace-card",
};
if (!registry.customCards.some((known) => known.type === CARD.type)) {
  registry.customCards.push(CARD);
}
