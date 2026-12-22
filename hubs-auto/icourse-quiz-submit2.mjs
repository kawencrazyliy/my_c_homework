import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const quizId = "1258730178";
const answers = ["A","A","D","D","A","C","A","B","A","A"];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto(`https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/quiz?id=${quizId}`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(6000);
// dismiss any modal
for (let k = 0; k < 6; k++) {
  const ok = page.locator(".u-modal .u-btn-primary, .m-modal .u-btn-primary, .u-btn-primary").filter({ hasText: "确定" }).first();
  if (await ok.count().catch(() => 0) && await ok.isVisible().catch(() => false)) {
    console.log("MODAL TEXT:", (await page.locator(".u-modal, .m-modal").first().innerText().catch(() => "")).replace(/\n/g, " ").slice(0, 80));
    await ok.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(1200);
  } else break;
}
const txt = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ");
console.log("COUNTDOWN:", (txt.match(/倒计时[^|]*/) || ["?"])[0]);
const qs = await page.locator(".u-questionItem").count();
console.log("questions:", qs);
for (let i = 0; i < qs; i++) {
  const q = page.locator(".u-questionItem").nth(i);
  const lis = q.locator("li");
  const n = await lis.count();
  let idx = -1;
  for (let j = 0; j < n; j++) {
    const t = (await lis.nth(j).innerText().catch(() => "")).trim();
    if (t.startsWith(answers[i] + ".") || t.includes(answers[i] + ".")) { idx = j; break; }
  }
  if (idx < 0) { console.log("NO MATCH Q" + (i+1)); continue; }
  const input = lis.nth(idx).locator("input").first();
  await input.check({ force: true }).catch(async () => { await lis.nth(idx).click().catch(() => {}); });
}
console.log("filled");
await page.waitForTimeout(500);
const sub = page.locator(".j-submitBtn").first();
console.log("submit visible:", await sub.isVisible().catch(() => false), "class:", await sub.getAttribute("class").catch(() => "?"));
await sub.click({ timeout: 5000 }).catch(e => console.log("click err", e.message.split("\n")[0]));
await page.waitForTimeout(2500);
console.log("AFTER SUBMIT:", (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ").slice(-900));
// confirm dialogs / modals
for (let k = 0; k < 3; k++) {
  const btns = page.locator(".u-modal .u-btn-primary, .m-modal .u-btn-primary, .u-btn-primary").filter({ hasText: /确定|确认|提交/ });
  const c = await btns.count().catch(() => 0);
  if (c) {
    const t = (await page.locator(".u-modal, .m-modal").first().innerText().catch(() => "")).replace(/\n/g, " ").slice(0, 150);
    console.log("MODAL:", t);
    await btns.first().click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(4000);
  } else break;
}
const fin = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ");
console.log("FINAL:", fin.slice(-1400));
await page.screenshot({ path: ROOT + `/icourse-quiz-${quizId}-result.png` });
await page.content().then(h => fs.writeFileSync(ROOT + `/icourse-quiz-${quizId}-result.html`, h));
await browser.close();
