/* The admin page against a stand-in backend: login, then every tab draws without script errors. */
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

test("coach logs in and every tab renders", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.addInitScript({ content: fs.readFileSync(path.join(__dirname, "fixtures/mock-admin.js"), "utf8") });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(srv.url + "/admin.html");

  await page.fill("#em", "coach@example.com");
  await page.fill("#pw", "wrong");
  await page.click("#go");
  await page.waitForFunction(() => /Could not log in/.test(document.getElementById("err").textContent));
  await page.fill("#pw", "right-password");
  await page.click("#go");
  await page.waitForSelector("#tabs [data-tab]");

  const tabs = await page.$$eval("#tabs [data-tab]", (els) => els.map((e) => e.getAttribute("data-tab")));
  assert.ok(tabs.length >= 8, "found tabs: " + tabs.join(", "));
  for (const t of tabs) {
    await page.click(`#tabs [data-tab='${t}']`);
    await page.waitForFunction((tt) => document.querySelector(`#tabs [data-tab='${tt}']`).classList.contains("on"), t);
    await page.waitForTimeout(150);
    const text = await page.evaluate(() => document.body.innerText);
    assert.ok(text.length > 100, t + " tab has content");
    if (t === "athletes") assert.match(text, /Alex/);
  }
  assert.deepEqual(errors, [], "no script errors");
  await ctx.close();
});
