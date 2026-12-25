// Smoke test of the card in a real browser.
//
// Serves the repository, loads the demo page in a headless Chrome or Chromium
// and checks what the card draws and what it asks Home Assistant to do: the
// sections of every preset, the states of the simulation, the languages, the
// controls (services, confirmation, pending and failed calls, read only), the
// tabs, the visual editor and the narrow layout.
//
// Usage: node scripts/smoke.mjs            (looks for an installed Chrome)
//        CHROME_BIN=/path/to/chrome node scripts/smoke.mjs
import { sleep, start, until } from "./browser.mjs";

const PORT = Number(process.env.PORT || 8167);

const failures = [];
function check(name, condition, detail) {
  if (condition) console.log(`  ok    ${name}`);
  else {
    console.log(`  FAIL  ${name}${detail === undefined ? "" : `: ${JSON.stringify(detail)}`}`);
    failures.push(name);
  }
}

// Helpers the page gets; plain old JavaScript, for old browsers too.
const PRELUDE = `(function () {
  var root = function () { return window.__cards[0].shadowRoot; };
  var clean = function (node) { return node ? node.textContent.replace(/\\s+/g, " ").trim() : null; };
  window.T = {
    root: root,
    one: function (selector) { return root().querySelector(selector); },
    count: function (selector) { return root().querySelectorAll(selector).length; },
    text: function (selector) { return clean(root().querySelector(selector)); },
    texts: function (selector) {
      return Array.prototype.map.call(root().querySelectorAll(selector), clean);
    },
    attr: function (selector, name) {
      var node = root().querySelector(selector);
      return node ? node.getAttribute(name) : null;
    },
    attrs: function (selector, name) {
      return Array.prototype.map.call(root().querySelectorAll(selector), function (node) {
        return node.getAttribute(name);
      });
    },
    click: function (selector, index) {
      var node = root().querySelectorAll(selector)[index || 0];
      if (!node) return false;
      node.click();
      return true;
    },
    // Click the element whose text is exactly this.
    clickText: function (selector, text) {
      var nodes = root().querySelectorAll(selector);
      for (var i = 0; i < nodes.length; i++) {
        if (clean(nodes[i]) === text) { nodes[i].click(); return true; }
      }
      return false;
    },
    svgClick: function (selector, index) {
      var node = root().querySelectorAll(selector)[index || 0];
      if (!node) return false;
      node.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      return true;
    },
    change: function (selector, value) {
      var node = root().querySelector(selector);
      if (!node) return false;
      if (node.type === "checkbox") node.checked = value; else node.value = value;
      node.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    },
    box: function (selector) {
      var node = root().querySelector(selector);
      if (!node) return null;
      var box = node.getBoundingClientRect();
      return { x: box.left, y: box.top, width: box.width, height: box.height };
    },
    calls: function () {
      return window.__calls.map(function (call) {
        var data = call.data || {};
        var extra = data.option !== undefined ? data.option : data.value !== undefined ? data.value : data.time;
        return call.domain + "." + call.service + ":" + data.entity_id + (extra === undefined ? "" : "=" + extra);
      });
    },
    events: function (type) {
      return window.__events.filter(function (event) { return event.type === type; });
    },
    lastConfig: function () {
      var events = window.T.events("config-changed");
      return events.length ? events[events.length - 1].config : null;
    },
    settle: function () { return window.__cards[0].updateComplete; }
  };
  return true;
})()`;

let browser;
async function run(name, query, body, viewport, { expectErrors = false } = {}) {
  console.log(`\n${name}`);
  const tab = await browser.open(/(^|&)lang=/.test(query) ? query : `lang=en&${query}`, viewport);
  try {
    await tab.evaluate(PRELUDE);
    tab.eval = async (expression) => {
      const value = await tab.evaluate(expression);
      await tab.evaluate("T.settle().then(function () { return true; })");
      return value;
    };
    await body(tab);
    const errors = await tab.evaluate("window.__errors");
    if (!expectErrors) check("no errors on the page", errors.length === 0 && tab.log.length === 0, [errors, tab.log]);
  } catch (error) {
    check(`${name} ran`, false, String(error.message || error));
  } finally {
    await tab.close();
  }
}

const json = (value) => encodeURIComponent(JSON.stringify(value));
const CONTROLS = `config=${json({ preset: "custom", sections: [{ header: "compact" }, { controls: "full" }] })}`;
const E = "luma_presence";

