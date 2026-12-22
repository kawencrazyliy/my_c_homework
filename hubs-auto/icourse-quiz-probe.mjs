import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/quiz?id=1258730178", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(7000);
console.log("URL", page.url());
console.log("TEXT", (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ").slice(0, 700));
const info = await page.evaluate(() => ({
  agree: [...document.querySelectorAll('input[type=checkbox]')].map(i => ({ cls: i.className, id: i.id, visible: !!(i.offsetParent), outer: i.outerHTML.slice(0,120) })),
  buttons: [...document.querySelectorAll('button,a,.u-btn,.u-quizStart,.j-start')].filter(e => (e.innerText||'').includes('测验')).map(e => ({ tag: e.tagName, cls: e.className.slice(0,60), text: e.innerText.trim().slice(0,20), id: e.id })),
}));
console.log(JSON.stringify(info, null, 1));
await browser.close();
