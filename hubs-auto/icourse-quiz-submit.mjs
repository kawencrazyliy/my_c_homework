import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const quizId = "1258730178";
const answers = ["A","A","D","D","A","C","A","B","A","A"];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto(`https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/quiz?id=${quizId}`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(7000);
const qs = await page.locator(".u-questionItem").count();
console.log("questions:", qs);
for (let i = 0; i < qs; i++) {
  const q = page.locator(".u-questionItem").nth(i);
  const lis = q.locator("li");
  const n = await lis.count();
  // map option label text to index
  let idx = -1;
  for (let j = 0; j < n; j++) {
    const t = (await lis.nth(j).innerText().catch(() => "")).trim();
    if (t.startsWith(answers[i] + ".") || t.startsWith(answers[i] + "、") || t.startsWith(answers[i] + "．") || t.includes(answers[i] + ".")) { idx = j; break; }
  }
  if (idx < 0) { console.log("no option match for Q" + (i+1), "ans", answers[i]); continue; }
  const input = lis.nth(idx).locator("input").first();
  const type = await input.getAttribute("type");
  if (type === "checkbox") await input.check({ force: true }).catch(() => {}); else await input.check({ force: true }).catch(async () => { await lis.nth(idx).click().catch(() => {}); });
  console.log("Q" + (i+1), "->", answers[i], "checked");
}
const sub = page.locator(".j-submitBtn").first();
console.log("submit class:", await sub.getAttribute("class").catch(() => "?"));
page.on("dialog", async d => { console.log("DIALOG:", d.message()); await d.accept(); });
await sub.click({ timeout: 5000 }).catch(e => console.log("click err", e.message.slice(0, 80)));
await page.waitForTimeout(2000);
// maybe confirm modal
const txt1 = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ");
console.log("AFTER SUBMIT TEXT:", txt1.slice(-1200));
await page.screenshot({ path: ROOT + `/icourse-quiz-${quizId}-result.png` });
await page.content().then(h => fs.writeFileSync(ROOT + `/icourse-quiz-${quizId}-result.html`, h));
// try common confirm buttons
const confirm = page.locator(".u-modal .u-btn-primary, .m-modal .u-btn-primary, .j-okBtn, .u-btn-primary").filter({ hasText: /确定|确认|提交/ }).first();
if (await confirm.count().catch(() => 0)) {
  console.log("CONFIRM FOUND:", (await confirm.innerText().catch(() => "")).trim());
  await confirm.click({ timeout: 3000 }).catch(e => console.log("confirm err", e.message.slice(0, 60)));
  await page.waitForTimeout(5000);
  const txt2 = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ");
  console.log("AFTER CONFIRM TEXT:", txt2.slice(-1500));
  await page.screenshot({ path: ROOT + `/icourse-quiz-${quizId}-result.png` });
  await page.content().then(h => fs.writeFileSync(ROOT + `/icourse-quiz-${quizId}-result.html`, h));
}
await browser.close();
