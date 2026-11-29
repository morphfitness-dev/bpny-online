/* The movement (camera) drills: each runs start to finish with the simulated athlete, each drill's answers
   follow its rule, and the shared engine's decisions are checked sample by sample (false start, right spot,
   wrong spot, timeout, stay cues, moving before GO, multi-step runs). Run: node --test tests/e2e */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { start } = require("./server");

let srv, browser;
test.before(async () => { srv = await start(); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); srv.server.close(); });

async function open(drill, settings) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.clock.install({ time: new Date("2026-11-29T15:00:00Z") });
  await page.goto(srv.url + "/__test/host.html?d=" + encodeURIComponent("/drills/" + drill + ".html") + "&s=" + encodeURIComponent(JSON.stringify(settings)));
  await page.clock.runFor(1000);
  const fr = page.frames().find((f) => f.url().includes("/drills/"));
  return { ctx, page, fr, errors };
}
async function demoRun(drill, settings, maxSec = 400) {
  const o = await open(drill, Object.assign({ optInput: "demo" }, settings));
  let msgs = [];
  for (let i = 0; i < maxSec && !msgs.length; i++) { await o.page.clock.runFor(1000); msgs = await o.page.evaluate(() => window.__msgs); }
  return Object.assign(o, { msgs });
}
function commonChecks(drill, msgs, trials, errors) {
  assert.equal(msgs.length, 1, "reported once");
  const p = msgs[0].payload;
  assert.equal(msgs[0].drill, drill);
  assert.equal(p.extras.input, "demo");
  assert.equal(p.trials.length, trials, "one round-by-round row per trial");
  assert.equal(p.extras.trials + p.extras.warmups, trials);
  for (const r of p.trials.filter((t) => t.correct && t.expected !== "stay")) {
    assert.ok(r.startMs >= 150 && r.startMs <= 900, "start time " + r.startMs);
    assert.ok(r.arriveMs > r.startMs && r.arriveMs < 3000, "arrival " + r.arriveMs);
    assert.ok(r.spotErrCm < 50, "spot error " + r.spotErrCm);
  }
  assert.deepEqual(errors, []);
  return p;
}

test("Colour Spots: demo run", async () => {
  const { ctx, msgs, errors } = await demoRun("move-colour-spots", { optTrials: "12", optLevel: "6" });
  const p = commonChecks("move-colour-spots", msgs, 12, errors);
  for (const r of p.trials) assert.equal(r.expected, r.stayCue ? "stay" : r.target);
  await ctx.close();
});

test("Sequence Run: demo run; the answer is the series, reversed when backwards", async () => {
  const { ctx, msgs, errors } = await demoRun("move-sequence-run", { optTrials: "8", optLevel: "5" });
  const p = commonChecks("move-sequence-run", msgs, 8, errors);
  for (const r of p.trials) {
    const shown = r.shown.split(";");
    assert.equal(r.expected, (r.order === "backwards" ? shown.slice().reverse() : shown).join(";"));
    for (let i = 1; i < shown.length; i++) assert.notEqual(shown[i], shown[i - 1], "no spot twice in a row");
    assert.ok(r.stepsCorrect <= r.steps);
  }
  assert.ok(p.extras.stepsTotal >= p.extras.trials * 3, "multi-step runs");
  await ctx.close();
});

test("Memory Match: demo run; move only on an N-back match, warm-ups not scored", async () => {
  const { ctx, msgs, errors } = await demoRun("move-memory-match", { optTrials: "16", optLevel: "3" });
  const p = commonChecks("move-memory-match", msgs, 16, errors);
  const cues = p.trials.map((r) => r.cue);
  p.trials.forEach((r, i) => {
    const back = i >= r.n ? cues[i - r.n] : null;
    assert.equal(r.nBack, back === null ? undefined : back, "n-back cue of trial " + (i + 1));   // nulls are not kept in round-by-round rows
    assert.equal(r.match, back !== null && back === r.cue);
    assert.equal(r.expected, r.match ? r.cue : "stay");
    assert.equal(r.scored, back !== null);
  });
  assert.equal(p.extras.warmups, 2, "2-back: the first two cues are warm-ups");
  await ctx.close();
});

test("Rule Switch: demo run; orange frame = opposite spot", async () => {
  const { ctx, msgs, errors } = await demoRun("move-rule-switch", { optTrials: "16", optLevel: "6" });
  const p = commonChecks("move-rule-switch", msgs, 16, errors);
  const OPP = { red: "yellow", yellow: "red", blue: "green", green: "blue" };
  for (const r of p.trials) assert.equal(r.expected, r.stayCue ? "stay" : r.rule === "opposite" ? OPP[r.cue] : r.cue);   // levels 7+ add stay cues
  assert.ok("switchCostMs" in p.extras);
  await ctx.close();
});

