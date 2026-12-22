import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

let studyCourseJson = null;
page.on('response', async r => {
  const u = r.url();
  if (u.includes('getStudyCourse')) {
    try {
      const j = await r.json();
      studyCourseJson = j;
      console.log('getStudyCourse URL:', u.slice(0, 300));
      console.log('TOP KEYS:', Object.keys(j));
    } catch (e) { console.log('JSON_ERR', e.message); }
  }
});

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const mainFr = page.frames().find(f => f.url().includes('/i-smartcourse/base'));
await mainFr.getByText('课程', { exact: true }).first().click();
await page.waitForTimeout(6000);

let listFr = page.frames().find(f => f.url().includes('/wfw/courselist/course3'));
console.log('LIST FRAME:', listFr && listFr.url());

if (studyCourseJson) {
  const s = JSON.stringify(studyCourseJson);
  const i = s.indexOf('大学英语词汇');
  console.log('\nJSON around 大学英语词汇:\n' + (i >= 0 ? s.slice(Math.max(0, i - 900), i + 900) : 'NOT FOUND') );
}

const title = listFr.getByText('大学英语词汇解析', { exact: false }).first();
console.log('TITLE COUNT:', await title.count());
const box = await title.evaluateHandle(el => el.closest('li, .course-item, [class*="item"]') || el.parentElement).catch(e => null);
if (box) {
  const html = await box.evaluate(el => el.outerHTML.slice(0, 1500)).catch(() => '');
  console.log('CARD HTML:', html);
}

// click 进入学习 in the same card
const cardLoc = title.locator('xpath=ancestor::*[.//*[normalize-space(text())="进入学习"]][1]').first();
console.log('CARD COUNT:', await cardLoc.count());
const enter = cardLoc.getByText('进入学习', { exact: true }).first();
console.log('ENTER COUNT:', await enter.count());
const newPagePromise = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
await enter.click({ timeout: 8000 }).catch(e => console.log('ENTER_CLICK_ERR', e.message));
const np = await newPagePromise;
await page.waitForTimeout(8000);

console.log('NEW PAGE:', np ? np.url() : 'none');
for (const p of ctx.pages()) {
  let url = '', title = '';
  try { url = p.url(); title = await p.title(); } catch {}
  console.log('PAGE:', url, '|', title);
}
const cur = np || page;
console.log('\nCURRENT URL:', cur.url());
for (const f of cur.frames()) {
  try {
    console.log('\nFRAME', f.url().slice(0, 180));
    console.log('TEXT:', (await f.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 800));
  } catch {}
}
await cur.screenshot({ path: ROOT + '/vocab2.png', fullPage: true }).catch(() => {});
fs.writeFileSync(ROOT + '/vocab2.html', await cur.content().catch(() => ''));
await ctx.storageState({ path: STATE });
await browser.close();
