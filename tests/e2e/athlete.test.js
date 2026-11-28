/* The athlete page end to end against a stand-in backend: code login, today's session, the drill gets its settings,
   the drill's result is saved, the next drill follows, and messages from anything but the drill are ignored. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { start } = require("./server");

let srv, browser;
test.before(async () => { srv = await start(); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); srv.server.close(); });

async function openApp() {
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.addInitScript({ content: fs.readFileSync(path.join(__dirname, "fixtures/mock-api.js"), "utf8") });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(srv.url + "/index.html");
  return { ctx, page, errors };
}

test("wrong code is refused, right code signs in", async () => {
  const { ctx, page, errors } = await openApp();
  await page.fill("#code", "zzzz-zzzz-zzzz");
  await page.click("#go");
  await page.waitForFunction(() => document.getElementById("err").textContent.includes("not right"));
  await page.fill("#code", "abcdefghjkmn");                 // typed lower case, no dashes
  assert.equal(await page.inputValue("#code"), "ABCD-EFGH-JKMN");
  await page.click("#go");
  await page.waitForSelector("[data-run='sess-1']");
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("today's session: settings reach the drill, results are saved per step, the session completes", async () => {
  const { ctx, page, errors } = await openApp();
  await page.fill("#code", "ABCD-EFGH-JKMN");
  await page.click("#go");
  await page.click("[data-run='sess-1']");
  await page.click("#now");
  const frameEl = await page.waitForSelector("#fr");
  const drill = await frameEl.contentFrame();
  await drill.waitForFunction(() => window.BPNYKit && document.getElementById("optLevel").value === "4");

  // a message from some other window (here: the athlete page itself) must not count as a result
  await page.evaluate(() => window.postMessage({ bpny: true, drill: "single-target-tracker", payload: { level: 99 } }, "*"));
  await page.waitForTimeout(200);
  assert.equal((await page.evaluate(() => window.__mock.submitted)).length, 0);

  // the drill finishes (its real ending would call this through bpnyHook)
  await drill.evaluate(() => window.BPNYKit.report("single-target-tracker", { level: 3, levelLabel: "Top speed level passed", accuracy: 80, extras: { endLevel: 4 } }, () => [{ level: 3, correct: true, rt: 1.2 }]));
  await page.waitForFunction(() => window.__mock.submitted.length === 1);
  const first = (await page.evaluate(() => window.__mock.submitted))[0];
  assert.equal(first.assignment, "sess-1");
  assert.equal(first.step, 0);
  assert.equal(first.drill, "single-target-tracker");
  assert.equal(first.payload.accuracy, 80);
  assert.deepEqual(first.payload.trials, [{ trial_no: 1, level: 3, correct: true, rt: 1.2 }]);
  assert.equal(first.meta.settings.optLevel, "4");

  // countdown to drill 2, which reports too
  await page.waitForSelector("#now");
  await page.click("#now");
  await page.waitForFunction(() => { const f = document.getElementById("fr"); return f && f.src.includes("stop-and-go"); });
  const drill2 = await (await page.$("#fr")).contentFrame();
  await drill2.waitForFunction(() => window.BPNYKit);
  await drill2.evaluate(() => window.BPNYKit.report("stop-and-go", { level: 2, accuracy: 70 }, null));
  await page.waitForFunction(() => window.__mock.submitted.length === 2);
  await page.waitForSelector("text=Session complete");
  assert.equal((await page.evaluate(() => window.__mock.submitted))[1].step, 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});
