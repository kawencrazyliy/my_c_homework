import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://hubs.hust.edu.cn/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(800);
console.log("before click:", page.url());
await Promise.all([
  page.waitForNavigation({ timeout: 20000 }).catch(() => {}),
  page.locator("button", { hasText: "登录" }).first().click(),
]);
await page.waitForTimeout(1500);
console.log("after click:", page.url());
console.log("TITLE:", await page.title());
const fields = await page.$$eval("input,button,select,img", els => els.map(e => ({
  tag: e.tagName, type: e.type || "", id: e.id || "", name: e.name || "",
  ph: e.placeholder || "", text: (e.innerText || e.value || "").trim().slice(0, 30),
  src: e.getAttribute("src") ? (e.getAttribute("src")||"").slice(0,80) : ""
})));
console.log(JSON.stringify(fields, null, 1));
await page.screenshot({ path: "sso.png", fullPage: false });
await browser.close();
