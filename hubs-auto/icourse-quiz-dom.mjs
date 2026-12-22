import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/quiz?id=1258730178", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(7000);
console.log("TEXT head:", (await page.evaluate(() => document.body.innerText)).replace(/\n+/g," | ").slice(0, 300));
const st = await page.evaluate(() => {
  const q = document.querySelectorAll(".u-questionItem")[0];
  if (!q) return { none: true };
  const lis = [...q.querySelectorAll("li")].slice(0, 5);
  return {
    qcls: q.className,
    opts: lis.map(li => ({ cls: li.className, inner: li.innerText.slice(0, 40).replace(/\n/g, "/"), html: li.outerHTML.slice(0, 300) })),
    submit: [...document.querySelectorAll("a,button,span,input")].filter(e => (e.innerText || e.value || "").includes("提交答案")).map(e => ({ tag: e.tagName, cls: e.className.slice(0,60), text: (e.innerText || e.value).trim() })),
  };
});
console.log(JSON.stringify(st, null, 1).slice(0, 3000));
await browser.close();
