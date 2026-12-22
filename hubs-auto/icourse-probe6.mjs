import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
await page.goto("https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/content", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(e => console.log("goto err", e.message.slice(0,100)));
await page.waitForTimeout(9000);
const n = await page.locator(".m-learnChapterNormal").count();
console.log("chapters", n);
for (let i = 0; i < n; i++) {
  const up = page.locator(".m-learnChapterNormal").nth(i).locator(".j-up").first();
  if (await up.isVisible().catch(() => false)) {
    await up.click().catch(() => {});
    await page.waitForTimeout(900);
  }
}
await page.waitForTimeout(1500);
const data = await page.evaluate(() => {
  const chapters = [...document.querySelectorAll(".m-learnChapterNormal")].map(ch => {
    const name = ch.querySelector(".j-titleName")?.innerText.trim() || "";
    const lessons = [...ch.querySelectorAll(".u-learnLesson")].map(l => ({
      cls: l.className,
      name: l.querySelector(".j-name")?.innerText.trim() || "",
      info: l.querySelector(".j-info")?.innerText.trim() || "",
      retry: l.querySelector(".j-retry")?.innerText.trim() || "",
      learned: !!l.querySelector(".learned"), checked: !!l.querySelector(".circle.checked"),
      src: [...l.querySelectorAll(".sourceList .lsicon")].map(s => ({ cid: s.getAttribute("data-cid"), cls: s.className, text: s.innerText.trim().slice(0, 60), title: s.getAttribute("title") })),
      html: l.outerHTML.replace(/\s+/g, " ").slice(0, 700)
    }));
    return { name, lessons };
  });
  return { chapters, text: document.body.innerText };
});
fs.writeFileSync(ROOT + "/icourse-structure.json", JSON.stringify(data.chapters, null, 1));
console.log(JSON.stringify(data.chapters, null, 1).slice(0, 8000));
fs.writeFileSync(ROOT + "/icourse-learn-expanded.html", await page.content());
await page.screenshot({ path: ROOT + "/icourse-expanded.png", fullPage: true }).catch(() => {});
await browser.close();
