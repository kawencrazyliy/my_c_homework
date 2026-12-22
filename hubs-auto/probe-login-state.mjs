import { chromium } from "playwright-core";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: "state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
try {
  const resp = await page.goto("https://smartcourse.hust.edu.cn/i-smartcourse/base", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(6000);
  console.log("STATUS", resp && resp.status(), "URL", page.url());
  console.log("TITLE", await page.title());
  console.log("FRAMES", page.frames().map(f => f.url().slice(0, 110)).join(" || ").slice(0, 600));
  console.log("TEXT", (await page.locator("body").innerText().catch(() => "")).slice(0, 300).replace(/\s+/g, " "));
  await page.screenshot({ path: "relogin-check.png" });
  fs.writeFileSync("relogin-check.html", await page.content());
} catch (e) { console.log("PROBE ERR", e.message); }
await browser.close();
