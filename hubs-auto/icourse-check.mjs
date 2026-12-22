import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/content", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(9000);
console.log("TITLE", await page.title(), "| BODY head:", (await page.evaluate(() => document.body.innerText.slice(0, 200))).replace(/\s+/g, " "));
const n = await page.locator(".m-learnChapterNormal").count();
console.log("chapters:", n);
for (let i = 0; i < n; i++) { const up = page.locator(".m-learnChapterNormal").nth(i).locator(".j-up").first(); if (await up.isVisible().catch(() => false)) { await up.click().catch(() => {}); await page.waitForTimeout(500); } }
const items = await page.evaluate(() => [...document.querySelectorAll(".lsicon[data-cid]")].map(e => ({ cid: e.getAttribute("data-cid"), cls: e.className, title: e.getAttribute("title") })));
console.log(JSON.stringify(items, null, 1));
await browser.close();
