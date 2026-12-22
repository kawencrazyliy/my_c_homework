import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://smartcourse.hust.edu.cn/i-smartcourse/base", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(6000);
const info = await page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll("a,button,span,div,li")) {
    const t = (el.innerText || "").trim();
    if (t === "登录" || (t.includes("登录") && t.length < 12)) {
      let a = el.closest("a");
      out.push({ tag: el.tagName, text: t, href: a ? a.href : "", onclick: (el.getAttribute("onclick") || "").slice(0, 200), cls: (el.className || "").toString().slice(0, 60) });
      if (out.length > 12) break;
    }
  }
  return out;
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