test("Rule Switch with 2 spots: opposite is the other side", async () => {
  const { ctx, msgs, errors } = await demoRun("move-rule-switch", { optTrials: "12", optLevel: "2", optSpots: "2" });
  const p = commonChecks("move-rule-switch", msgs, 12, errors);
  for (const r of p.trials) {
    assert.ok(["red", "blue"].includes(r.cue));
    assert.equal(r.expected, r.rule === "opposite" ? (r.cue === "red" ? "blue" : "red") : r.cue);
  }
  await ctx.close();
});

test("Saccade Spots: demo run; the answer is the flashed symbol's spot; delay and flash follow V1's ladder", async () => {
  const { ctx, msgs, errors } = await demoRun("move-saccade-spots", { optTrials: "16", optLevel: "4", optStim: "mix" });
  const p = commonChecks("move-saccade-spots", msgs, 16, errors);
  const DEL = [650, 600, 550, 500, 450, 400, 350, 300, 260, 225];
  for (const r of p.trials) {
    assert.equal(r.expected, r.target);
    assert.equal(r.delayMs, DEL[r.level - 1]);
    assert.equal(r.flashMs, Math.round(117 - (r.level - 1) * 67 / 9));
    assert.ok(["arrow", "colour", "number", "letter"].includes(r.symbol));
  }
  await ctx.close();
});

test("Stop and Go: demo run; green = go to its side's front spot, red or changing = stay", async () => {
  const { ctx, msgs, errors } = await demoRun("move-stop-and-go", { optTrials: "20", optLevel: "6" });
  const p = commonChecks("move-stop-and-go", msgs, 20, errors);
  for (const r of p.trials) {
    assert.equal(r.expected, r.kind === "go" ? (r.side === "left" ? "red" : "blue") : "stay");
    if (r.kind === "change") assert.ok(r.changeDelayMs >= 100);
  }
  assert.equal(p.extras.spots, 2);
  assert.ok(p.trials.some((r) => r.kind === "change"), "level 6+ has changing shapes");
  await ctx.close();
});

test("Numbers Game: demo run; the answer matches the counts in the zone(s)", async () => {
  for (const level of ["1", "6"]) {
    const { ctx, msgs, errors } = await demoRun("move-numbers-game", { optTrials: "10", optLevel: level });
    const p = commonChecks("move-numbers-game", msgs, 10, errors);
    for (const r of p.trials) {
      if (r.zones === 1) assert.equal(r.expected, r.slotAttackers > r.slotDefenders ? "red" : r.slotAttackers === r.slotDefenders ? "blue" : "green");
      else { assert.notEqual(r.leftAdvantage, r.rightAdvantage); assert.equal(r.expected, r.leftAdvantage > r.rightAdvantage ? "red" : "blue"); }
      assert.equal(r.lookMs, [2200, 1900, 1600, 1400, 1200, 1500, 1250, 1000, 800, 600][r.level - 1]);
    }
    await ctx.close();
  }
});

test("Peripheral Spots: demo run; flash = its corner's spot, centre check = last centre symbol's spot", async () => {
  const { ctx, msgs, errors } = await demoRun("move-peripheral-spots", { optTrials: "24", optLevel: "5", optCentre: "mix" });
  const p = commonChecks("move-peripheral-spots", msgs, 24, errors);
  const FLASH = [200, 180, 160, 140, 120, 110, 100, 80];
  for (const r of p.trials) {
    if (r.kind === "centre-check") { assert.equal(r.expected, r.lastCentre); assert.equal(r.flashMs, undefined); }
    else { assert.equal(r.kind, "peripheral"); assert.equal(r.expected, r.target); assert.equal(r.flashMs, FLASH[r.level - 1]); assert.ok(r.flashMs <= 200, "flash too short to look at"); }
    if (r.decoy) assert.notEqual(r.decoy, r.target);
    assert.ok(r.centreShownBefore >= 2, "several centre symbols before the flash or freeze");
  }
  assert.ok(p.trials.some((r) => r.kind === "centre-check") && p.trials.some((r) => r.kind === "peripheral"), "both kinds of trial");
  assert.ok("centreCheckCorrectPct" in p.extras && "peripheralCorrectPct" in p.extras);
  await ctx.close();
});

