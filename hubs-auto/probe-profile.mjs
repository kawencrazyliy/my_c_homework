import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const ctx = await chromium.launchPersistentContext(ROOT + "/edge-profile", { channel: "msedge", headless: true, viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto("https://hubs.hust.edu.cn/", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(e => console.log("HUB ERR", e.message.slice(0,100)));
await page.waitForTimeout(4000);
console.log("HUB URL:", page.url(), "|", await page.title());
await page.goto("https://smartcourse.hust.edu.cn/i-smartcourse/base", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(e => console.log("SC ERR", e.message.slice(0,100)));
await page.waitForTimeout(8000);
console.log("SC URL:", page.url(), "|", await page.title());
console.log("FRAMES:", page.frames().map(f => f.url().slice(0,100)).join(" || ").slice(0, 500));
// find login-related links
const links = await page.$$eval("a", els => els.map(e => ({ text: (e.innerText||"").trim().slice(0,30), href: e.getAttribute("href")||"" })).filter(x => x.text.includes("登录") || x.href.includes("login") || x.href.includes("cas")).slice(0, 12));
console.log("LOGIN LINKS:", JSON.stringify(links));
await ctx.storageState({ path: ROOT + "/state.json" });
console.log("STATE_SAVED");
await ctx.close();
