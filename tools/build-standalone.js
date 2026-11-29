#!/usr/bin/env node
/* Builds single-file copies of the movement drills that open straight from disk in Chrome (double-click),
   for trying them without the site. kit.js and move-kit.js are copied into each page, and Demo (simulated
   athlete) is selected by default. Camera mode needs the full site (the tracking library lives there).
   Usage: node tools/build-standalone.js [outDir]      (default: dist/standalone) */
"use strict";
const fs = require("fs");
const path = require("path");

const DRILLS = path.join(__dirname, "../site/drills");
const out = path.resolve(process.argv[2] || path.join(__dirname, "../dist/standalone"));
fs.mkdirSync(out, { recursive: true });

// text placed inside an inline <script> must not contain "</script" (it would end the script early)
const inline = (file) => "<script>\n" + fs.readFileSync(path.join(DRILLS, file), "utf8").replace(/<\/script/gi, "<\\/script") + "\n</script>";

const drills = fs.readdirSync(DRILLS).filter((f) => /^move-.*\.html$/.test(f));
for (const f of drills) {
  let html = fs.readFileSync(path.join(DRILLS, f), "utf8");
  for (const lib of ["kit.js", "move-kit.js"]) {
    const tag = `<script src="${lib}"></script>`;
    if (!html.includes(tag)) throw new Error(`${f} does not load ${lib}`);
    html = html.replace(tag, () => inline(lib));
  }
  // Demo by default in these copies (the drill's spec sets defaultInput)
  html = html.replace("BPNYMove.create({", 'BPNYMove.create({\n    defaultInput: "demo",');
  html = html.replace(/<title>([^<]*)<\/title>/, (m, t) => `<title>${t.replace(/\s*\(camera, trial\)/, "")} (demo copy)</title>`);
  fs.writeFileSync(path.join(out, f), html);
  console.log("built", path.join(out, f));
}
