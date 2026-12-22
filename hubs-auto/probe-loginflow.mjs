import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
const log = [];
page.on("framenavigated", f => { if (f === page.mainFrame()) log.push("NAV " + f.url().slice(0, 140)); });
ctx.on("page", p => { log.push("NEWPAGE " + p.url().slice(0, 140)); p.on("framenavigated", f => { if (f === p.mainFrame()) log.push("NAV2 " + f.url().slice(0, 140)); }); });
await page.goto("https://smartcourse.hust.edu.cn/i-smartcourse/base", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(5000);
await page.locator('div[onclick="loginFn()"]').click({ timeout: 8000 }).catch(e => log.push("CLICK_ERR " + e.message.slice(0, 100)));
await page.waitForTimeout(15000);
console.log(log.join("\n"));
for (const p of ctx.pages()) {
  console.log("PAGE:", p.url().slice(0, 160), "|", await p.title().catch(() => "?"));
  const t = await p.evaluate(() => document.body.innerText.slice(0, 200)).catch(() => "");
  console.log("  TEXT:", t.replace(/\s+/g, " ").slice(0, 150));
  console.log("  FRAMES:", p.frames().map(f => f.url().slice(0, 90)).join(" || ").slice(0, 400));
}
if (ctx.pages().some(p => p.url().includes("/i-smartcourse/base") || p.frames().some(f => f.url().includes("/i-smartcourse/base")))) {
  await ctx.storageState({ path: ROOT + "/state.json" });
  console.log("BASE_OK_STATE_SAVED");
}
await browser.close();
