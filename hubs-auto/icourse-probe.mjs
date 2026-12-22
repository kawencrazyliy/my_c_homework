import { chromium } from "playwright-core";
const ctx = await chromium.launchPersistentContext("D:/dsh-workspace/hubs-auto/icourse-profile", { channel: "msedge", headless: true, viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/course/HUST-1486416181?tid=1488313494", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(6000);
const els = await page.evaluate(() => [...document.querySelectorAll("a,button,div,span")].filter(e => { const t = (e.innerText || "").trim(); return t === "登录" || t === "登录 | 注册" || t === "立即参加" || t === "立即登录"; }).map(e => ({ tag: e.tagName, cls: (e.className || "").toString().slice(0, 60), text: (e.innerText||"").trim().slice(0, 20), href: e.getAttribute("href") || "", id: e.id || "" })));
console.log(JSON.stringify(els.slice(0, 20), null, 1));
await ctx.close();
