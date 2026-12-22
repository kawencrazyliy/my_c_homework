import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const quizId = process.argv[2] || "1258730178";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto(`https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/quiz?id=${quizId}`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(7000);
// click agree
const agree = page.locator(".j-agree").first();
if (await agree.count()) { await agree.check({ timeout: 3000 }).catch(async () => { await agree.click().catch(() => {}); }); }
await page.waitForTimeout(800);
const startBtn = page.locator(".j-startBtn").first();
console.log("START BTN class before:", await startBtn.getAttribute("class").catch(() => "?"));
await startBtn.click({ timeout: 5000 }).catch(e => console.log("click err", e.message.slice(0, 80)));
await page.waitForTimeout(6000);
const txt = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ");
console.log("AFTER TEXT:", txt.slice(0, 1500));
await page.screenshot({ path: ROOT + `/icourse-quiz-${quizId}-start.png` });
await page.content().then(h => fs.writeFileSync(ROOT + `/icourse-quiz-${quizId}.html`, h));
// dump question structure
const info = await page.evaluate(() => {
  const qs = [...document.querySelectorAll('[class*=questionItem],[class*=question-item],.j-questionItem,.u-questionItem,li[id^=q]')];
  return qs.slice(0, 3).map(e => ({ tag: e.tagName, cls: e.className.slice(0, 80), id: e.id, html: e.outerHTML.slice(0, 600) }));
});
console.log("QSTRUCT:", JSON.stringify(info, null, 1).slice(0, 3000));
await ctx.storageState({ path: ROOT + "/icourse163-state.json" }).catch(() => {});
await browser.close();
