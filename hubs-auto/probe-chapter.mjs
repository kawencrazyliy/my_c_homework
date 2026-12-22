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
console.log('COURSES:', JSON.stringify(list.study.map(c => ({ name: c.name, url: c.url, courseId: c.courseId, clazzId: c.clazzId })), null, 1));

const target = list.study.find(c => c.name.includes('专业概论'));
console.log('OPEN:', target && target.name);
await page.goto('https://smartcourse.hust.edu.cn' + target.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(7000);
console.log('COURSE URL:', page.url());

// main frame
const main = page.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
console.log('MAIN FRAME:', main ? main.url() : 'not found');

// click 章节
const chapterTab = main.getByText('章节', { exact: true }).first();
console.log('CHAPTER TAB COUNT:', await chapterTab.count());
await chapterTab.click({ timeout: 8000 }).catch(e => console.log('CLICK_ERR', e.message));
await page.waitForTimeout(8000);

for (const f of page.frames()) {
  try {
    const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 1200);
    console.log('\n--- FRAME', f.url().slice(0, 150), '\n' + txt);
  } catch {}
}
await page.screenshot({ path: ROOT + '/chapters.png', fullPage: true });
fs.writeFileSync(ROOT + '/chapters.html', await page.content());
console.log('\nXHR AFTER CLICK:\n' + xhrs.slice(-40).join('\n'));
await ctx.storageState({ path: STATE });
await browser.close();
