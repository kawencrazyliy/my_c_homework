import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://smartcourse.hust.edu.cn/i-smartcourse/base", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(4000);
await page.locator('div[onclick="loginFn()"]').click({ timeout: 8000 }).catch(e => console.log("CLICK_ERR", e.message.slice(0, 80)));
await page.waitForTimeout(12000);
console.log("AFTER LOGIN:", page.url().slice(0, 120), "|", await page.title());
const txt = await page.evaluate(() => document.body.innerText.slice(0, 60)).catch(() => "");
console.log("TEXT:", txt.replace(/\s+/g, " "));
await ctx.storageState({ path: ROOT + "/state.json" });
console.log("STATE_SAVED_AFTER_LOGIN");
// now try the new course platform base
await page.goto("https://smartcourse.hust.edu.cn/i-smartcourse/base", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(7000);
console.log("BASE:", page.url().slice(0, 120), "|", await page.title());
console.log("FRAMES:", page.frames().map(f => f.url().slice(0, 100)).join(" || ").slice(0, 400));
if (page.url().includes("/i-smartcourse/base") || page.frames().some(f => f.url().includes("/i-smartcourse/base"))) {
  await ctx.storageState({ path: ROOT + "/state.json" });
  console.log("BASE_OK_STATE_SAVED");
}
await browser.close();
