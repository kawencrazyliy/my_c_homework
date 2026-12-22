import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(9000);
const links = await page.evaluate(() => [...document.querySelectorAll("a,span,button,div")].filter(e => e.offsetParent && /评分标准|学习时长|讨论区/.test((e.innerText || "").trim()) && (e.innerText || "").trim().length < 8).map(e => ({ tag: e.tagName, cls: (e.className||"").toString().slice(0,50), t: e.innerText.trim(), href: e.getAttribute("href") || "" })));
console.log("LINKS", JSON.stringify(links.slice(0,12)));
const std = page.locator("a,span,div").filter({ hasText: /^\s*评分标准\s*$/ }).first();
if (await std.count()) { await std.click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(2500); }
console.log("STD TEXT:", (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ").slice(0, 1200));
await page.screenshot({ path: ROOT + "/icourse-rating-standard.png" });
await browser.close();
