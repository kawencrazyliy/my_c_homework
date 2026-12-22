import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(9000);
const link = page.locator("a").filter({ hasText: /^\s*公告\s*$/ }).first();
if (await link.count()) { await link.click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(3000); }
console.log("ANN:", (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ").slice(0, 1200));
await browser.close();
