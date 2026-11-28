#!/usr/bin/env node
/* Rewrites site/drills-data.js in a readable, diff-friendly layout (one drill per block, one setting per line)
   without changing any value. Run after editing it by hand if the layout got messy: node tools/format-catalogue.js */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const file = path.join(__dirname, "../site/drills-data.js");

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx);
const { BPNY_DRILLS: drills, BPNY_OPTS: opts } = ctx.window;
const j = (v) => JSON.stringify(v);

let out = `/* The drill catalogue: what the admin's workout builder and the athlete page know about each drill.
   BPNY_DRILLS: one entry per drill (id = file name without .html; "retired": true hides it from the builder).
   BPNY_OPTS: the settings the builder offers for each drill, as [selectId, label, defaultValue, [[value, text], ...]].
   Each selectId and value must exist in that drill's own start screen (tests/unit/catalogue.test.js checks this). */
window.BPNY_DRILLS = [
${drills.map((d) => "  " + j(d)).join(",\n")}
];

window.BPNY_OPTS = {
${Object.keys(opts).map((id) => `  ${j(id)}: [\n${opts[id].map((o) => "    " + j(o)).join(",\n")}\n  ]`).join(",\n")}
};
`;

// refuse to write anything that does not load back to exactly the same data
const check = { window: {} };
vm.runInNewContext(out, check);
if (j(check.window.BPNY_DRILLS) !== j(drills) || j(check.window.BPNY_OPTS) !== j(opts)) throw new Error("formatting changed the data");
fs.writeFileSync(file, out);
console.log("formatted", drills.length, "drills");
