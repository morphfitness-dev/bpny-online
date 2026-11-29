/* Movement: Colour Spots, run start to finish with the simulated athlete (no camera), plus the decision logic
   driven sample by sample: false start, wrong spot, stay-still cue, timeout. Run: node --test tests/e2e */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { start } = require("./server");

let srv, browser;
test.before(async () => { srv = await start(); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); srv.server.close(); });

async function open(settings) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.clock.install({ time: new Date("2026-11-29T15:00:00Z") });
  await page.goto(srv.url + "/__test/host.html?d=" + encodeURIComponent("/drills/move-colour-spots.html") + "&s=" + encodeURIComponent(JSON.stringify(settings)));
  await page.clock.runFor(1000);
  const fr = page.frames().find((f) => f.url().includes("/drills/"));
  return { ctx, page, fr, errors };
}

test("demo run: every trial is recorded with sensible times, then the result is reported", async () => {
  const { ctx, page, fr, errors } = await open({ optInput: "demo", optTrials: "16", optLevel: "1" });
  let msgs = [];
  for (let i = 0; i < 240 && !msgs.length; i++) { await page.clock.runFor(1000); msgs = await page.evaluate(() => window.__msgs); }
  assert.equal(msgs.length, 1, "reported once");
  const p = msgs[0].payload;
  assert.equal(msgs[0].drill, "move-colour-spots");
  assert.equal(p.extras.trials, 16);
  assert.equal(p.trials.length, 16, "round-by-round rows");
  assert.equal(p.extras.input, "demo");
  assert.ok(p.accuracy >= 50, "the simulated athlete is mostly right: " + p.accuracy);
  for (const r of p.trials.filter((t) => !t.nogo && t.correct)) {
    assert.ok(r.startMs >= 150 && r.startMs <= 700, "start time " + r.startMs);
    assert.ok(r.arriveMs > r.startMs && r.arriveMs < 2500, "arrival " + r.arriveMs);
    assert.ok(r.spotErrCm !== undefined && r.spotErrCm < 50, "spot error " + r.spotErrCm);
  }
  assert.equal(p.extras.rtKind, "move start");
  assert.ok(await fr.evaluate(() => !document.getElementById("endOverlay").hidden));
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* Drive the logic directly with hand-made samples (as a camera would send them). */
test("decision logic: false start, right spot, wrong spot, stay-still cue, timeout", async () => {
  const { ctx, page, fr, errors } = await open({ optInput: "demo", optTrials: "24", optLevel: "6", optSpots: "4", optSens: "6" });
  // stop the simulated athlete so only our samples count
  await fr.evaluate(() => { window.__mv.G.input = "manual"; });
  const run = (fn, arg) => fr.evaluate(fn, arg);
  // helpers inside the page: feed samples at 30 Hz from a given floor position
  await run(() => {
    const M = window.__mv;
    window.__feed = (pos, ms) => { const G = M.G; let t = window.__t || performance.now();
      for (let k = 0; k < ms / 33; k++) { t += 33; M.onSample({ t, floor: pos.slice(), hip: [pos[0] * 170, pos[1] * 170], scale: 170 }); }
      window.__t = t; return G.phase; };
  });
  const lay = await run(() => window.__mv.G.lay);
  const centre = lay.centre;

  // 1) standing still on the centre: wait -> fore
  let phase = "wait";
  for (let i = 0; i < 40 && phase === "wait"; i++) phase = await run((c) => window.__feed(c, 66), centre);
  assert.equal(phase, "fore");
  // 2) moving during the foreperiod is a false start -> back to wait
  phase = await run(() => window.__feed([1.9, 1.5], 100));
  assert.equal(phase, "wait");
  assert.equal(await run(() => window.__mv.G.falseStarts), 1);

  // each scenario fixes its own cue type, so every case runs every time
  async function nextCue(nogo) {
    for (let i = 0; i < 20; i++) {
      const ph = await run((c) => window.__feed(c, 200), centre);
      if (ph === "cue") {
        // the cue counts from when it is drawn: pretend it was drawn at the current sample time
        return run((ng) => { const T = window.__mv.G.trial; T.cueT = window.__t; T.nogo = ng; return { target: T.target.key }; }, nogo);
      }
    }
    throw new Error("no cue");
  }
  const last = () => run(() => window.__mv.G.results.at(-1));
  const settleFeedback = () => page.clock.runFor(1200);
  const spotOf = (key) => lay.spots.find((s) => s.c.key === key).p;
  let cue, r;

  // 3) right spot: start time from the first movement, spot error from the settled position
  cue = await nextCue(false);
  await run((c) => window.__feed(c.map((v) => v + 0.2), 300), centre);
  await run((p) => window.__feed(p, 500), spotOf(cue.target));
  r = await last();
  assert.equal(r.correct, true); assert.equal(r.outcome, "right");
  assert.ok(r.startMs !== null && r.startMs <= 66, "start " + r.startMs);
  assert.ok(r.arriveMs > r.startMs, "arrival after start");
  assert.ok(r.spotErrCm <= 1, "on the spot centre " + r.spotErrCm);
  assert.equal(r.falseStartsBefore, 1, "the earlier false start is attached to this trial");
  await settleFeedback();

  // 4) wrong spot
  cue = await nextCue(false);
  await run((p) => window.__feed(p, 500), lay.spots.find((s) => s.c.key !== cue.target).p);
  r = await last();
  assert.equal(r.correct, false); assert.equal(r.outcome, "wrong");
  await settleFeedback();

  // 5) go cue, athlete never moves: timeout
  await nextCue(false);
  await run((c) => window.__feed(c, 4200), centre);
  r = await last();
  assert.equal(r.correct, false); assert.equal(r.outcome, "timeout");
  await settleFeedback();

  // 6) stay-still cue, athlete stays: correct
  await nextCue(true);
  await run((c) => window.__feed(c, 1600), centre);
  r = await last();
  assert.equal(r.correct, true); assert.equal(r.outcome, "stayed");
  await settleFeedback();

  // 7) stay-still cue, athlete moves: wrong
  cue = await nextCue(true);
  await run((p) => window.__feed(p, 300), spotOf(cue.target));
  r = await last();
  assert.equal(r.correct, false); assert.equal(r.outcome, "moved");
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("the tracking library ships with the site and loads in the browser", async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(srv.url + "/drills/move-colour-spots.html");
  const r = await page.evaluate(async () => {
    const base = new URL("../vendor/mediapipe/tasks-vision-1.1.0", location.href).href;
    const v = await import(base + "/vision_bundle.mjs");
    const wasm = await fetch(base + "/wasm/vision_wasm_internal.wasm", { method: "HEAD" });
    return { resolver: typeof v.FilesetResolver, pose: typeof v.PoseLandmarker, wasm: wasm.status };
  });
  assert.deepEqual(r, { resolver: "function", pose: "function", wasm: 200 });
  await ctx.close();
});
