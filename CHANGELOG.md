# Changelog

Earlier versions are described in the [GitHub releases](https://github.com/horizonteroot/ha-luma-presence/releases).

## 0.12.3

Ready for Home Assistant 2027.1 and for the Marketplace. The simulation, the learning, the
alarm control, the deterrence and the card behave exactly as in 0.12.2.

### Changed

- **Marketplace.** Since Home Assistant 2026.11 the Marketplace is part of Home Assistant and
  replaces HACS. The integration now declares its categories (*Security & safety* and
  *Lighting*), which the Marketplace filters by, and the README explains how to install it
  from the Marketplace with one button, and from HACS on Home Assistant 2025.3 to 2026.10.
- **Validation with no ignored checks.** The repository validation no longer skips the brand
  check: the icon ships with the integration.
- **Tests on the Home Assistant people run.** The tests use `pytest-homeassistant`, the
  official package, which follows the Home Assistant version, and a second job runs them on
  the latest Home Assistant pre-release as an early warning.

### Fixed

- **Deprecation warning in the log on Home Assistant 2027.1.** LumaPresence imported a
  constant of the light platform that Home Assistant 2027.1 deprecates and 2028.2 removes, so
  the log had a warning that named `luma_presence`. It no longer uses it. Indicator LEDs are
  recognised exactly as before.
- **Repairs tests on Home Assistant 2027.1.** Six tests read an internal of the Repairs
  integration that changed in 2027.1 and failed there. Only the tests were wrong: fixing an
  issue from **Settings → Repairs** always worked.

### When updating

- Nothing to configure, and no new options. Restart Home Assistant.

## 0.12.2

Fixes only: rooms of double relays, a restart in the middle of a simulation, and a Repairs
issue that said nothing useful.

### Fixed

- **Lights of a child device had no room.** Since Home Assistant 2026.9 an integration can
  split a device into child devices (Z-Wave JS does it for each channel of a double relay),
  and a child without an area of its own has the area of its parent. LumaPresence only looked
  at the entity and its own device, so such a light had no area: it was left out of the
  learning scope and showed up in the model as a room of its own. The area is now resolved as
  Home Assistant does: the entity, then its device, then the parent device. The hub or
  controller a device is connected through is never used. On older Home Assistant versions
  nothing changes. Events already learned without an area are not rewritten: they are counted
  in the room the light has today.
- **The start decided by darkness was lost on a restart.** The evening start and the end of
  the wake-up were only kept in memory, so restarting Home Assistant or reloading the
  integration (saving in **Configure** does it) decided them again from scratch. Depending on
  the moment, the start reason changed from `darkness` to `clamped_latest`, the simulation
  stopped for about 5 minutes, it stopped and switched its lights off one by one when the
  illuminance sensor became available a few seconds after the start, or it started again in
  the morning after daylight had already ended it. Decisions are now saved and restored
  before the sensor is read, and a restored decision does not move. A start that is still
  `pending` is never saved.
- **A window started without the sensor was stopped when the sensor came back.** If the
  evening window has already started because the illuminance sensor had no reading, the
  sensor coming back no longer delays the start or stops the simulation. The daylight guard
  still ends it if the sensor then says it is day.
- **The random start and end were drawn again on a restart.** With *Random start* on, a
  restart shortly after the start could draw a later time and stop the simulation until then.
  The draw of each day is now kept.
- **Repairs issue for an entity that is only excluded from learning.** Removing an appliance
  whose status LED was in the learning *Excluded entities* raised a *no longer exists* issue.
  An entity whose only use is that list raises none now, and stays in the list in case it
  comes back. If it is also used elsewhere, the issue is raised and still shows every use.

### When updating

- Nothing to configure, and no new options. Restart Home Assistant.
- **Check the learning preview** (**Configure → Learning preview**) if you have double relays or
  other devices split into child devices on Home Assistant 2026.9 or later: their `light.*`
  entities now get the area of the parent device, so some may enter the learning scope for
  the first time. A status LED exposed as a light on one child device while its switch is on
  another one is not recognised as an indicator LED (the rule compares the device of both, and
  widening it would leave out real lights on a double relay): add it to *Excluded entities*.
  Areas you assigned by hand to work around this keep working and can stay.
- A *no longer exists* issue for an entity that is only excluded from learning disappears by
  itself after the update.
- Saved decisions older than 3 days are dropped. Data saved by 0.12.1 needs no migration, and
  saved decisions that cannot be read are ignored with a warning in the log.

## 0.12.1

Many real lights report their new state a few milliseconds after the service call has
returned. LumaPresence read the states before that and drew the wrong conclusions.

### Fixed

- **More lights on than needed in Replay and Dream.** The minimum lights were checked again
  before the light just switched on had reported it, so another one was switched on, and then
  another: with a minimum of 3, five or even seven lights could go on, above *Maximum lights
  on*, and some of them were not followed as fillers. A light now counts as ordered from the
  moment the order is sent until it reports, the order fails or the wait expires (it always
  does, also with the verification turned off). An unavailable light never counts as on, and
  a person's change always wins over a pending order.
- **Plan changes skipped right after a night route.** If the plan wanted a light on just as a
  route switched it off, the light could stay off.
- **A light left on when stopping.** A light ordered on just before the simulation stopped was
  not switched off with the others.
- **Night routes with no waits.** With the step delay or the time at the destination set to 0,
  a route could leave its lights on.
- **Relief without a dark moment.** A filler goes off only once the light that replaces it has
  really reported on.
- **Switched on again against a person.** Switching a light off within seconds of LumaPresence
  switching it on could be taken for a light that did not obey, and it was switched on again.
- **Fillers that fail or drop out.** A filler that does not obey is replaced by the minimum
  lights rule only, not also as if it were a light of the plan, and is not chosen again until
  it changes state. A filler that becomes unavailable for a while is still followed when it
  comes back.

### When updating

- Nothing to configure. Restart Home Assistant.

## 0.12.0

Replay and Dream no longer leave the house dark, keep the lights that are already on at the
start, and no longer flicker every minute. **This changes how Replay and Dream behave**: see
*When updating*.

### Added

- **Keep minimum lights in Replay and Dream** (`switch.luma_presence_keep_minimum`, on by
  default). While a Replay or Dream plan plays in the evening window, *Minimum front lights
  on*, *Minimum rear lights on* and *Minimum lights on* hold as in Sun mode: a switch-off of
  the plan that would break a minimum leaves that light on, and a missing light is filled
  with one of the missing facade (one the plan uses soon first). Fillers stay at least
  *Minimum dwell*, may be relieved by another light without a dark moment, never go above
  *Maximum lights on*, follow the ownership rule and *Lights when stopping*, and their actions
  carry `reason: minimum`. Route and deterrence lights count while they are on. Never in the
  wake-up window. See [Minimum lights in Replay and Dream](README.md#minimum-lights-in-replay-and-dream).
- **Lights already on at the start** (same switch, during a real absence): lights of the plan
  that are on when the window starts — left on, or switched on by an automation of the house —
  stay on until the plan switches them on and off again, up to *Maximum lights on* in total
  (the busiest rooms of Dream's model first); the others go off one by one during the first
  15 minutes. See [Lights already on at the start](README.md#lights-already-on-at-the-start).
- The card can show the new switch: control `keep_minimum` (not in any preset).

### Changed

- **Replay and Dream shift whole visits.** The time variation moves each visit (switch-on
  and switch-off together) and varies its length a little, instead of moving every change on
  its own. No visit lasts less than 2 minutes, and two visits of a light that overlap or are
  less than 3 minutes apart become one, also with *Replay time variation* at 0. The same night
  and seed still give the same plan, and plans saved by 0.11.1 still load. Dream's realism
  score does not change.
- At the window start, lights that go on are switched on before those that go off.
- LumaPresence now follows every light of tonight's plan, so the ownership rule also sees a
  person changing a plan light that is not a simulation light.

### Fixed

- **A dark house in Replay and Dream.** The plan was applied as it was, so it could leave
  only one light on, or none, for long stretches: for example a single bedroom lamp for
  23 minutes, with the rest lit only by deterrence, or nothing at all for 45 minutes in the
  small hours. The minimums now hold (see *Added*).
- **Lamps switched off at the start.** The first reconciliation switched off at once every
  light the source night had off, including lamps an automation of the house had just switched
  on, which then stayed off all evening.
- **One-minute flicker.** Each change was shifted on its own and then kept at least 60 s
  from the previous one, so short visits close together piled up into chains of on/off every
  60 s exactly (for example a kitchen light switching every minute for six minutes).
- **Replay source unknown in Dream.** When Dream fell back to Replay,
  `sensor.luma_presence_replay_source` was `unknown` with 0 events. It now shows the night
  being repeated.

### When updating

- **Replay and Dream behave differently** from 0.11.1: they keep the minimum lights in the
  evening and keep the lights already on at the start. To go back to the previous behaviour
  (the plan alone, faithful to the source night), turn off **Keep minimum lights in Replay and
  Dream** (`switch.luma_presence_keep_minimum`). The visit smoothing (no visits under 2
  minutes, no one-minute flicker) applies either way.
- Check *Minimum lights on*, *Minimum front lights on*, *Minimum rear lights on* and
  *Maximum lights on*: they now also apply to Replay and Dream.
- Nothing else to configure. If the card lists its controls, add `keep_minimum` to show the
  new switch.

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
