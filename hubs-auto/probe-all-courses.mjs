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
  if (u.includes('smartcourse') && (t === 'xhr' || t === 'fetch')) xhrs.push(`${r.status()} ${u.slice(0, 170)}`);
});

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const list = await page.evaluate(async () => {
  const r = await fetch('/fyportal-smartcourse/fyportal/hzkj/getCourseList', { credentials: 'include' });
  return r.json();
});

for (const course of list.study) {
  console.log('\n\n########## COURSE:', course.name, '##########');
  await page.goto('https://smartcourse.hust.edu.cn' + course.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(7000);
  let main = page.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
  if (!main) { console.log('NO MAIN FRAME, url=', page.url()); continue; }

  for (const tab of ['章节', '作业']) {
    console.log('\n=== TAB:', tab);
    const t = main.getByText(tab, { exact: true }).first();
    if (await t.count() === 0) { console.log('tab not found'); continue; }
    await t.click({ timeout: 8000 }).catch(e => console.log('CLICK_ERR', e.message));
    await page.waitForTimeout(6000);
    main = page.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu')) || main;
    for (const f of page.frames()) {
      try {
        const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim();
        if (!txt) continue;
        console.log('FRAME', f.url().slice(0, 130));
        console.log('TEXT:', txt.slice(0, 600));
      } catch {}
    }
    const safe = course.name.replace(/[^\w\u4e00-\u9fa5]/g, '_');
    await page.screenshot({ path: `${ROOT}/tab-${safe}-${tab}.png`, fullPage: true }).catch(() => {});
  }
}

console.log('\n\n=== RECENT XHR ===\n' + [...new Set(xhrs)].slice(-50).join('\n'));
await ctx.storageState({ path: STATE });
await browser.close();
