import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const CHAPTER = process.argv[2];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://smartcourse.hust.edu.cn/i-smartcourse/base", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(3000);
const mainFr = page.frames().find(f => f.url().includes("/i-smartcourse/base"));
await mainFr.getByText("课程", { exact: true }).first().click();
await page.waitForTimeout(5000);
const listFr = page.frames().find(f => f.url().includes("/wfw/courselist/course3"));
const title = listFr.getByText("国家安全教育", { exact: false }).first();
const cardLoc = title.locator('xpath=ancestor::*[.//*[normalize-space(text())="进入学习"]][1]').first();
const np = ctx.waitForEvent("page", { timeout: 15000 }).catch(() => null);
await cardLoc.getByText("进入学习", { exact: true }).first().click({ timeout: 8000 });
const cp = await np;
await cp.waitForLoadState("domcontentloaded").catch(() => {});
await cp.waitForTimeout(6000);
const main = cp.frames().find(f => f.url().includes("/mooc2-ans/mycourse/stu"));
await main.getByText("章节", { exact: true }).first().click();
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes("/mycourse/studentcourse"));
await toc.locator("#cur" + CHAPTER).click({ timeout: 8000 });
await cp.waitForTimeout(9000);
let ss = [...ctx.pages()].flatMap(p => p.frames()).find(f => f.url().includes("/mycourse/studentstudy"));
if (!ss) { console.log("no studentstudy"); }
const frames = [...ctx.pages()].flatMap(p => p.frames());
for (const f of frames) {
  const u = f.url();
  if (!/studentstudy|doHomeWorkNew|selectWork/.test(u)) continue;
  try {
    const els = await f.evaluate(() => [...document.querySelectorAll("a,button,span,div")].filter(e => e.offsetParent !== null && /重做|重新作答|再做/.test(e.textContent || "") && (e.textContent || "").length < 30).map(e => ({ tag: e.tagName, cls: e.className, text: (e.textContent || "").trim().slice(0,30), onclick: (e.getAttribute("onclick")||"").slice(0,80) })));
    console.log("FRAME", u.slice(0,110), "REDO ELS:", JSON.stringify(els).slice(0, 600));
  } catch(e) { console.log("ERR", e.message.slice(0,60)); }
}
await browser.close();
