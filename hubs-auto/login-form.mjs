import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage();
await page.goto("https://hubs.hust.edu.cn/login", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(1200);
const fields = await page.$$eval("input,button,select,a", els => els.map(e => ({
  tag: e.tagName, type: e.type || "", id: e.id || "", name: e.name || "",
  cls: (e.className || "").toString().slice(0, 60),
  ph: e.placeholder || "", text: (e.innerText || "").trim().slice(0, 30), href: e.getAttribute("href") || ""
})));
console.log(JSON.stringify(fields, null, 1));
const forms = await page.$$eval("form", fs => fs.map(f => ({ action: f.action, method: f.method })));
console.log("FORMS:", JSON.stringify(forms));
await browser.close();
