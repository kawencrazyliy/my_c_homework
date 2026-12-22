import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/content", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(9000);
for (const tab of ["测验与作业", "考试"]) {
  console.log("\n===== TAB", tab, "=====");
  await page.locator(".ant-menu-item", { hasText: tab }).first().click().catch(e => console.log("click err", e.message.slice(0, 80)));
  await page.waitForTimeout(7000);
  const t = await page.evaluate(() => document.body.innerText);
  console.log("URL", page.url().slice(0, 160));
  console.log(t.slice(0, 2500).replace(/\n{2,}/g, "\n"));
  const links = await page.evaluate(() => [...document.querySelectorAll("a,button,div[class*='btn'],span[class*='btn'],[class*='exam'],[class*='quiz'],[class*='test']")].map(e => ({ tag: e.tagName, cls: (e.className||"").toString().slice(0, 60), text: (e.innerText||"").trim().slice(0, 40), href: e.getAttribute("href") || "" })).filter(x => x.text).slice(0, 40));
  console.log("CLICKABLE", JSON.stringify(links).slice(0, 2500));
  await page.screenshot({ path: ROOT + "/icourse-tab-" + (tab === "考试" ? "exam" : "quiz") + ".png", fullPage: true }).catch(() => {});
  fs.writeFileSync(ROOT + "/icourse-tab-" + (tab === "考试" ? "exam" : "quiz") + ".txt", t);
}
await browser.close();
