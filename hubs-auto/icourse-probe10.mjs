import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/content", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(9000);
const n = await page.locator(".m-learnChapterNormal").count();
for (let i = 0; i < n; i++) { const up = page.locator(".m-learnChapterNormal").nth(i).locator(".j-up").first(); if (await up.isVisible().catch(() => false)) { await up.click().catch(() => {}); await page.waitForTimeout(600); } }
await page.locator("div.lsicon[data-cid='1321495210']").first().click({ timeout: 8000 }).catch(e => console.log("click err", e.message.slice(0, 80)));
await page.waitForTimeout(8000);
const info = await page.evaluate(() => {
  const player = document.querySelector(".ux-video-player") || document.body;
  const buttons = [...player.querySelectorAll("button, [class*='btn'], [class*='play'], [class*='pause'], [class*='next'], [class*='control']")].slice(0, 60).map(e => ({ tag: e.tagName, cls: (e.className||"").toString().slice(0, 70), text: (e.innerText||"").trim().slice(0, 20), title: e.getAttribute("title")||"", id: e.id||"" }));
  return { text: player.innerText.slice(0, 600), buttons, html: player.outerHTML.slice(0, 4000), v: (() => { const v = document.querySelector("video"); return v ? { dur: v.duration, cur: v.currentTime, paused: v.paused, ended: v.ended, rate: v.playbackRate, ready: v.readyState } : null; })() };
});
console.log(JSON.stringify(info, null, 1).slice(0, 5000));
fs.writeFileSync(ROOT + "/icourse-player.html", await page.content());
await browser.close();
