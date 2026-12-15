// Screenshots of the card for the README, taken from the demo page: the three
// presets, the controls, the visual editor, the light theme of Home Assistant
// and a phone.
//
// The pictures are documentation, so the card is in English unless another
// language is asked for explicitly.
//
// Usage: npm run build && node scripts/screenshots.mjs [directory]
//        node scripts/screenshots.mjs --lang=es /tmp/card-es   (to try Spanish)
//        ONLY=hero,editor node scripts/screenshots.mjs
//        CHROME_BIN=/path/to/chrome node scripts/screenshots.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { sleep, start } from "./browser.mjs";

const PORT = Number(process.env.PORT || 8157);
const LANGUAGES = ["en", "es"];
const DEFAULT_LANGUAGE = "en";
const args = process.argv.slice(2);
const option = args.find((arg) => arg.startsWith("--lang="));
const lang = option ? option.slice("--lang=".length) : DEFAULT_LANGUAGE;
if (!LANGUAGES.includes(lang)) {
  console.error(`Unknown language "${lang}": use ${LANGUAGES.join(" or ")}.`);
  process.exit(2);
}
const unknown = args.find((arg) => arg.startsWith("--") && arg !== option);
if (unknown) {
  console.error(`Unknown option ${unknown}.`);
  process.exit(2);
}
const directory = args.find((arg) => !arg.startsWith("--"));
// The pictures of the repository are the English ones: another language
// needs a directory of its own, so that it never overwrites them.
if (lang !== DEFAULT_LANGUAGE && !directory) {
  console.error(`--lang=${lang} needs an output directory: images/card/ holds the English pictures.`);
  process.exit(2);
}
const output = directory || fileURLToPath(new URL("../../images/card/", import.meta.url));

const DARK = "theme=glass&mode=dark&width=440&pad=20";
const DESKTOP = { width: 480, height: 1200 };
const controls = encodeURIComponent(
  JSON.stringify({ sections: [{ header: "compact" }, { controls: "full" }], preset: "custom" }),
);
const SHOTS = {
  hero: { query: `case=simulating&preset=facade&${DARK}`, viewport: DESKTOP },
  "preset-facade": { query: `case=idle&preset=facade&hide_empty=0&${DARK}`, viewport: DESKTOP },
  "preset-clock": { query: `case=late&preset=clock&${DARK}`, viewport: DESKTOP },
  "preset-insight": { query: `case=simulating&preset=insight&tab=model&${DARK}`, viewport: DESKTOP },
  controls: { query: `case=simulating&config=${controls}&${DARK}`, viewport: DESKTOP },
  editor: {
    query: "case=simulating&preset=clock&view=all&theme=glass&mode=dark&width=400&editorwidth=560&pad=20",
    viewport: { width: 1024, height: 1400 },
  },
  light: {
    query: "case=simulating&preset=facade&theme=auto&mode=light&width=440&pad=20",
    viewport: DESKTOP,
  },
  mobile: {
    query: "case=simulating&preset=clock&theme=glass&mode=dark&width=fill&pad=8",
    viewport: { width: 360, height: 1400, mobile: true },
  },
};
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const MEASURE =
  "(function () { var box = document.getElementById('stage').getBoundingClientRect(); return { width: document.documentElement.clientWidth, height: Math.ceil(box.bottom + box.top) }; })()";

mkdirSync(output, { recursive: true });
const browser = await start(PORT);
let failed = false;
try {
  for (const [name, { query, viewport }] of Object.entries(SHOTS)) {
    if (only && !only.includes(name)) continue;
    // The animations are stopped so that every run gives the same picture.
    const tab = await browser.open(`${query}&lang=${lang}&still=1`, viewport);
    try {
      await sleep(500);
      const size = await tab.evaluate(MEASURE);
      const image = await tab.screenshot({ x: 0, y: 0, width: size.width, height: size.height });
      const file = join(output, `card-${name}.png`);
      writeFileSync(file, image);
      console.log(`${file}  ${size.width}x${size.height}`);
      if (tab.log.length) {
        console.log(`  console: ${JSON.stringify(tab.log)}`);
        failed = true;
      }
    } finally {
      await tab.close();
    }
  }
} catch (error) {
  console.error(error.message || error);
  failed = true;
} finally {
  await browser.stop();
}
process.exit(failed ? 1 : 0);
