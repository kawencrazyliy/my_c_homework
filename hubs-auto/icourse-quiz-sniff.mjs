import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
page.on("response", async (r) => {
  const u = r.url();
  if (!/quiz|exam|test|dwr|rpc|json/i.test(u)) return;
  const t = await r.text().catch(() => "");
  if (/并发|limit|error|status.*[^0]|code.*[^0]/i.test(t) || t.length < 400) console.log(r.status(), u.slice(0, 150), "=>", t.slice(0, 300).replace(/\s+/g, " "));
});
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/quiz?id=1258730178", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(7000);
console.log("MODAL TEXTS:", await page.locator(".ux-modal_content_content").allInnerTexts().catch(() => []));
console.log("BODY has 开始测验:", (await page.evaluate(() => document.body.innerText)).includes("开始测验"));
await browser.close();
