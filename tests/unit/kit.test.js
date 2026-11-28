/* kit.js must give exactly the results the copied helpers gave before (tests/unit/kit-reference.js).
   Run: node --test tests/unit */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

function loadKit(extra, doc) {
  const listeners = {}, posted = [], events = [];
  const win = Object.assign({
    location: { origin: "https://bpny.example" },
    addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); },
    dispatchEvent: (e) => events.push(e),
  }, extra || {});
  win.parent = win.parent || { postMessage: (m, o) => posted.push({ m, o }) };
  const src = fs.readFileSync(path.join(__dirname, "../../site/drills/kit.js"), "utf8");
  // run in this realm (not a vm context) so the objects it builds compare equal to the reference's
  new Function("window", "document", "Event", "CustomEvent", src)(win, doc || { getElementById: () => null },
    class { constructor(t) { this.type = t; } }, class { constructor(t, o) { this.type = t; this.detail = o.detail; } });
  return { kit: win.BPNYKit, win, listeners, posted, events };
}
function reference(G, bpTrials) {
  global.window = { __bpTrials: bpTrials };
  try { return require("./kit-reference.js")(G); } finally { /* window stays for the reference's lazy reads */ }
}

/* deterministic random data shaped like the drills' trial records */
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
function trial(r, i) {
  const o = { level: 1 + Math.floor(r() * 10), correct: r() < 0.6, rt: r() < 0.1 ? null : r() * 2.5, kind: ["go", "nogo", "warm"][Math.floor(r() * 3)],
    answer: "ABCD"[Math.floor(r() * 4)].repeat(1 + Math.floor(r() * 80)), seq: Array.from({ length: Math.floor(r() * 50) }, () => Math.floor(r() * 9)),
    pos: { x: r() * 100, y: r() * 85, deep: { a: r(), b: { c: r(), d: { e: 1 } } } }, flag: r() < 0.5, nothing: null, nan: NaN, inf: Infinity };
  if (i % 7 === 0) o.mixed = [1, "x", { no: 1 }];
  return o;
}

test("number helpers match the original copies", () => {
  const { kit } = loadKit(), ref = reference({ results: [] });
  const r = rng(42);
  for (let i = 0; i < 2000; i++) {
    const a = Array.from({ length: Math.floor(r() * 8) }, () => r() * 200 - 50);
    assert.equal(kit.max(a), ref._bpMax(a));
    assert.equal(kit.avg(a), ref._bpAvg(a));
    const x = [null, undefined, NaN, r(), r() * 3 - 1][i % 5];
    assert.deepEqual([kit.pct(x), kit.sec(x)], [ref._bpPct(x), ref._bpSec(x)]);
    const p1 = { level: 3 }, p2 = { level: 3 };
    const times = a.concat(i % 3 ? [null, "x", Infinity] : []);
    assert.deepEqual(kit.addTime(p1, times, "answer", i % 2 ? 1000 : 1), ref._bpAddTime(p2, times, "answer", i % 2 ? 1000 : 1));
  }
});

test("round-by-round rows match the original copies, including the size caps", () => {
  for (const n of [0, 1, 5, 60, 399, 400, 401, 900]) {
    const r = rng(n + 1), results = Array.from({ length: n }, (_, i) => trial(r, i));
    const G = { results };
    const mine = loadKit().kit.trialRows(results);
    const want = reference(G)._bpAttachTrials({ level: 1 });
    assert.deepEqual(mine.rows.length ? mine.rows : undefined, want.trials, "rows for n=" + n);
  }
});

test("small trials hit the 400-row cap (not the size cap) exactly as before", () => {
  for (const n of [399, 400, 401, 1000]) {
    const results = Array.from({ length: n }, (_, i) => ({ ok: i % 2 === 0 }));
    const mine = loadKit().kit.trialRows(results);
    const want = reference({ results })._bpAttachTrials({ level: 1 });
    assert.deepEqual(mine.rows, want.trials, "rows for n=" + n);
    assert.equal(mine.rows.length, Math.min(n, 400));
  }
});

test("report() sends the same payload the original bpnyReport sent, to this origin only", () => {
  const r = rng(7), results = Array.from({ length: 450 }, (_, i) => trial(r, i));
  const { kit, posted, events } = loadKit();
  const payload = { level: 4, accuracy: 70, extras: { endLevel: 5 } };
  kit.report("single-target-tracker", JSON.parse(JSON.stringify(payload)), () => results);
  const want = reference({ results })._bpAttachTrials(JSON.parse(JSON.stringify(payload)));
  assert.equal(posted.length, 1);
  assert.equal(posted[0].o, "https://bpny.example");
  assert.deepEqual(posted[0].m, { bpny: true, drill: "single-target-tracker", payload: want });
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "bpny-result");
});

test("window.__bpTrials wins over the drill's own results, as before", () => {
  const { kit, posted, win } = loadKit();
  win.__bpTrials = [{ a: 1 }, { a: 2 }];
  kit.report("x", { level: 1 }, () => [{ b: 1 }]);
  assert.deepEqual(posted[0].m.payload.trials, [{ trial_no: 1, a: 1 }, { trial_no: 2, a: 2 }]);
});

test("report(…, false) sends the summary only (baseline battery)", () => {
  const { kit, posted } = loadKit();
  kit.report("baseline-battery", { level: 1 }, false);
  assert.deepEqual(posted[0].m.payload, { level: 1 });
});

test("a drill opened on its own (no parent page) still fires the local event and posts nothing", () => {
  const posted = [];
  const { kit, events, win } = loadKit({ parent: undefined });
  win.parent = win;                              // top-level page
  win.postMessage = (m) => posted.push(m);
  kit.report("x", { level: 1 }, null);
  assert.equal(posted.length, 0);
  assert.equal(events.length, 1);
});

test("settings are only accepted from the parent page on the same origin", () => {
  const parent = { postMessage() {} };
  const sel = { tagName: "SELECT", options: [{ value: "1" }, { value: "3" }], value: "1", changes: 0, dispatchEvent() { this.changes++; } };
  const { listeners } = loadKit({ parent }, { getElementById: (id) => (id === "optLevel" ? sel : null) });
  const handler = listeners.message[0];
  const msg = { bpnyConfig: true, settings: { optLevel: "3", optMissing: "2" } };
  handler({ data: msg, source: {}, origin: "https://bpny.example" });             // some other frame
  handler({ data: msg, source: parent, origin: "https://evil.example" });         // wrong origin
  assert.equal(sel.value, "1");
  handler({ data: { bpnyConfig: true, settings: { optLevel: "9" } }, source: parent, origin: "https://bpny.example" });   // not an option
  assert.equal(sel.value, "1");
  handler({ data: msg, source: parent, origin: "https://bpny.example" });
  assert.equal(sel.value, "3");
  assert.equal(sel.changes, 1);
});
