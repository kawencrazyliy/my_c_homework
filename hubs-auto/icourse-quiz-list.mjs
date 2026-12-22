import { chromium } from "playwright-core";
const ROOT = "D:/dsh-workspace/hubs-auto";
const LIST = "https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/testlist";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ storageState: ROOT + "/icourse163-state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
const out = [];
for (let i = 0; i < 4; i++) {
  await page.goto(LIST, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(7000);
  const items = page.locator(".u-quizHwListItem");
  const cnt = await items.count();
  if (i >= cnt) { console.log("no item", i, "cnt", cnt); break; }
  const it = items.nth(i);
  const title = (await it.locator(".j-name, .u-quizHwListTitle, .title").first().innerText().catch(() => "")).trim() || (await it.innerText()).split("\n")[0];
  const txt = (await it.innerText()).replace(/\n+/g, " | ").slice(0, 120);
  await it.locator(".j-quizBtn").first().click({ timeout: 6000 }).catch(e => console.log("click err", e.message.slice(0, 60)));
  await page.waitForTimeout(5000);
  const url = page.url();
  const id = (url.match(/[?&]id=(\d+)/) || [])[1] || "";
  out.push({ i, id, txt: txt.slice(0, 80) });
  console.log(i, id, "|", txt);
  await page.goto("about:blank");
  await page.waitForTimeout(500);
}
console.log("DONE", JSON.stringify(out));
await browser.close();
