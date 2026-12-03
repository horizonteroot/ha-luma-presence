# Changelog

Earlier versions are described in the [GitHub releases](https://github.com/horizonteroot/ha-luma-presence/releases).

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
