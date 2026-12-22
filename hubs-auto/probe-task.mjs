import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

const xhrs = [];
page.on('response', r => {
  const u = r.url();
  const t = r.request().resourceType();
  if (u.includes('smartcourse') && (t === 'xhr' || t === 'fetch')) xhrs.push(`${r.status()} ${r.request().method()} ${u.slice(0, 200)}`);
});

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const list = await page.evaluate(async () => {
  const r = await fetch('/fyportal-smartcourse/fyportal/hzkj/getCourseList', { credentials: 'include' });
  return r.json();
});
const course = list.study.find(c => c.name.includes('实验室安全'));
console.log('COURSE:', course.name);
await page.goto('https://smartcourse.hust.edu.cn' + course.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(7000);
let main = page.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click().catch(e => console.log('CLICK_ERR', e.message));
await page.waitForTimeout(6000);

let toc = page.frames().find(f => f.url().includes('/studentcourse'));
console.log('TOC FRAME:', toc ? toc.url() : 'none');
const first = toc.getByText('1.1 实验室安全文化与概念').first();
console.log('FIRST COUNT:', await first.count());
const newPagePromise = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
await first.click({ timeout: 8000 }).catch(e => console.log('CLICK_CH_ERR', e.message));
const np = await newPagePromise;
await page.waitForTimeout(9000);
if (np) { console.log('NEW PAGE:', np.url(), '|', await np.title()); }

const cur = np || page;
for (const f of cur.frames()) {
  let txt = '';
  try { txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim().slice(0, 700); } catch {}
  console.log('\nFRAME:', f.url().slice(0, 170));
  console.log('TEXT:', txt);
}

console.log('\nVIDEOS:');
for (const f of cur.frames()) {
  const v = await f.$$eval('video', vs => vs.map(v => ({ src: v.currentSrc || v.src, duration: v.duration, current: v.currentTime, paused: v.paused, rate: v.playbackRate }))).catch(() => []);
  if (v.length) console.log(f.url().slice(0, 120), JSON.stringify(v));
}

await cur.screenshot({ path: ROOT + '/task-first.png', fullPage: true }).catch(() => {});
fs.writeFileSync(ROOT + '/task-first.html', await cur.content().catch(() => ''));
console.log('\nXHR AFTER OPEN:\n' + xhrs.slice(-45).join('\n'));
await ctx.storageState({ path: STATE });
await browser.close();
