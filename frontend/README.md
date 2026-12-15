# LumaPresence card

Sources of `luma-presence-card`, the Lovelace card that ships with the
integration, and of its visual editor. They are written in TypeScript with Lit
and compiled into a single minified ES module,
`custom_components/luma_presence/frontend/luma-presence-card.js`, which is
committed: installing the integration needs no build step. The integration
serves that file and registers it as a dashboard resource by itself.

| File | What it holds |
| --- | --- |
| `src/card.ts` | The card: config of the entry, states, history of the night, layout (stack or tabs), controls, confirmation and notices |
| `src/config.ts` | Sections, variants, presets, tabs and controls: what a YAML config means |
| `src/model.ts` | What the card shows, read from the states: status, lights by facade, window, plan, model, learning |
| `src/sections.ts` | One function per section and variant |
| `src/scene.ts` | The house at night in SVG |
| `src/clock.ts` | The 24-hour clock of the night |
| `src/charts.ts` | Gauge, ring, timeline and heat map |
| `src/message.ts` | The night in plain words |
| `src/editor.ts` | Visual editor |
| `src/i18n.ts` | Texts in English and Spanish |
| `src/styles.ts` | Look: night style by default, or the Home Assistant theme |
| `src/data.ts`, `src/types.ts` | WebSocket commands, state helpers and types |

## What the card reads

The card only needs the config entry. It asks the integration for the rest
with two WebSocket commands, `luma_presence/entries` (the entries, for the
editor) and `luma_presence/config` (the entity ID of every LumaPresence entity
by key, the simulation lights by facade, the alarm and the version), so renamed
entities keep working. Nothing is computed again in the browser: the plan, the
realism, the model and the learning figures come from the states and attributes
of the sensors. The lights that were on earlier tonight come from the recorder
(`history/history_during_period`); without it the card still draws the plan.

Every control uses the entities that already exist: `switch.turn_on` and
`switch.turn_off`, `select.select_option`, `time.set_value`,
`number.set_value` and `button.press`.

## Browser support

The bundle must load on the old WebViews of wall tablets: **Chromium 80 or
later**. That means:

- **ES2019 syntax only.** Lit ships ES2021 (`??=` and the like), so the build
  lowers the whole bundle, Lit included, with TypeScript after bundling
  (`rollup.config.mjs`). No polyfills are added: do not use APIs newer than
  Chromium 80 without a guard.
- **CSS that degrades.** No `inset`, `aspect-ratio`, `color-mix()` or `gap` in
  flex containers (grids and margins instead).
- **Never an empty space.** `render()` catches what the card throws and shows
  the error inside an `ha-card`.
- **No fonts or files from elsewhere.** The card uses Inter only when the
  dashboard already has it; otherwise the font of the theme.

## Build

```bash
cd frontend
npm ci
npm run build
```

`npm run check` type-checks the sources and `npm run watch` rebuilds on every
change. `npm run syntax` checks that the bundle parses as ES2019. The build is
deterministic and the `Frontend` workflow fails when the committed bundle does
not match the sources, so rebuild and commit the bundle together with any
change under `frontend/src/`. `package.json` carries the version of the
integration.

## Tests

`npm run smoke` loads the demo in a headless Chrome or Chromium (set
`CHROME_BIN` to pick one) and checks what the card draws and what it asks Home
Assistant to do, with the mouse and the keyboard of the browser itself:

- the three presets and the states of the simulation (standing by, waiting,
  simulating, late arrival, stopping): figures, lights by facade, timeline,
  clock, tiles, chips and the message;
- sections in any order, variants, hidden sections, empty sections that
  disappear (or stay, with `hide_empty: false`), tabs, reassigned tabs and the
  arrow keys;
- the controls: the exact service calls, the question before stopping (accept,
  cancel, Escape), the warning of the deterrence test, a pending call, a
  refused call that is undone with a notice, read only without admin rights
  and a custom list of controls;
- the languages (profile, server, the option of the card), the Home Assistant
  theme in light, no motion, replaced entities and a recorder without history;
- the editor: presets, layout, variants, moving sections with the buttons and
  by dragging, on/off, add and remove, controls, appearance, the code view,
  unknown keys kept and defaults left out;
- an error message instead of an empty card, and a 360 px phone.

The `Frontend` workflow runs the test twice, in the current Chrome and in
Chromium 80.

## Demo

```bash
npm run build
npm run demo
```

Then open <http://127.0.0.1:8125/frontend/demo/>. The page loads the built
bundle with a mock of Home Assistant, so no Home Assistant is needed. The mock
records the service calls and answers them like the integration. Query
parameters:

| Parameter | Values | Default |
| --- | --- | --- |
| `case` | `idle`, `waiting`, `simulating`, `late`, `stopping` | `simulating` |
| `view` | `card`, `editor`, `all` | `card` |
| `preset` | `facade`, `clock`, `insight` | `facade` |
| `layout` | `stack`, `tabs` | the one of the preset |
| `tab` | tab shown first: `tonight`, `model`, `learning` | `tonight` |
| `config` | card config as JSON, merged over the other parameters | |
| `theme` | `glass`, `auto` | `glass` |
| `mode` | `dark`, `light` (page background and theme colours) | `dark` |
| `lang` | language of the user profile: `en`, `es`, … | `en` |
| `server` | language of the server | same as `lang` |
| `language` | option of the card: `auto`, `es`, `en` | `auto` |
| `animations`, `hide_empty`, `confirm_stop` | `0`: that option of the card off | |
| `still` | `1`: nothing moves, whatever the config says (for the pictures) | |
| `admin` | `0`: a user without admin rights | |
| `react` | `0`: the mock records the calls but changes no state | |
| `failcalls` | `1`: every service call is refused | |
| `delay` | milliseconds a service call takes | `0` |
| `fail` | `1`: a state the card cannot draw, to see its error message | |
| `noentry` | `1`: no LumaPresence entry | |
| `history` | `0`: a recorder without history | |
| `simmode` | mode of the simulation: `sun`, `time`, `replay`, `dream` | `dream` |
| `alarmcontrol` | `0`: the alarm does not control the simulation | |
| `weather`, `night` | `rainy`, …; `weekday`, `weekend` | by case |
| `score` | realism of tonight's night, or `unknown` | `63.9` |
| `model`, `learning` | `none`: nothing learned yet | |
| `reactions` | deterrence reactions tonight (the last one at 21:52, rear) | `0` |
| `excluded` | days the sensor gives as excluded, the 22 partial ones included | `22` |
| `walks`, `morning`, `late` | `0` or `1`: night walks, morning lights, late arrival | by case |
| `width` | width of the card in pixels, or `fill` | `440` |
| `editorwidth` | width of the editor in pixels | `520` |
| `pad` | padding of the page in pixels | `24` |
| `now` | time of day shown, `HH:MM` | by case |

The demo is not part of the bundle.

## Screenshots

```bash
npm run build
node scripts/screenshots.mjs
```

writes the eight pictures of the README into `images/card/`: the main one, the
three presets, the full controls, the visual editor, the light theme of Home
Assistant and a 360 px phone. The card is in English in them. To try another
language, ask for it and give a directory of your own, so that the pictures of
the repository stay as they are:

```bash
node scripts/screenshots.mjs --lang=es /tmp/card-es
```
