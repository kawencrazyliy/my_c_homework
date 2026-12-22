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
const dismiss = async (max = 10) => {
  let clicked = 0;
  for (let k = 0; k < max; k++) {
    const btn = page.locator(".ux-modal-btn").filter({ hasText: /^确定$|^确认$|^提交$/ }).first();
    if (await btn.count().catch(() => 0) && await btn.isVisible().catch(() => false)) {
      const t = await page.locator(".ux-modal_content_content").first().innerText().catch(() => "");
      console.log("MODAL:", t.replace(/\s+/g, " ").slice(0, 120));
      await btn.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(500);
      clicked++;
    } else break;
  }
  return clicked;
};
await dismiss();
const txt0 = await page.evaluate(() => document.body.innerText);
console.log("COUNTDOWN:", (txt0.match(/倒计时[^\n]*/) || ["?"])[0]);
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
  // click via label, catch modal popping during save
  await lis.nth(idx).locator("label").first().click({ timeout: 2500 }).catch(async () => {
    await lis.nth(idx).evaluate(el => { const inp = el.querySelector("input"); if (inp) inp.click(); }).catch(() => {});
  });
  await page.waitForTimeout(300);
  await dismiss(4);
}
const checked = await page.evaluate(() => [...document.querySelectorAll(".u-questionItem")].map(q => [...q.querySelectorAll("input")].findIndex(i => i.checked)));
console.log("checked indexes:", JSON.stringify(checked));
const sub = page.locator(".j-submitBtn").first();
console.log("submit class:", await sub.getAttribute("class").catch(() => "?"));
await dismiss(4);
await sub.click({ timeout: 5000 }).catch(e => console.log("click err", e.message.split("\n")[0]));
await page.waitForTimeout(2500);
console.log("AFTER SUBMIT modals:", await page.locator(".ux-modal_content_content").allInnerTexts().catch(() => []));
await dismiss(6);
await page.waitForTimeout(2000);
const fin = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ");
console.log("FINAL TAIL:", fin.slice(-900));
await page.screenshot({ path: ROOT + `/icourse-quiz-${quizId}-result.png` });
await page.content().then(h => fs.writeFileSync(ROOT + `/icourse-quiz-${quizId}-result.html`, h));
await browser.close();
