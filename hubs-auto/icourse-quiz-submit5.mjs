import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const quizId = "1258730178";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto(`https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/quiz?id=${quizId}`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(6000);
console.log("MODALS AT LOAD:", await page.locator(".ux-modal_content_content").allInnerTexts().catch(() => []));
const checked = await page.evaluate(() => [...document.querySelectorAll(".u-questionItem")].map(q => [...q.querySelectorAll("input")].findIndex(i => i.checked)));
console.log("checked:", JSON.stringify(checked));
console.log("COUNTDOWN:", ((await page.evaluate(() => document.body.innerText)).match(/倒计时[^\n]*/) || ["?"])[0]);
// dismiss load modals
for (let k = 0; k < 6; k++) { const b = page.locator(".ux-modal-btn").filter({ hasText: /^确定$/ }).first(); if (await b.isVisible().catch(() => false)) { const t = await page.locator(".ux-modal_content_content").first().innerText().catch(() => ""); console.log("LOAD MODAL:", t.slice(0, 60)); await b.click().catch(() => {}); await page.waitForTimeout(500); } else break; }
await page.locator(".j-submitBtn").first().click({ timeout: 5000 }).catch(e => console.log("click err", e.message.split("\n")[0]));
await page.waitForTimeout(1500);
const modals = await page.evaluate(() => [...document.querySelectorAll(".ux-modal")].filter(m => m.offsetParent).map(m => m.outerHTML.slice(0, 2500)));
for (const m of modals) console.log("VISIBLE MODAL HTML:", m.replace(/\s+/g, " ").slice(0, 1500));
const btns = await page.evaluate(() => [...document.querySelectorAll("button,a,span,div")].filter(e => e.offsetParent && /^确定$|^确认$|^取消$/.test((e.innerText || "").trim()) && e.children.length === 0).map(e => ({ tag: e.tagName, cls: (e.className || "").toString().slice(0, 80), text: e.innerText.trim() })));
console.log("CANDIDATE BTNS:", JSON.stringify(btns));
// click 确定 in visible modal footer
const okBtn = page.locator(".ux-modal:visible").locator("text=确定").first();
if (await okBtn.count().catch(() => 0)) {
  console.log("CLICKING OK:", (await okBtn.innerText().catch(() => "")).trim());
  await okBtn.click({ timeout: 3000 }).catch(e => console.log("ok click err", e.message.split("\n")[0]));
  await page.waitForTimeout(4000);
}
console.log("AFTER OK MODALS:", await page.locator(".ux-modal_content_content").allInnerTexts().catch(() => []));
await page.waitForTimeout(1000);
const fin = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ");
console.log("FINAL TAIL:", fin.slice(-1200));
await page.screenshot({ path: ROOT + `/icourse-quiz-${quizId}-result.png` });
await page.content().then(h => fs.writeFileSync(ROOT + `/icourse-quiz-${quizId}-result.html`, h));
await browser.close();
