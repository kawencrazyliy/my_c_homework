import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
const seen = [];
page.on("framenavigated", f => { if (f === page.mainFrame()) seen.push(f.url().slice(0, 120)); });
await page.goto("https://smartcourse.hust.edu.cn/i-smartcourse/base", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(e => console.log("ERR", e.message.slice(0,100)));
await page.waitForTimeout(8000);
console.log("FINAL:", page.url(), "|", await page.title());
console.log("NAVS:", [...new Set(seen)].join("\n  "));
console.log("FRAMES:", page.frames().map(f => f.url().slice(0, 110)).join(" || ").slice(0, 600));
const t = await page.evaluate(() => document.body.innerText.slice(0, 300)).catch(() => "");
console.log("TEXT:", t.replace(/\s+/g, " ").slice(0, 200));
if (page.url().includes("/i-smartcourse/base") || page.frames().some(f => f.url().includes("/i-smartcourse/base"))) {
  await ctx.storageState({ path: ROOT + "/state.json" });
  console.log("BASE_OK_STATE_SAVED");
}
await browser.close();