/* The engine's decisions, driven with hand-made samples (as a camera would send them). */
test("engine: false start, right, wrong, timeout, stay cues, moving before GO, multi-step", async () => {
  const { ctx, page, fr, errors } = await open("move-colour-spots", { optInput: "demo", optTrials: "24", optLevel: "1", optSpots: "4", optSens: "6" });
  await fr.evaluate(() => { window.__mv.G.input = "manual"; });         // stop the simulated athlete: only our samples count
  const run = (fn, arg) => fr.evaluate(fn, arg);
  await run(() => {
    const M = window.__mv;
    window.__feed = (pos, ms) => { let t = window.__t || performance.now();
      for (let k = 0; k < ms / 33; k++) { t += 33; M.onSample({ t, floor: pos.slice(), hip: [pos[0] * 170, pos[1] * 170], scale: 170 }); }
      window.__t = t; return M.G.phase; };
  });
  const lay = await run(() => { const L = window.__mv.G.lay; return { centre: L.centre, spots: L.spots.map((s) => ({ key: s.c.key, p: s.p })) }; });
  const centre = lay.centre, spotOf = (k) => lay.spots.find((s) => s.key === k).p;
  const last = () => run(() => window.__mv.G.results.at(-1));
  const settle = () => page.clock.runFor(1300);

  // standing still on the centre: wait -> fore; moving now is a false start
  let phase = "wait";
  for (let i = 0; i < 40 && phase === "wait"; i++) phase = await run((c) => window.__feed(c, 66), centre);
  assert.equal(phase, "fore");
  assert.equal(await run(() => window.__feed([1.9, 1.5], 100)), "wait");
  assert.equal(await run(() => window.__mv.G.falseStarts), 1);

  // wait for the next cue, then replace its steps / timing with the case under test
  async function cue(steps, presentMs = 0) {
    for (let i = 0; i < 30; i++) {
      if ((await run((c) => window.__feed(c, 200), centre)) === "cue")
        return run(([st, pm]) => { const T = window.__mv.G.trial; T.cueT = window.__t; T.steps = st; T.presentMs = pm; return true; }, [steps, presentMs]);
    }
    throw new Error("no cue");
  }
  const go = (k) => ({ type: "go", spot: k });
  let r;

  await cue([go("red")]);
  await run((c) => window.__feed(c.map((v) => v + 0.2), 300), centre);
  await run((p) => window.__feed(p, 500), spotOf("red"));
  r = await last();
  assert.equal(r.correct, true); assert.equal(r.outcome, "right");
  assert.ok(r.startMs !== null && r.startMs <= 66, "start " + r.startMs);
  assert.ok(r.arriveMs > r.startMs);
  assert.ok(r.spotErrCm <= 1, "settled on the spot centre: " + r.spotErrCm);
  assert.equal(r.falseStartsBefore, 1, "the earlier false start is attached to this trial");
  await settle();

  await cue([go("blue")]);
  await run((p) => window.__feed(p, 500), spotOf("red"));
  r = await last(); assert.equal(r.correct, false); assert.equal(r.outcome, "wrong"); assert.equal(r.chosen, "red");
  await settle();

  await cue([go("green")]);
  await run((c) => window.__feed(c, 4300), centre);
  r = await last(); assert.equal(r.correct, false); assert.equal(r.outcome, "timeout");
  await settle();

  await cue([{ type: "stay", ms: 1500 }]);
  await run((c) => window.__feed(c, 1600), centre);
  r = await last(); assert.equal(r.correct, true); assert.equal(r.outcome, "right"); assert.equal(r.expected, "stay");
  await settle();

  await cue([{ type: "stay", ms: 1500 }]);
  await run((p) => window.__feed(p, 300), spotOf("yellow"));
  r = await last(); assert.equal(r.correct, false); assert.equal(r.outcome, "moved");
  await settle();

  // a cue that plays for 1 s before answers count: moving during it ends the trial
  await cue([go("red")], 1000);
  await run((c) => window.__feed(c, 300), centre);
  await run((p) => window.__feed(p, 300), spotOf("red"));
  r = await last(); assert.equal(r.correct, false); assert.equal(r.outcome, "early");
  await settle();

  // ...and waiting for it, then moving, counts from GO
  await cue([go("red")], 1000);
  await run((c) => window.__feed(c, 1100), centre);
  await run((c) => window.__feed(c.map((v) => v + 0.2), 200), centre);
  await run((p) => window.__feed(p, 500), spotOf("red"));
  r = await last(); assert.equal(r.correct, true);
  assert.ok(r.startMs >= 0 && r.startMs <= 200, "start measured from GO: " + r.startMs);
  await settle();

  // two-step run: right then wrong (Colour Spots stops at the first error)
  await cue([go("red"), go("green")]);
  await run((p) => window.__feed(p, 500), spotOf("red"));
  await run((p) => window.__feed(p, 500), spotOf("blue"));
  r = await last(); assert.equal(r.correct, false); assert.equal(r.stepsCorrect, 1); assert.equal(r.chosen, "red;blue");
  await settle();

  // two-step run, both right
  await cue([go("blue"), go("yellow")]);
  await run((p) => window.__feed(p, 500), spotOf("blue"));
  await run((p) => window.__feed(p, 500), spotOf("yellow"));
  r = await last(); assert.equal(r.correct, true); assert.equal(r.stepsCorrect, 2); assert.ok(r.lastArriveMs > r.arriveMs);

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
