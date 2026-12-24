# Changelog

Earlier versions are described in the [GitHub releases](https://github.com/horizonteroot/ha-luma-presence/releases).

## 0.11.1

Two fixes for a deterrence reaction that is still running when the house stops being empty.
Nothing to configure.

### Fixed

- **Deterrence lights left on after stopping.** When the simulation stopped during a
  reaction (for example the alarm was disarmed) and *Lights when stopping* kept the lights
  on — *Keep them on*, or *Keep them on at night* at night — the reaction lost its lights and never
  switched them off, neither at the end of its hold nor while it was switching them off
  gradually. Stopping now leaves the deterrence lights to the reaction, which ends its hold
  and switches them off as usual. *Turn them off at once* and *Turn them off gradually* still switch
  them off with the rest, and a light a person touched is still left alone.
- **A reaction kept switching lights on after disarming.** A reaction did not notice that
  the master switch was turned off or that the real absence ended, so disarming during its
  first seconds, or before the path lights, still switched lights on with people at home —
  with the master switch on or off. A real reaction now switches no other light on (facade
  light, path or replacement light); the lights already on end their hold and go off. A
  reaction cut short before its first light ends at once and is not counted or announced
  (no event, no *Last deterrence* update, nothing in the report), and the locks are
  released as soon as no deterrence light is left. *Test deterrence* still runs the whole
  reaction with people at home.

## 0.11.0

A dashboard card. The simulation, the learning and Dream do not change.

### Added

- **Lovelace card** `custom:luma-presence-card`, listed as **LumaPresence** in the card
  picker, with a preview. It shows tonight's simulation (lights on by facade, window, plan,
  night walks, morning lights), the realism of the night, the Dream model and the learning,
  and it can control the simulation. See [Lovelace card](README.md#lovelace-card).
- **Modular layout:** nine sections (header, now, figures, tonight, model, learning, chips,
  controls, message), each with its variants, in any order, stacked or in Tonight / Model /
  Learning tabs. Three presets to start from: Facade, Clock and Insight.
- **Controls in the card:** simulation, mode, late arrival, night walks, pause learning,
  window, late end, night walk start, maximum and minimum lights, stop behaviour, random
  start and end, *Dream a night*, *Test walk* and *Test deterrence*. Stopping asks first
  inside the card, and the deterrence test warns that it switches real lights on.
  Users without administrator rights see the settings read-only.
- **Visual editor** with a live preview: entry, preset thumbnails, layout, sections (drag
  or buttons to reorder, variants, on/off, tab), controls shown and appearance. In English
  and Spanish, like the card.
- **Theme:** the card's own night style, or the Home Assistant theme (`theme: auto`), light
  themes included.
- **WebSocket commands** `luma_presence/config` and `luma_presence/entries`: the entity of
  every LumaPresence key, resolved from the entity registry so renamed entities keep
  working, the simulation lights by facade, the alarm and the version.
- **`hourly_profile` attribute** on `sensor.luma_presence_model`: how lit the house usually
  is at each hour, for weekday and weekend nights. The card's rhythm heat map uses it. It is
  not recorded.

### Changed

- The integration now serves the card at `/luma_presence/luma-presence-card.js` and
  registers it as a dashboard resource; the manifest depends on `http` and `websocket_api`.

### Fixed

Fixes to the card made during the review of this version:

- **Learning breakdown:** partial days were counted twice, because the sensor's
  `excluded_days` already includes them. The bar and its legend now show valid and partial
  days, plus *other excluded* only when there are any. The sensor does not change.
- **Mode selector shown once:** while the header shows its mode buttons (`mode_pills`), the
  Controls section leaves its own mode selector out. The editor says so next to *Mode*.
- **House scene:** *Next change* has a line of its own under the lights by facade, so it
  never breaks in the middle.
- **Deterrence tile:** the big figure is the number of reactions tonight; under it,
  *reactions tonight* or, once there has been one, the time and facade of the last.

### When updating

- The card adds itself to the dashboard resources: there is nothing to install. It is
  removed again with the last LumaPresence entry.
- If Lovelace runs in YAML mode (`resource_mode: yaml`), add the resource yourself; the
  exact line is written to the log at start-up:

  ```yaml
  resources:
    - url: /luma_presence/luma-presence-card.js
      type: module
  ```

- Reload the browser (or restart the companion app) after updating, so that it loads the
  new card.

## 0.10.2

Display-only patch: playback does not change.

- **Dream preview score:** the plan sensor now has `score`, `reason`, `min_score` and
  `window` attributes, so a *Dream a night* preview shows whether it would pass the Dream
  minimum score. The Realism sensor adds a `preview` attribute (score, reason, day type,
  candidates, highest similarity) while a preview is shown; its state still describes only
  tonight's real plan.
- **Timeline edges:** the plan sensor's `timeline` (and the `luma_presence.dream_preview`
  response) now starts with the lights already on at the window start and ends with the
  switch-off of the lights still on at its end, matching the `summary`. When the timeline
  is capped, the middle is truncated, never the edges.
