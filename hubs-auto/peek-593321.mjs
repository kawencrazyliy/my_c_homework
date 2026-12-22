import fs from "node:fs";
import { chromium } from "playwright-core";
import { openCourse, toToc } from "./pending.mjs";
const ROOT = "D:/dsh-workspace/hubs-auto";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const cp = await browser.newContext({ storageState: ROOT + "/state.json", viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = cp.pages()[0];
await openCourse(page);
await toToc(page);
const tf = page.frames().find(f => /mycourse\/studentcourse/.test(f.url()));
await tf.click("#cur593321");
await page.waitForTimeout(9000);
const wf = page.frames().find(f => /doHomeWorkNew/.test(f.url()));
if (!wf) { console.log("NO WORK FRAME", page.frames().map(f => f.url().slice(0, 120)).join("\n")); process.exit(1); }
const txt = await wf.evaluate(() => document.body.innerText);
fs.writeFileSync(ROOT + "/gjaq/quiz-593321-result.txt", txt);
// print questions with 我的答案 / 正确答案 / 得分
const lines = txt.split("\n").map(s => s.trim()).filter(Boolean);
let buf = [];
for (const l of lines) {
  buf.push(l);
  if (/正确答案：|我的答案：|得分：|0分|10分/.test(l)) { /* keep flowing */ }
}
console.log(lines.join("\n").slice(0, 6000));
await browser.close();
