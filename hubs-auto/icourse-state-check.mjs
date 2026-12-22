import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const ctx = await chromium.launchPersistentContext(ROOT + "/icourse-profile", { channel: "msedge", headless: true, viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(8000);
const t = await page.evaluate(() => document.body.innerText);
console.log("LOGGED_IN:", !/登录\s*\|\s*注册/.test(t.replace(/\s+/g, " ")), "| URL:", page.url());
console.log("HEAD:", t.replace(/\n+/g, " | ").slice(0, 200));
if (!/登录\s*\|\s*注册/.test(t.replace(/\s+/g, " "))) { await ctx.storageState({ path: ROOT + "/icourse163-state.json" }); console.log("STATE_REFRESHED"); }
await ctx.close();
