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
const cleanModals = async () => { for (let k = 0; k < 6; k++) { const b = page.locator(".ux-modal-btn").filter({ hasText: /^确定$/ }).first(); if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await page.waitForTimeout(400); } else break; } };
await cleanModals();
const qs = await page.locator(".u-questionItem").count();
for (let i = 0; i < qs; i++) {
  const q = page.locator(".u-questionItem").nth(i);
  const lis = q.locator("li");
  const n = await lis.count();
  let idx = -1;
  for (let j = 0; j < n; j++) { const t = (await lis.nth(j).innerText().catch(() => "")).trim(); if (t.startsWith(answers[i] + ".") || t.includes(answers[i] + ".")) { idx = j; break; } }
  if (idx < 0) { console.log("NO MATCH Q" + (i+1)); continue; }
  const already = await lis.nth(idx).locator("input").isChecked().catch(() => false);
  if (!already) { await lis.nth(idx).locator("label").first().click({ timeout: 2500 }).catch(async () => { await lis.nth(idx).evaluate(el => { const inp = el.querySelector("input"); if (inp) inp.click(); }).catch(() => {}); }); await page.waitForTimeout(400); }
  await cleanModals();
}
const checked = await page.evaluate(() => [...document.querySelectorAll(".u-questionItem")].map(q => [...q.querySelectorAll("input")].findIndex(i => i.checked)));
console.log("checked:", JSON.stringify(checked));
console.log("COUNTDOWN:", ((await page.evaluate(() => document.body.innerText)).match(/倒计时[^\n]*/) || ["?"])[0]);
await cleanModals();
await page.locator(".j-submitBtn").first().click({ timeout: 5000 }).catch(e => console.log("submit click err", e.message.split("\n")[0]));
await page.waitForTimeout(1500);
const okTxt = page.locator(".j-ok-txt:visible").first();
console.log("ok visible:", await okTxt.isVisible().catch(() => false));
if (await okTxt.isVisible().catch(() => false)) { await okTxt.click({ timeout: 3000 }).catch(e => console.log("ok err", e.message.split("\n")[0])); }
await page.waitForTimeout(6000);
console.log("AFTER CLICK modals:", await page.locator(".ux-modal_content_content").allInnerTexts().catch(() => []));
const fin = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ");
console.log("FINAL TAIL:", fin.slice(-900));
await page.screenshot({ path: ROOT + `/icourse-quiz-${quizId}-result.png` });
await page.content().then(h => fs.writeFileSync(ROOT + `/icourse-quiz-${quizId}-result.html`, h));
await browser.close();
