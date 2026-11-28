#!/usr/bin/env node
/* One-off migration (kept for the record): replaces the hub-bridge code that was copied into every drill
   with calls into site/drills/kit.js. Usage: node tools/use-kit.js site/drills/*.html
   Safe to re-run: files that already load kit.js are skipped. */
"use strict";
const fs = require("fs");

const HELPERS = ["bpnyReport", "_bpMax", "_bpAvg", "_bpPct", "_bpSec", "_bpTime", "_bpAddTime", "_bpRows", "_bpAttachTrials"];
const NO_TRIALS = new Set(["baseline-battery"]);   // the battery saves its summary only

/* index just past the bracket that closes the one opening at `open` (skips strings, comments and regex-free code) */
function matchClose(src, open) {
  const pair = { "{": "}", "(": ")" }[src[open]]; let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") { for (i++; i < src.length && src[i] !== c; i++) if (src[i] === "\\") i++; continue; }
    if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
    if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i) + 1; continue; }
    if (c === src[open]) depth++;
    else if (c === pair && --depth === 0) return i + 1;
  }
  throw new Error("unbalanced bracket at " + open);
}
/* remove from the start of the line holding `from` to the end of the line holding `to` */
function cutLines(src, from, to) {
  const a = src.lastIndexOf("\n", from - 1) + 1, nl = src.indexOf("\n", to - 1);
  return src.slice(0, a) + src.slice(nl < 0 ? src.length : nl + 1);
}
function removeFunction(src, name, all) {
  const re = new RegExp("function " + name.replace(/\$/g, "\\$") + "\\s*\\(", "g"); let m, n = 0;
  while ((m = re.exec(src))) {
    const body = src.indexOf("{", matchClose(src, src.indexOf("(", m.index)));
    src = cutLines(src, m.index, matchClose(src, body)); re.lastIndex = 0; n++;
    if (!all) break;
  }
  return { src, n };
}

for (const file of process.argv.slice(2)) {
  let src = fs.readFileSync(file, "utf8");
  if (src.includes('src="kit.js"')) { console.log("skip (already uses kit)", file); continue; }
  const id = file.split("/").pop().replace(/\.html$/, "");

  // the drill-id expression the old bpnyReport used (a string literal or the DRILL_ID variable)
  const idExpr = (src.match(/var msg = \{ bpny: true, drill: ([^,]+),/) || [])[1];
  if (!idExpr) throw new Error("no bpnyReport in " + file);

  // 1. the settings listener
  const li = src.search(/window\.addEventListener\("message", function\(ev\)\{\s*var m = ev\.data;\s*if\(!m \|\| m\.bpnyConfig !== true\) return;/);
  if (li < 0) throw new Error("no settings listener in " + file);
  src = cutLines(src, li, matchClose(src, src.indexOf("(", li)));

  // 2. the copied helpers (bpnyReport is replaced by a shim at the same place)
  const at = src.indexOf("function bpnyReport(");
  const indent = src.slice(src.lastIndexOf("\n", at) + 1, at);
  for (const h of HELPERS) src = removeFunction(src, h, false).src;
  const trials = NO_TRIALS.has(id) ? "false" : 'function(){ return typeof G !== "undefined" && G ? G.results : null; }';
  const shim = [
    "/* Result reporting and the number helpers live in kit.js (shared by every drill). */",
    "function bpnyReport(p){ BPNYKit.report(" + idExpr + ", p, " + trials + "); }",
    "function _bpMax(a){ return BPNYKit.max(a); }",
    "function _bpAvg(a){ return BPNYKit.avg(a); }",
    "function _bpPct(x){ return BPNYKit.pct(x); }",
    "function _bpSec(x){ return BPNYKit.sec(x); }",
    "function _bpAddTime(p, a, kind, mult){ return BPNYKit.addTime(p, a, kind, mult); }",
  ].map(l => indent + l).join("\n") + "\n";
  const lineStart = src.lastIndexOf("\n", at - 1) + 1;
  src = src.slice(0, lineStart) + shim + src.slice(lineStart);

  // 3. drop the old section comments that described the removed code
  src = src.replace(/^[ \t]*\/\* =+ settings sent by the BPNY hub[^\n]*\n/m, "").replace(/^[ \t]*\/\* =+ report (the result )?to the BPNY hub[^\n]*\n/m, "");

  // 4. a second, overridden bpnyHook (dead code in hockey-lead-the-target): keep only the last definition
  const hooks = [...src.matchAll(/function bpnyHook\(/g)];
  if (hooks.length > 1) for (let k = hooks.length - 2; k >= 0; k--) {
    const m = src.indexOf("function bpnyHook(", hooks[k].index);
    src = cutLines(src, m, matchClose(src, src.indexOf("{", matchClose(src, src.indexOf("(", m)))));
  }

  // 5. load the kit before the drill's own script
  const firstScript = src.indexOf("<script>");
  src = src.slice(0, firstScript) + '<script src="kit.js"></script>\n' + src.slice(firstScript);

  for (const h of ["_bpRows", "_bpAttachTrials", "_bpTime(", "bpnyConfig"]) if (src.includes(h)) throw new Error(file + " still mentions " + h);
  fs.writeFileSync(file, src);
  console.log("ok", file);
}
