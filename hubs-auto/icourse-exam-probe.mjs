import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(9000);
const tabs = await page.evaluate(() => [...document.querySelectorAll("a")].filter(a => a.offsetParent).map(a => ({ t: (a.innerText || "").trim().slice(0, 12), href: a.getAttribute("href") || "" })).filter(x => /测验|考试|讨论|课件/.test(x.t)));
console.log("TABS", JSON.stringify(tabs));
const exam = page.locator("a", { hasText: "考试" }).first();
if (await exam.count()) { await exam.click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(4000); }
console.log("EXAM TEXT:", (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ").slice(0, 1500));
await page.screenshot({ path: ROOT + "/icourse-exam-tab.png" });
await browser.close();