async function main() {
  console.log(`Browser: ${browser.version.Browser}`);

  await run("Facade preset, simulating", "case=simulating&preset=facade", async (tab) => {
    check("registers the card for the picker", await tab.evaluate("window.customCards.some(function (card) { return card.type === 'luma-presence-card' && card.preview === true && card.name === 'LumaPresence'; })"));
    check("stub config and grid options", await tab.evaluate("customElements.get('luma-presence-card').getStubConfig().preset === 'facade' && window.__cards[0].getGridOptions().columns === 12 && window.__cards[0].getGridOptions().min_columns === 6 && window.__cards[0].getCardSize() > 3"));
    check("asks for the config and the history", await tab.evaluate("window.__commands.indexOf('luma_presence/config') >= 0 && window.__commands.indexOf('history/history_during_period') >= 0"), await tab.evaluate("window.__commands"));
    check("status pill", (await tab.eval("T.text('.header .pill.status')")) === "Simulating · Dream", await tab.eval("T.text('.header')"));
    check("lights on", (await tab.eval("T.text('.now-main')")) === "3 / 7 lights", await tab.eval("T.text('.now-main')"));
    const sub = await tab.eval("T.text('.now-sub')");
    check("breakdown and next change", sub === "Front 2/3 · Rear 1/2 · Interior 0/2 Next change 22:55", sub);
    check("the next change has a line of its own", (await tab.eval("T.texts('.now-sub .line')")).join("|") === "Front 2/3 · Rear 1/2 · Interior 0/2|Next change 22:55" && (await tab.evaluate("getComputedStyle(T.one('.now-sub .next')).display + ' ' + getComputedStyle(T.one('.now-sub .next')).whiteSpace")) === "block nowrap" && (await tab.eval("T.box('.now-sub .next').y >= T.box('.now-sub .line').y + T.box('.now-sub .line').height - 1")));
    check("night pills", (await tab.eval("T.texts('.now .pills .pill')")).join() === "Weekday night,Cloudy");
    check("front lights are windows, lit in amber", (await tab.eval("T.count('.scene .window')")) === 3 && (await tab.eval("T.count('.scene .window.lit')")) === 2);
    check("rear and interior lights glow", (await tab.eval("T.count('.scene .pool')")) === 2 && (await tab.eval("T.count('.scene .pool.lit')")) === 1 && (await tab.eval("T.count('.scene .skylight')")) === 2);
    check("the scene is decorative and described", (await tab.eval("T.attr('.scene', 'aria-hidden')")) === "true" && (await tab.eval("T.text('.scene-wrap .sr')")) === "House at night: 3 of 7 simulation lights on");
    check("gauges", (await tab.eval("T.text('.gauge-value')")) === "63.9%" && (await tab.eval("T.attr('.gauge', 'role')")) === "img" && (await tab.eval("T.attr('.gauge', 'aria-label')")) === "Realism 63.9 out of 100, minimum 60" && (await tab.eval("T.count('.gauge .mark')")) === 1, await tab.eval("T.text('.gauges')"));
    const gauges = await tab.eval("T.text('.gauges')");
    check("best of N and the model", /best of 20 · min 60/.test(gauges) && /33 ?nights/.test(gauges) && /21 weekday · 12 weekend/.test(gauges) && /min 14 nights · rebuilt 01:14/.test(gauges), gauges);
    check("timeline", (await tab.eval("T.count('.timeline .band.window')")) === 1 && (await tab.eval("T.count('.timeline .band.late')")) === 1 && (await tab.eval("T.count('.timeline .band.morning')")) === 1 && (await tab.eval("T.count('.timeline .needle')")) === 1 && (await tab.eval("T.count('.timeline .walk')")) === 1);
    check("lights of the night and of the plan", (await tab.eval("T.count('.timeline .bar:not(.plan)')")) >= 5 && (await tab.eval("T.count('.timeline .bar.plan')")) >= 4, [await tab.eval("T.count('.timeline .bar:not(.plan)')"), await tab.eval("T.count('.timeline .bar.plan')")]);
    check("window line", (await tab.eval("T.text('.timeline-block .sub')")) === "18:30 → 02:00 · late 04:00");
    const learning = await tab.eval("T.text('.learning.tiles')");
    check("learning tiles", /39 ?valid days 8,835 events/.test(learning) && /7 ?lights Learned lights: 42/.test(learning) && /Deterrence 0 reactions tonight$/.test(learning), learning);
    check("chips", (await tab.eval("T.texts('.chip')")).join("|") === "Alarm · Armed away|Learning paused while simulating|Random start and end|Late arrival off", await tab.eval("T.texts('.chip')"));
    const message = await tab.eval("T.text('.night-message')");
    check("message in plain words", /^Simulating in Dream mode with 3 of 7 lights on\. Tonight is a weekday night; the window runs from 18:30 to 02:00\. Dream picked a night with 63\.9 % realism, the best of 20 candidates\./.test(message) && /The next night walk is at 00:45\./.test(message), message);
    await tab.eval("T.click('.gauges .tile')");
    await tab.eval("T.svgClick('.scene .window')");
    await tab.eval("T.click('.chip')");
    const opened = (await tab.eval("T.events('more-info')")).map((event) => event.entityId);
    check("blocks open their entity", opened.join() === `sensor.${E}_realism,light.living_room,alarm_control_panel.home_alarm`, opened);
    check("no horizontal overflow", await tab.eval("T.one('ha-card').scrollWidth <= T.one('ha-card').clientWidth + 1"));
  });

  await run("Standing by", "case=idle&preset=facade", async (tab) => {
    check("status", (await tab.eval("T.text('.header .pill.status')")) === "Standing by" && (await tab.eval("T.text('.now-main')")) === "Standing by");
    check("what it waits for", (await tab.eval("T.text('.now-sub')")) === "Arms with the alarm in away or vacation mode");
    check("the house is dark", (await tab.eval("T.count('.scene .lit')")) === 0 && (await tab.eval("T.count('.now .stop')")) === 0);
    check("tonight is hidden without a simulation or a plan", (await tab.eval("T.count('.timeline')")) === 0);
    check("the history of a night that has not started is not asked for", await tab.evaluate("window.__commands.indexOf('history/history_during_period') < 0"));
    check("message", /^Standing by: the simulation arms when the alarm goes into away or vacation mode\./.test(await tab.eval("T.text('.night-message')")), await tab.eval("T.text('.night-message')"));
  });

  await run("Empty sections can stay", "case=idle&preset=facade&hide_empty=0&model=none&learning=none&score=unknown", async (tab) => {
    check("timeline drawn", (await tab.eval("T.count('.timeline')")) === 1);
    check("placeholders instead of nothing", (await tab.eval("T.count('.block.empty')")) >= 1, await tab.eval("T.texts('.block.empty')"));
  });

  await run("Sections without data disappear", "case=idle&preset=insight&model=none&learning=none&score=unknown", async (tab) => {
    check("only the tab with something is left", (await tab.eval("T.texts('.tabs .tab')")).join() === "Tonight", await tab.eval("T.texts('.tabs .tab')"));
    check("no dashes", (await tab.eval("T.count('.block.empty')")) === 0);
  });

  await run("Waiting and stopping", "case=waiting&preset=clock", async (tab) => {
    check("waiting", (await tab.eval("T.text('.clock .centre-status')")) === "Waiting" && /Starts at 18:30/.test(await tab.eval("T.text('.now-sub')")), await tab.eval("T.text('.now')"));
    await tab.eval(`window.__set('sensor.${E}_status', 'stopping')`);
    check("stopping", (await tab.eval("T.text('.clock .centre-status')")) === "Stopping" && (await tab.eval("T.count('.now .stop')")) === 0);
  });

  await run("Clock preset, late arrival", "case=late&preset=clock", async (tab) => {
    check("the clock says what it shows", (await tab.eval("T.attr('.clock', 'role')")) === "img" && (await tab.eval("T.attr('.clock', 'aria-label')")) === "24-hour clock of the night: window 18:30 to 02:00, now 01:10");
    check("window, late part, morning and hand", (await tab.eval("T.count('.clock .window-arc')")) === 1 && (await tab.eval("T.count('.clock .late.active')")) === 1 && (await tab.eval("T.count('.clock .morning-arc')")) === 1 && (await tab.eval("T.count('.clock .hand')")) === 1);
    check("walks and lights of the night", (await tab.eval("T.count('.clock .walk')")) === 2 && (await tab.eval("T.count('.clock .lit-arc')")) >= 8, [await tab.eval("T.count('.clock .walk')"), await tab.eval("T.count('.clock .lit-arc')")]);
    check("centre", (await tab.eval("T.texts('.clock .centre-status, .clock .centre-time, .clock .centre-lights')")).join("|") === "Simulating|01:10|2 / 7 lights");
    check("the mode selector is drawn once, in the header", (await tab.eval("T.count('.controls .mode')")) === 0 && (await tab.eval("T.count('.mode')")) === 4);
    check("mode buttons", (await tab.eval("T.texts('.header .mode')")).join() === "Sun,Time,Replay,Dream" && (await tab.eval("T.attrs('.header .mode', 'aria-pressed')")).join() === "false,false,false,true");
    const tiles = await tab.eval("T.texts('.figures.tiles .tile')");
    check("three tiles", tiles.length === 3 && /Realism 63.9 ?% best of 20 · min 60/.test(tiles[0]) && /Model 33 ?nights 21 weekday · 12 weekend/.test(tiles[1]) && /Learning 39 ?valid days 8,835 events/.test(tiles[2]), tiles);
    check("facade rows", (await tab.eval("T.texts('.facade-row')")).join("|") === "Front 1 of 3|Rear 1 of 2|Interior 0 of 2" && (await tab.eval("T.count('.square.on')")) === 2 && /max 5 · min 2/.test(await tab.eval("T.text('.facades')")), await tab.eval("T.texts('.facade-row')"));
    check("squares are named buttons", (await tab.eval("T.attr('.square', 'aria-label')")) === "Living room: Off");
    check("late arrival line", (await tab.eval("T.text('.switch-row:nth-child(2)')")) === "Late arrival Ends 04:00 instead of 02:00");
    await tab.eval("T.clickText('.header .mode', 'Time')");
    await sleep(100);
    check("picking a mode calls the select", (await tab.eval("T.calls()")).join() === `select.select_option:select.${E}_mode=time` && (await tab.eval("T.attrs('.header .mode', 'aria-pressed')")).join() === "false,true,false,false", await tab.eval("T.calls()"));
  });

  await run("Insight preset: tabs", "case=simulating&preset=insight", async (tab) => {
    check("three tabs, Tonight first", (await tab.eval("T.texts('.tabs .tab')")).join() === "Tonight,Model,Learning" && (await tab.eval("T.attrs('.tabs .tab', 'aria-selected')")).join() === "true,false,false" && (await tab.eval("T.attr('.tabs', 'role')")) === "tablist");
    check("header above the tabs, status strip inside", (await tab.eval("T.count('.header')")) === 1 && (await tab.eval("T.text('.strip .first')")) === "Simulating · 3 of 7 lights on" && (await tab.eval("T.text('.strip .second')")) === "Window 18:30 → 02:00 · Dream", await tab.eval("T.text('.strip')"));
    check("other tabs are not drawn", (await tab.eval("T.count('.ring')")) === 0 && (await tab.eval("T.count('.days')")) === 0);
    await tab.eval("T.clickText('.tabs .tab', 'Model')");
    check("ring with the chosen night", (await tab.eval("T.text('.ring-value')")) === "63.9%" && (await tab.eval("T.text('.reason')")) === "The most realistic new night of 20 candidates" && (await tab.eval("T.count('.ring .mark')")) === 1);
    check("weekday and weekend", (await tab.eval("T.texts('.split-tiles .tile')")).join("|").replace(/(\d)nights/g, "$1 nights") === "Weekday nights 21 nights First light 05:31 from 18 mornings|Weekend nights 12 nights First light 07:47 from 17 mornings", await tab.eval("T.texts('.split-tiles .tile')"));
    check("rhythm from 17 to 02", (await tab.eval("T.count('.rhythm-grid .cell')")) === 18 && (await tab.eval("T.texts('.rhythm-hour')")).join() === "17,18,19,20,21,22,23,00,01" && (await tab.eval("T.attr('.rhythm-grid', 'role')")) === "img");
    check("the busiest hour is the most solid", await tab.eval("(function () { var cells = T.root().querySelectorAll('.cell.weekday'); return Number(cells[4].style.opacity) === 1 && Number(cells[8].style.opacity) < 0.2; })()"));
    await tab.eval("T.one('.tabs .tab.active').focus()");
    await tab.key("ArrowRight", "ArrowRight", 39);
    await sleep(100);
    check("arrow keys move between tabs", (await tab.eval("T.attrs('.tabs .tab', 'aria-selected')")).join() === "false,false,true");
    const breakdown = await tab.eval("T.text('.breakdown')");
    check("learning breakdown", /39 valid 22 partial since/.test(breakdown) && /since 15 Oct · 8,835 events · 42 lights/.test(breakdown) && /Atypical nights left out 18 Nov ?27 Nov ?12 Dec/.test(breakdown), breakdown);
    check("partial days are not counted twice", (await tab.eval("T.count('.days i')")) === 2 && (await tab.eval("T.count('.legend span')")) === 2 && (await tab.eval("T.count('.days .excluded')")) === 0, await tab.eval("T.text('.legend')"));
    check("the bar is described", (await tab.eval("T.attr('.days', 'aria-label')")) === "39 valid days, 22 partial");
  });

  await run("Learning: other excluded days and deterrence", `case=simulating&excluded=30&reactions=2&config=${json({ preset: "custom", sections: [{ learning: "breakdown" }, { learning: "tiles" }] })}`, async (tab) => {
    check("a third stretch only for the rest", (await tab.eval("T.count('.days i')")) === 3 && (await tab.eval("T.text('.legend')")) === "39 valid 22 partial 8 other excluded" && (await tab.eval("T.attr('.days', 'aria-label')")) === "39 valid days, 22 partial, 8 other excluded", await tab.eval("T.text('.legend')"));
    check("the bar adds up", await tab.eval("(function () { var sum = 0; Array.prototype.forEach.call(T.root().querySelectorAll('.days i'), function (node) { sum += parseFloat(node.style.width); }); return Math.abs(sum - 100) < 0.3; })()"));
    const tile = await tab.eval("T.text('.learning.tiles .tile:nth-child(3)')");
    check("reactions tonight and the last one", tile === "Deterrence 2 last 21:52 · Rear", tile);
  });

  await run("Learning in Spanish", `case=simulating&lang=es&excluded=30&reactions=1&config=${json({ preset: "custom", sections: [{ learning: "breakdown" }, { learning: "tiles" }] })}`, async (tab) => {
    check("texts", (await tab.eval("T.text('.legend')")) === "39 válidos 22 parciales 8 otros excluidos" && (await tab.eval("T.text('.learning.tiles .tile:nth-child(3)')")) === "Disuasión 1 última 21:52 · Trasera", [await tab.eval("T.text('.legend')"), await tab.eval("T.text('.learning.tiles .tile:nth-child(3)')")]);
  });

  await run("Tabs can be reassigned", `case=simulating&config=${json({ preset: "insight", tabs: { now: "all", figures: "learning" } })}`, async (tab) => {
    check("the strip is always there", (await tab.eval("T.count('.strip')")) === 1 && (await tab.eval("T.one('.strip').compareDocumentPosition(T.one('.tabs')) & 4")) === 4);
    await tab.eval("T.clickText('.tabs .tab', 'Learning')");
    check("the ring went to Learning", (await tab.eval("T.count('.panel .ring')")) === 1 && (await tab.eval("T.count('.panel .days')")) === 1);
  });

  await run("Controls: switches and settings", `case=simulating&${CONTROLS}`, async (tab) => {
    const names = await tab.eval("T.attrs('.toggle', 'aria-label')");
    check("real switches", names.join("|") === "Simulation|Late arrival|Night walks|Pause learning|Random start|Random end|Keep minimum lights in Replay and Dream" && (await tab.eval("T.attrs('.toggle', 'role')")).every((role) => role === "switch") && (await tab.eval("T.attrs('.toggle', 'aria-checked')")).join() === "true,false,true,false,true,true,true", names);
    check("context lines", (await tab.eval("T.texts('.switch-row .second')")).slice(0, 4).join("|") === "On · alarm away|Ends 04:00 instead of 02:00|From 00:45 · every 45–90 min|Learning from the real lights", await tab.eval("T.texts('.switch-row .second')"));
    await tab.eval("T.click('.toggle[data-key=late_arrival]')");
    await sleep(100);
    check("a switch calls its service", (await tab.eval("T.calls()")).join() === `switch.turn_on:switch.${E}_late_arrival` && (await tab.eval("T.attr('.toggle[data-key=late_arrival]', 'aria-checked')")) === "true", await tab.eval("T.calls()"));
    await tab.eval("T.click('.stepper[data-key=max_lights] button', 1)");
    await tab.eval("T.click('.stepper[data-key=min_lights] button', 0)");
    await sleep(100);
    check("− and + set the number", (await tab.eval("T.calls()")).slice(1).join() === `number.set_value:number.${E}_max_lights=6,number.set_value:number.${E}_min_lights=1` && (await tab.eval("T.text('.stepper[data-key=max_lights] b')")) === "6", await tab.eval("T.calls()"));
    check("steppers are labelled", (await tab.eval("T.attrs('.stepper[data-key=max_lights] button', 'aria-label')")).join("|") === "One less: Max lights|One more: Max lights");
    await tab.eval("T.change('.time[data-key=start_time]', '19:15')");
    await tab.eval("T.change('.time[data-key=late_end_time]', '03:30')");
    await sleep(100);
    check("times are set with the time service", (await tab.eval("T.calls()")).slice(3).join() === `time.set_value:time.${E}_start_time=19:15:00,time.set_value:time.${E}_late_end_time=03:30:00`, await tab.eval("T.calls()"));
    await tab.eval("T.change('select[data-key=stop_behavior]', 'off_gradual')");
    await tab.eval("T.clickText('.action', 'Dream a night')");
    await tab.eval("T.clickText('.action', 'Test walk')");
    await sleep(100);
    check("select and buttons", (await tab.eval("T.calls()")).slice(5).join() === `select.select_option:select.${E}_stop_behavior=off_gradual,button.press:button.${E}_dream_night,button.press:button.${E}_test_sequence`, await tab.eval("T.calls()"));
    check("stop options are translated", (await tab.eval("T.texts('select[data-key=stop_behavior] option')")).join("|") === "Keep them on|Off at once|Off gradually|Keep them on at night");
  });

  await run("Controls: stopping asks first", `case=simulating&${CONTROLS}`, async (tab) => {
    await tab.eval("T.click('.toggle[data-key=simulation]')");
    check("a question inside the card", (await tab.eval("T.attr('.confirm', 'role')")) === "alertdialog" && (await tab.eval("T.text('.confirm b')")) === "Stop the simulation?" && (await tab.eval("T.calls()")).length === 0);
    check("the question has the focus", await tab.eval("T.root().activeElement === T.one('.confirm .cancel')"));
    await tab.eval("T.click('.confirm .cancel')");
    check("cancel changes nothing", (await tab.eval("T.count('.confirm')")) === 0 && (await tab.eval("T.calls()")).length === 0 && (await tab.eval("T.attr('.toggle[data-key=simulation]', 'aria-checked')")) === "true");
    await tab.eval("T.click('.toggle[data-key=simulation]')");
    await tab.key("Escape", "Escape", 27);
    await sleep(100);
    check("Escape cancels", (await tab.eval("T.count('.confirm')")) === 0 && (await tab.eval("T.calls()")).length === 0);
    await tab.eval("T.click('.toggle[data-key=simulation]')");
    await tab.eval("T.click('.confirm .go')");
    await sleep(100);
    check("confirming switches it off", (await tab.eval("T.calls()")).join() === `switch.turn_off:switch.${E}_simulation` && (await tab.eval("T.text('.header .pill.status')")) === "Standing by" && (await tab.eval("T.attr('.toggle[data-key=simulation]', 'aria-checked')")) === "false", await tab.eval("T.calls()"));
    await tab.eval("T.click('.toggle[data-key=simulation]')");
    await sleep(100);
    check("switching it on never asks", (await tab.eval("T.calls()")).slice(1).join() === `switch.turn_on:switch.${E}_simulation` && (await tab.eval("T.count('.confirm')")) === 0);
    await tab.eval("T.clickText('.action', 'Test deterrence')");
    check("the deterrence test warns about real lights", (await tab.eval("T.text('.confirm span')")) === "It switches real lights on now, as if a trigger had fired." && (await tab.eval("T.calls()")).length === 2, await tab.eval("T.text('.confirm')"));
    await tab.eval("T.click('.confirm .go')");
    await sleep(100);
    check("and runs when confirmed", (await tab.eval("T.calls()"))[2] === `button.press:button.${E}_test_deterrence`);
  });

  await run("Controls: the Stop button of the scene", "case=simulating&preset=facade&confirm_stop=0", async (tab) => {
    await tab.eval("T.click('.now .stop')");
    await sleep(100);
    check("without confirm_stop it stops at once", (await tab.eval("T.calls()")).join() === `switch.turn_off:switch.${E}_simulation` && (await tab.eval("T.count('.confirm')")) === 0, await tab.eval("T.calls()"));
  });

  await run("Controls: pending while the call runs", `case=simulating&delay=700&${CONTROLS}`, async (tab) => {
    await tab.eval("T.click('.toggle[data-key=sequences]')");
    check("shown at once and marked as pending", (await tab.eval("T.attr('.toggle[data-key=sequences]', 'aria-checked')")) === "false" && (await tab.eval("T.attr('.toggle[data-key=sequences]', 'aria-busy')")) === "true" && (await tab.eval("T.count('.switch-row.pending')")) === 1);
    await until(() => tab.evaluate("T.count('.switch-row.pending') === 0"), "the answer", 6000);
    check("settled with the state", (await tab.eval("T.attr('.toggle[data-key=sequences]', 'aria-checked')")) === "false" && (await tab.eval("T.attr('.toggle[data-key=sequences]', 'aria-busy')")) === "false");
  });

  await run("Controls: a refused call is undone", `case=simulating&failcalls=1&${CONTROLS}`, async (tab) => {
    await tab.eval("T.click('.toggle[data-key=late_arrival]')");
    await sleep(200);
    check("the switch goes back", (await tab.eval("T.attr('.toggle[data-key=late_arrival]', 'aria-checked')")) === "false" && (await tab.eval("T.count('.pending')")) === 0);
    check("a short notice in the card", (await tab.eval("T.text('.toast span')")) === "Could not change “Late arrival”" && (await tab.eval("T.attr('.toast', 'role')")) === "alert", await tab.eval("T.text('.toast')"));
    check("logged with the prefix", tab.log.length === 1 && /^LumaPresence: switch\.turn_on failed/.test(tab.log[0]), tab.log);
    await tab.eval("T.click('.toast button')");
    check("the notice can be dismissed", (await tab.eval("T.count('.toast')")) === 0);
    await tab.eval("T.clickText('.action', 'Test walk')");
    await sleep(200);
    check("a button says so too", (await tab.eval("T.text('.toast span')")) === "“Test walk” did not work");
  }, undefined, { expectErrors: true });

  await run("Controls: read only without admin rights", `case=simulating&admin=0&${CONTROLS}`, async (tab) => {
    const disabled = await tab.eval("Array.prototype.map.call(T.root().querySelectorAll('.toggle'), function (node) { return node.disabled; })");
    check("settings are locked, the rest is not", disabled.join() === "false,true,true,false,true,true,true", disabled);
    check("times, numbers and selects too", await tab.eval("T.one('.time').disabled && T.one('.stepper button').disabled && T.one('select[data-key=stop_behavior]').disabled && !T.one('.action').disabled"));
    check("and the card says why", (await tab.eval("T.text('.locked')")) === "Settings can only be changed by an administrator.");
    await tab.eval("T.click('.toggle[data-key=late_arrival]')");
    check("nothing is called", (await tab.eval("T.calls()")).length === 0);
  });

  await run("Controls: only the listed ones", `case=simulating&config=${json({ preset: "custom", sections: [{ controls: "quick" }], controls: ["window", "test_walk", "night_walks"] })}`, async (tab) => {
    check("three controls", (await tab.eval("T.attrs('.toggle', 'aria-label')")).join() === "Night walks" && (await tab.eval("T.count('.time')")) === 2 && (await tab.eval("T.texts('.action')")).join() === "Test walk" && (await tab.eval("T.count('.controls .mode')")) === 0 && (await tab.eval("T.count('.stepper')")) === 0);
  });

  await run("Controls keep the mode when the header is hidden or elsewhere", `case=simulating&config=${json({ preset: "custom", sections: [{ header: "mode_pills", hidden: true }, { controls: "quick" }] })}`, async (tab) => {
    check("hidden header", (await tab.eval("T.count('.controls .mode')")) === 4 && (await tab.eval("T.count('.header')")) === 0);
    await tab.evaluate(`(function () { window.__cards[0].setConfig(${JSON.stringify({ type: "custom:luma-presence-card", preset: "custom", layout: "tabs", tabs: { header: "model" }, sections: [{ header: "mode_pills" }, { controls: "quick" }] })}); return true; })()`);
    check("header in another tab", (await tab.eval("T.count('.controls .mode')")) === 4);
    await tab.evaluate(`(function () { window.__cards[0].setConfig(${JSON.stringify({ type: "custom:luma-presence-card", preset: "custom", layout: "tabs", sections: [{ header: "mode_pills" }, { controls: "full" }], controls: ["mode", "simulation"] })}); return true; })()`);
    check("header above the tabs: once, even when listed", (await tab.eval("T.count('.controls .mode')")) === 0 && (await tab.eval("T.count('.header .mode')")) === 4 && (await tab.eval("T.count('.controls .toggle')")) === 1);
  });

  await run("Quick controls", `case=simulating&config=${json({ preset: "custom", sections: [{ controls: "quick" }] })}`, async (tab) => {
    check("the quick set", (await tab.eval("T.attrs('.toggle', 'aria-label')")).join("|") === "Simulation|Late arrival|Night walks|Pause learning" && (await tab.eval("T.count('.time')")) === 2 && (await tab.eval("T.count('.stepper')")) === 1 && (await tab.eval("T.texts('.action')")).join("|") === "Dream a night|Test walk|Test deterrence" && (await tab.eval("T.count('.controls .mode')")) === 4);
  });

  await run("Sections: order, variants and hidden ones", `case=simulating&config=${json({ sections: [{ message: "message" }, "chips", { now: "status_strip" }, { figures: "ring", hidden: true }, { tonight: "clock" }, { nope: "x" }, { model: "unknown" }], my_option: 1 })}`, async (tab) => {
    const order = await tab.eval("Array.prototype.map.call(T.one('.stack').children, function (node) { return node.className.split(' ').slice(0, 3).join('.'); })");
    check("drawn in the order given", /^night-message,chips,block\.now\.strip,block\.tonight\.clockface,grid\.two\.model/.test(order.join()), order);
    check("hidden and unknown sections are left out", (await tab.eval("T.count('.ring')")) === 0 && (await tab.eval("T.count('.header')")) === 0);
    check("the clock can be the tonight section", (await tab.eval("T.count('.tonight .clock')")) === 1 && (await tab.eval("T.count('.tonight .legend span')")) >= 4);
  });

  await run("Spanish", "case=simulating&preset=clock&lang=es", async (tab) => {
    check("status and figures", (await tab.eval("T.text('.clock .centre-status')")) === "Simulando" && (await tab.eval("T.text('.clock .centre-lights')")) === "3 / 7 luces" && /63,9 ?%/.test(await tab.eval("T.text('.figures.tiles')")) && /39 ?días válidos 8\.835 eventos/.test(await tab.eval("T.text('.figures.tiles')")), await tab.eval("T.text('.figures.tiles')"));
    check("controls", (await tab.eval("T.attrs('.toggle', 'aria-label')")).join("|") === "Simulación|Llegada tardía|Paseos nocturnos|Pausar aprendizaje" && (await tab.eval("T.texts('.action')")).join("|") === "Soñar una noche|Probar paseo|Probar disuasión");
    check("message", /^Simulando en modo Dream con 3 de 7 luces encendidas\./.test(await tab.eval("T.text('.night-message')")), await tab.eval("T.text('.night-message')"));
  });

  await run("Language option wins over the profile", "case=simulating&preset=facade&lang=es&language=en", async (tab) => {
    check("English", (await tab.eval("T.text('.header .pill.status')")) === "Simulating · Dream");
  });

  await run("Other profile languages fall back", "case=simulating&preset=facade&lang=fr&server=es", async (tab) => {
    check("the language of the server", (await tab.eval("T.text('.header .pill.status')")) === "Simulando · Dream");
  });

  await run("Home Assistant theme, light", "case=simulating&preset=facade&theme=auto&mode=light", async (tab) => {
    check("follows the theme", (await tab.evaluate("window.__cards[0].getAttribute('theme')")) === "auto" && (await tab.evaluate("window.__cards[0].getAttribute('scheme')")) === "light");
    check("card background from the theme", (await tab.evaluate("getComputedStyle(T.one('ha-card')).backgroundColor")) === "rgb(255, 255, 255)", await tab.evaluate("getComputedStyle(T.one('ha-card')).backgroundColor"));
  });

  await run("Animations off", "case=simulating&preset=facade&animations=0", async (tab) => {
    check("nothing twinkles", (await tab.evaluate("window.__cards[0].classList.contains('lp-still')")) && (await tab.evaluate("getComputedStyle(T.one('.scene .star.s0')).animationName")) === "none");
  });

  await run("Entities can be replaced", `case=simulating&preset=clock&config=${json({ entities: { realism: "sensor.my_score" } })}`, async (tab) => {
    await tab.eval("window.__set('sensor.my_score', '71.5', { candidates: 8, reason: 'best_candidate' })");
    check("the card reads the replacement", /Realism 71.5 ?% best of 8/.test(await tab.eval("T.text('.figures.tiles')")), await tab.eval("T.text('.figures.tiles')"));
  });

  await run("Without history", "case=simulating&preset=facade&history=0", async (tab) => {
    check("the plan is still drawn", (await tab.eval("T.count('.timeline .bar.plan')")) >= 8 && (await tab.eval("T.count('.timeline .bar:not(.plan)')")) === 0 && (await tab.eval("T.text('.now-main')")) === "3 / 7 lights");
  });

  await run("An entry that is not there", "case=simulating&noentry=1", async (tab) => {
    check("says so", (await tab.eval("T.text('.notice b')")) === "LumaPresence is not available");
  });

  await run("A card that cannot be drawn", "case=simulating&preset=facade&fail=1", async (tab) => {
    check("shows the error inside the card", (await tab.eval("T.text('.notice b')")) === "LumaPresence could not draw this card" && (await tab.eval("T.text('.notice code')")) === "Demo failure" && (await tab.eval("T.attr('.notice', 'role')")) === "alert");
    check("and logs it once with the prefix", tab.log.length === 1 && /^LumaPresence: the card could not be drawn/.test(tab.log[0]), tab.log);
  }, undefined, { expectErrors: true });

  await run("Phone, 360 px", "case=simulating&preset=clock&width=fill&pad=8", async (tab) => {
    check("narrow layout", await tab.evaluate("window.__cards[0].classList.contains('lp-narrow')"));
    check("no horizontal overflow", await tab.eval("T.one('ha-card').scrollWidth <= T.one('ha-card').clientWidth + 1 && document.documentElement.scrollWidth <= 360"), await tab.eval("[T.one('ha-card').scrollWidth, T.one('ha-card').clientWidth, document.documentElement.scrollWidth]"));
    const tiles = await tab.eval("Array.prototype.map.call(T.root().querySelectorAll('.figures.tiles .tile'), function (node) { var box = node.getBoundingClientRect(); return [Math.round(box.left), Math.round(box.top)]; })");
    check("three tiles become two and one", tiles[0][1] === tiles[1][1] && tiles[2][1] > tiles[0][1] && tiles[2][0] === tiles[0][0], tiles);
    const switches = await tab.eval("Array.prototype.map.call(T.root().querySelectorAll('.switch-row'), function (node) { return Math.round(node.getBoundingClientRect().left); })");
    check("switches one per row", switches.every((left) => left === switches[0]), switches);
    check("the clock is smaller", (await tab.eval("T.box('.clock').width")) <= 232, await tab.eval("T.box('.clock').width"));
  }, { width: 360, height: 900, mobile: true });

  await run("Editor: presets and layout", `case=simulating&view=editor&config=${json({ my_option: { kept: true } })}`, async (tab) => {
    check("Visual and Code", (await tab.eval("T.texts('.views .view')")).join() === "Visual,Code" && (await tab.eval("T.attrs('.views .view', 'aria-selected')")).join() === "true,false");
    check("asks for the entries", await tab.evaluate("window.__commands.indexOf('luma_presence/entries') >= 0") && (await tab.eval("T.text('select[data-key=entry_id] option')")) === "LumaPresence (the only one)");
    check("four presets, Facade marked", (await tab.eval("T.texts('.preset b')")).join() === "Facade,Clock,Insight,Custom" && (await tab.eval("T.attrs('.preset', 'aria-pressed')")).join() === "true,false,false,false" && (await tab.eval("T.count('.preset svg')")) === 4);
    check("the sections of the preset", (await tab.eval("T.texts('.row-name')")).join() === "Header,Now,Figures,Tonight,Learning,Chips,Message", await tab.eval("T.texts('.row-name')"));
    check("no note about the mode with a compact header", (await tab.eval("T.count('.checks .note')")) === 0);
    await tab.eval("T.click('.preset[data-preset=clock]')");
    let config = await tab.eval("T.lastConfig()");
    check("picking a preset writes only the preset", config.preset === "clock" && config.sections === undefined && config.layout === undefined, config);
    check("unknown keys are kept", config.my_option && config.my_option.kept === true && config.type === "custom:luma-presence-card", config);
    check("its sections show", (await tab.eval("T.texts('.row-name')")).join() === "Header,Now,Figures,Tonight,Controls,Message" && (await tab.eval("T.texts('.variant.active')")).join() === "Mode buttons,Clock,Tiles,Facades,Quick");
    await tab.eval("T.click('.preset[data-preset=insight]')");
    config = await tab.eval("T.lastConfig()");
    check("Insight comes with tabs", config.preset === "insight" && config.layout === undefined && (await tab.eval("T.attrs('.segment', 'aria-pressed')")).join() === "false,true" && (await tab.eval("T.count('.tab-select')")) === 7);
    await tab.eval("T.change('.row[data-section=figures] .tab-select', 'learning')");
    config = await tab.eval("T.lastConfig()");
    check("a section can change tab", JSON.stringify(config.tabs) === '{"figures":"learning"}' && config.preset === "insight", config);
    await tab.eval("T.change('.row[data-section=figures] .tab-select', 'model')");
    check("back to its own tab leaves no option behind", (await tab.eval("T.lastConfig()")).tabs === undefined);
    await tab.eval("T.click('.segment[data-layout=stack]')");
    config = await tab.eval("T.lastConfig()");
    check("layout", config.layout === "stack" && (await tab.eval("T.count('.tab-select')")) === 0, config);
    await tab.eval("T.click('.toggle[data-key=hide_empty]')");
    check("hide empty sections", (await tab.eval("T.lastConfig()")).hide_empty === false && (await tab.eval("T.attr('.toggle[data-key=hide_empty]', 'aria-checked')")) === "false");
    await tab.eval("T.click('.toggle[data-key=hide_empty]')");
    check("defaults are left out of the YAML", (await tab.eval("T.lastConfig()")).hide_empty === undefined);
    await tab.eval("T.click('.preset[data-preset=facade]')");
    config = await tab.eval("T.lastConfig()");
    check("back to Facade", config.preset === undefined && config.layout === undefined && config.sections === undefined && config.my_option.kept === true, config);
  });

  await run("Editor: sections", "case=simulating&view=editor&preset=clock", async (tab) => {
    await tab.eval("T.clickText('.row[data-section=now] .variant', 'Facade')");
    let config = await tab.eval("T.lastConfig()");
    check("changing a variant makes it custom", config.preset === "custom" && JSON.stringify(config.sections) === '[{"header":"mode_pills"},{"now":"facade"},{"figures":"tiles"},{"tonight":"facades"},{"controls":"quick"},{"message":"message"}]', config);
    check("Custom is marked by itself", (await tab.eval("T.attrs('.preset', 'aria-pressed')")).join() === "false,false,false,true" && (await tab.eval("T.attr('.row[data-section=now] .variant.active', 'aria-pressed')")) === "true");
    await tab.eval("T.click('.row[data-section=header] .down')");
    config = await tab.eval("T.lastConfig()");
    check("move down", Object.keys(config.sections[0])[0] === "now" && Object.keys(config.sections[1])[0] === "header", config.sections);
    check("the button keeps the focus", await tab.eval("T.root().activeElement === T.one('.row[data-section=header] .down')"));
    await tab.eval("T.click('.row[data-section=header] .up')");
    check("move up", Object.keys((await tab.eval("T.lastConfig()")).sections[0])[0] === "header" && (await tab.eval("T.one('.row .up').disabled")) === true);
    check("arrows are labelled", (await tab.eval("T.attr('.row[data-section=now] .up', 'aria-label')")) === "Move Now up" && (await tab.eval("T.attr('.row[data-section=now] .handle', 'aria-label')")) === "Drag Now to move it");
    await tab.eval("T.click('.row[data-section=figures] .onoff')");
    config = await tab.eval("T.lastConfig()");
    check("off keeps the section and its variant", JSON.stringify(config.sections[2]) === '{"figures":"tiles","hidden":true}' && (await tab.eval("T.text('.row[data-section=figures] .onoff')")) === "Off" && (await tab.eval("T.attr('.row[data-section=figures] .onoff', 'aria-checked')")) === "false", config.sections);
    await tab.eval("T.click('.row[data-section=figures] .onoff')");
    check("on again", JSON.stringify((await tab.eval("T.lastConfig()")).sections[2]) === '{"figures":"tiles"}');
    await tab.eval("T.click('.row[data-section=message] .remove')");
    check("remove", (await tab.eval("T.lastConfig()")).sections.length === 5 && (await tab.eval("T.count('.row')")) === 5);
    await tab.eval("T.click('.add')");
    const offers = await tab.eval("T.attrs('.menu button', 'data-add')");
    check("the menu offers what is missing", offers.join() === "header,now,figures,tonight,model,learning,chips,controls,message" && (await tab.eval("T.attr('.add', 'aria-expanded')")) === "true", offers);
    await tab.eval("T.click('.menu button[data-add=model]')");
    config = await tab.eval("T.lastConfig()");
    check("add", JSON.stringify(config.sections[5]) === '{"model":"weekday_weekend"}' && (await tab.eval("T.count('.menu')")) === 0, config.sections);
    // Drag the last row above the first one, with the real mouse.
    const from = await tab.eval("T.box('.row[data-section=model] .handle')");
    const to = await tab.eval("T.box('.row[data-section=header]')");
    await tab.drag([
      [from.x + from.width / 2, from.y + from.height / 2],
      [from.x + from.width / 2, from.y - 40],
      [from.x + from.width / 2, to.y + 4],
      [from.x + from.width / 2, to.y + 4],
    ]);
    await sleep(150);
    config = await tab.eval("T.lastConfig()");
    check("drag by the handle", Object.keys(config.sections[0])[0] === "model" && Object.keys(config.sections[1])[0] === "header", config.sections);
  });

  await run("Editor: controls, appearance and code", "case=simulating&view=editor&preset=clock", async (tab) => {
    check("Mode says it is in the header", (await tab.eval("T.text('.checks .note')")) === "Shown in the header" && (await tab.eval("T.count('.checks .note')")) === 1 && (await tab.eval("T.one('.checks .note').parentNode.parentNode.querySelector('input').getAttribute('data-control')")) === "mode");
    check("the controls of the quick set are ticked", (await tab.eval("Array.prototype.filter.call(T.root().querySelectorAll('.checks input'), function (node) { return node.checked; }).length")) === 10 && (await tab.eval("T.count('.checks input')")) === 16);
    await tab.eval("T.change('.checks input[data-control=test_deterrence]', false)");
    let config = await tab.eval("T.lastConfig()");
    check("unticking writes the list", config.controls.join() === "simulation,mode,late_arrival,night_walks,pause_learning,window,max_lights,dream_a_night,test_walk" && config.preset === "clock", config);
    await tab.eval("T.change('.checks input[data-control=test_deterrence]', true)");
    check("the usual list is left out", (await tab.eval("T.lastConfig()")).controls === undefined);
    await tab.eval("T.click('.toggle[data-key=confirm_stop]')");
    check("ask before stopping", (await tab.eval("T.lastConfig()")).confirm_stop === false && (await tab.eval("T.attr('.toggle[data-key=confirm_stop]', 'aria-label')")) === "Ask before stopping the simulation");
    await tab.eval("T.change('select[data-key=theme]', 'auto')");
    await tab.eval("T.change('select[data-key=language]', 'es')");
    await tab.eval("T.click('.toggle[data-key=animations]')");
    config = await tab.eval("T.lastConfig()");
    check("appearance", config.theme === "auto" && config.language === "es" && config.animations === false, config);
    check("the editor speaks the language of the card", (await tab.eval("T.texts('.views .view')")).join() === "Visual,Código" && (await tab.eval("T.texts('.preset b')")).join() === "Fachada,Reloj,Análisis,A medida" && (await tab.eval("T.text('.row-name')")) === "Cabecera" && (await tab.eval("T.text('.add')")) === "+ Añadir sección" && (await tab.eval("T.text('.checks .note')")) === "Ya está en la cabecera");
    await tab.eval("T.change('input[data-entity=realism]', 'sensor.my_score')");
    check("entities", (await tab.eval("T.lastConfig()")).entities.realism === "sensor.my_score");
    await tab.eval("T.click('.view[data-view=code]')");
    check("the code view holds the same config", JSON.parse(await tab.eval("T.one('textarea.code').value")).entities.realism === "sensor.my_score" && (await tab.eval("T.count('.rows')")) === 0);
    await tab.eval(`T.change('textarea.code', '{"type":"custom:luma-presence-card","preset":"insight"}')`);
    check("and can be edited", (await tab.eval("T.lastConfig()")).preset === "insight");
  });

  await run("Editor and preview together", "case=simulating&view=all&preset=facade", async (tab) => {
    await tab.evaluate("(function () { var editor = window.__cards[1].shadowRoot; editor.querySelector('.preset[data-preset=clock]').click(); return true; })()");
    await sleep(200);
    check("the preview follows the editor", (await tab.eval("T.count('.clock')")) === 1 && (await tab.eval("T.count('.scene')")) === 0);
  }, { width: 1100, height: 1400 });
}

// Whatever happens, the run ends.
const watchdog = setTimeout(() => {
  console.error("The smoke test took too long");
  process.exit(1);
}, 240000);
watchdog.unref();

try {
  browser = await start(PORT);
  await main();
} catch (error) {
  console.error(error.message || error);
  failures.push("run");
} finally {
  if (browser) await browser.stop();
}
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nAll checks passed");
process.exit(0);
