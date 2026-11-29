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
const built = [];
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
  built.push({ file: f, title: (html.match(/<title>([^<]*?)\s*\(demo copy\)<\/title>/) || [, f])[1], html });
  console.log("built", path.join(out, f));
}

/* One file with all of them: a menu; the chosen drill then REPLACES the page (not a frame), so Chrome treats it
   like the file itself and allows the camera. "All drills" (or reloading) returns to the menu. */
const order = ["move-colour-spots.html", "move-sequence-run.html", "move-memory-match.html", "move-rule-switch.html", "move-saccade-spots.html", "move-stop-and-go.html", "move-numbers-game.html", "move-peripheral-spots.html"];
built.sort((a, b) => (order.indexOf(a.file) + 1 || 99) - (order.indexOf(b.file) + 1 || 99));
// added after the drill has built its page (the drill replaces the whole body when it starts)
const back = '<script>(function(){ var a = document.createElement("a"); a.href = "#"; a.textContent = "\u2190 All drills"; ' +
  'a.onclick = function(){ location.reload(); return false; }; ' +
  'a.style.cssText = "position:fixed;top:10px;right:14px;z-index:9;background:#2f86ff;color:#fff;padding:7px 13px;border-radius:99px;font:600 13px system-ui,sans-serif;text-decoration:none"; ' +
  'document.body.appendChild(a); })();</script>';
const data = JSON.stringify(built.map((b) => ({ title: b.title, html: b.html.replace("</body>", back + "</body>") }))).replace(/<\//g, "<\\/");
const blurbs = {
  "move-colour-spots.html": "A cue appears; move to the matching coloured spot (or stay still on a cross).",
  "move-sequence-run.html": "Watch a series of colours; on GO, run to the spots in order, or backwards when told.",
  "move-memory-match.html": "N-back: move only when the cue matches the one 1, 2 or 3 back; otherwise stay still.",
  "move-rule-switch.html": "White frame: go to the symbol's own spot. Orange frame: go to the opposite spot.",
  "move-saccade-spots.html": "Saccade Trainer (V1) by movement: a symbol flashes in a jumping ring; run to its spot.",
  "move-stop-and-go.html": "Stop and Go (D4) by movement: green circle = run to that side; red square = stay still.",
  "move-numbers-game.html": "Numbers Game (D17/D25) by movement: count the play, then move to the answer spot.",
  "move-peripheral-spots.html": "Eyes on the centre, calling out symbols; a corner dot flashes: run to its spot. Centre checks prove the eyes stayed in the middle."
};
const cards = built.map((b, i) => `<button class="card" onclick="go(${i})"><b>${b.title.replace(/^Movement: /, "")}</b><span>${blurbs[b.file] || ""}</span></button>`).join("");
const all = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>BPNY Movement Drills (test copy)</title>
<style>
  body{margin:0;background:#0f1218;color:#e8ecf3;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif}
  .wrap{max-width:900px;margin:0 auto;padding:28px 16px}
  h1{margin:0 0 6px;font-size:26px} p{color:#9aa5b8;line-height:1.5;font-size:14.5px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:20px 0}
  .card{text-align:left;background:#171c25;color:#e8ecf3;border:1px solid #2a3240;border-radius:14px;padding:18px;cursor:pointer;font:inherit}
  .card:hover{border-color:#2f86ff} .card b{display:block;font-size:18px;margin-bottom:6px} .card span{color:#9aa5b8;font-size:14px;line-height:1.45}
  @media (max-width:640px){.grid{grid-template-columns:1fr}}
</style></head><body><div class="wrap">
<h1>BPNY movement drills</h1>
<p>Test copy of the camera drills. Pick one. On its start screen, <b>Demo</b> (a simulated athlete) is already selected: press Start to watch it play. <b>Camera</b> also works from this file if you are online (the tracking library then loads from the internet) and allow the camera when Chrome asks. Results are not saved in this copy. Use <b>All drills</b> (top right) to come back here.</p>
<div class="grid">${cards}</div>
<p>Setup for camera mode (floor square, cone positions, corner clicks): see MOVEMENT-SETUP.md in the project, or the setup screen inside each drill.</p>
</div>
<script>
  var DRILLS = ${data};
  function go(i){ document.open(); document.write(DRILLS[i].html); document.close(); }
</script>
</body></html>
`;
fs.writeFileSync(path.join(out, "bpny-movement-drills.html"), all);
console.log("built", path.join(out, "bpny-movement-drills.html"));
