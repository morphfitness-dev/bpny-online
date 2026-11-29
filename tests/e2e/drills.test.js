/* Every drill: loads without errors, takes its settings from the athlete page, starts by itself, and can report.
   Uses a fake clock so a few seconds of drill time pass quickly. Run: node --test tests/e2e */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { start } = require("./server");

const vm = require("vm");
const cat = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../../site/drills-data.js"), "utf8"), cat);
const OPTS = JSON.parse(JSON.stringify(cat.window.BPNY_OPTS));

const DRILLS = fs.readdirSync(path.join(__dirname, "../../site/drills")).filter((f) => f.endsWith(".html")).map((f) => f.replace(/\.html$/, ""));

/* settings to send: for every <select> on the start screen, its LAST option (usually not the default) */
function pickSettings(html) {
  const out = {};
  for (const m of html.matchAll(/<select id="([A-Za-z0-9]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
    const vals = [...m[2].matchAll(/<option[^>]*value="([^"]*)"/g)].map((x) => x[1]);
    if (vals.length > 1) out[m[1]] = vals[vals.length - 1];
  }
  return out;
}

let srv, browser;
test.before(async () => { srv = await start(); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); srv.server.close(); });

for (const d of DRILLS) {
  test(d, async () => {
    const html = fs.readFileSync(path.join(__dirname, "../../site/drills", d + ".html"), "utf8");
    assert.ok(html.includes('<script src="kit.js"></script>'), "loads the shared kit");
    assert.ok(!/postMessage\([^)]*"\*"\)/.test(html), "never posts to any origin");
    let settings = pickSettings(html);
    // drills that build their start screen by script (the movement drills): use the last choice of each catalogue setting
    if (!Object.keys(settings).length && OPTS[d]) settings = Object.fromEntries(OPTS[d].map((o) => [o[0], o[3][o[3].length - 1][0]]));
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 800 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    try {
      await page.clock.install({ time: new Date("2026-11-02T15:00:00Z") });
      await page.goto(srv.url + "/__test/host.html?d=" + encodeURIComponent("/drills/" + d + ".html") + "&s=" + encodeURIComponent(JSON.stringify(settings)));
      await page.clock.runFor(8000);
      const fr = page.frames().find((f) => f.url().includes("/drills/"));
      const state = await fr.evaluate((ids) => ({
        values: Object.fromEntries(ids.map((id) => [id, document.getElementById(id).value])),
        started: document.getElementById("startOverlay").hidden || getComputedStyle(document.getElementById("startOverlay")).display === "none",
        kit: typeof window.BPNYKit === "object",
      }), Object.keys(settings));
      assert.deepEqual(state.values, settings, "every setting was applied");
      // every setting the coach's workout builder offers exists on this drill's start screen, with the same values
      const menus = await fr.evaluate(() => Object.fromEntries([...document.querySelectorAll("select[id]")].map((s) => [s.id, [...s.options].map((o) => o.value)])));
      for (const [id, label, def, choices] of OPTS[d] || []) {
        assert.ok(menus[id], `builder offers "${label}" (${id}) but the drill has no such setting`);
        for (const [v] of choices) assert.ok(menus[id].includes(v), `"${label}" offers value ${v}, which the drill does not have`);
        assert.ok(menus[id].includes(String(def)), `default ${def} for "${label}" is not one of the drill's values`);
      }
      assert.ok(state.started, "the start screen went away (autostart)");
      assert.ok(state.kit, "kit loaded");
      // the reporting path reaches the athlete page
      await fr.evaluate((id) => window.BPNYKit.report(id, { level: 1, accuracy: 50 }, null), d);
      const msgs = await page.evaluate(() => window.__msgs);
      assert.equal(msgs.length, 1);
      assert.equal(msgs[0].drill, d);
      assert.deepEqual(errors, [], "no script errors");
    } finally {
      await ctx.close();
    }
  });
}
