import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
const reqs = [];
page.on("request", r => { const u = r.url(); if (/video|study|learn|log|vod|player|media|heartbeat/i.test(u)) reqs.push(r.method() + " " + u.slice(0, 200)); });
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/content", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(e => console.log("goto err", e.message.slice(0,100)));
await page.waitForTimeout(9000);
// expand all
const n = await page.locator(".m-learnChapterNormal").count();
for (let i = 0; i < n; i++) {
  const up = page.locator(".m-learnChapterNormal").nth(i).locator(".j-up").first();
  if (await up.isVisible().catch(() => false)) { await up.click().catch(() => {}); await page.waitForTimeout(700); }
}
await page.waitForTimeout(1000);
const before = page.url();
console.log("BEFORE", before.slice(0, 150));
const popPromise = ctx.waitForEvent("page", { timeout: 12000 }).catch(() => null);
await page.locator("div.lsicon[data-cid='1321495210']").first().click({ timeout: 8000 }).catch(e => console.log("CLICK_VIDEO_ERR", e.message.slice(0, 120)));
const pop = await popPromise;
await page.waitForTimeout(9000);
console.log("PAGES", ctx.pages().map(p => p.url().slice(0, 160)).join(" ; "));
const p2 = pop || page;
console.log("P2 URL", p2.url().slice(0, 200), "| TITLE", await p2.title().catch(() => ""));
console.log("FRAMES", p2.frames().map(f => f.url().slice(0, 140)).join(" || ").slice(0, 800));
const vids = await p2.evaluate(() => [...document.querySelectorAll("video, audio, iframe, .video, [class*='video']")].slice(0, 30).map(e => ({ tag: e.tagName, id: e.id, cls: (e.className || "").toString().slice(0, 60), src: (e.currentSrc || e.src || "").slice(0, 200), dur: e.duration || 0, cur: e.currentTime || 0, paused: e.paused })));
console.log("MEDIA", JSON.stringify(vids, null, 1).slice(0, 3000));
console.log("TEXT", (await p2.evaluate(() => document.body.innerText).catch(() => "")).slice(0, 1200).replace(/\s+/g, " "));
console.log("REQS", reqs.slice(-30).join("\n"));
await p2.screenshot({ path: ROOT + "/icourse-video.png", fullPage: true }).catch(() => {});
fs.writeFileSync(ROOT + "/icourse-video-probe.txt", "URL:" + p2.url() + "\nFRAMES:" + p2.frames().map(f=>f.url()).join("\n") + "\nMEDIA:" + JSON.stringify(vids) + "\nTEXT:" + (await p2.evaluate(() => document.body.innerText).catch(() => "")));
await browser.close();
