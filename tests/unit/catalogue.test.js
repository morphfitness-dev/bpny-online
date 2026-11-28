/* The drill catalogue (site/drills-data.js) must list every drill file exactly once.
   (That each builder setting exists on the drill's start screen is checked in the browser: tests/e2e/drills.test.js,
   because several drills fill their menus by script.) Run: node --test tests/unit */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SITE = path.join(__dirname, "../../site");
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(SITE, "drills-data.js"), "utf8"), ctx);
// copy out of the sandbox so the arrays compare as plain arrays
const { BPNY_DRILLS: drills, BPNY_OPTS: opts } = JSON.parse(JSON.stringify(ctx.window));

test("ids are unique and every drill has its file", () => {
  const ids = drills.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of drills) {
    assert.equal(d.file, d.id + ".html", d.id);
    assert.ok(fs.existsSync(path.join(SITE, "drills", d.file)), d.file + " exists");
  }
  const files = fs.readdirSync(path.join(SITE, "drills")).filter((f) => f.endsWith(".html"));
  assert.deepEqual(files.sort(), drills.map((d) => d.file).sort(), "no drill file is missing from the catalogue");
});
