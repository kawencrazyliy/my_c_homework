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
  if (u.includes('smartcourse') && (r.request().resourceType() === 'xhr' || r.request().resourceType() === 'fetch')) xhrs.push(`${r.status()} ${u.slice(0, 180)}`);
});

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(8000);

for (const f of page.frames()) {
  try {
    const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ');
    console.log('\nFRAME', f.url().slice(0, 140));
    console.log('TEXT:', txt.slice(0, 700));
  } catch {}
}

const noteFr = page.frames().find(f => f.url().includes('noteyd-smartcourse/front/pageindex/pc/index.html'));
if (noteFr) {
  fs.writeFileSync(ROOT + '/noteyd-home.html', await noteFr.content());
  console.log('DUMPED noteyd-home.html');
}

// click 课程 in top nav of main frame
const mainFr = page.frames().find(f => f.url().includes('/i-smartcourse/base'));
for (const f of [mainFr, noteFr]) {
  if (!f) continue;
  try {
    const c = await f.getByText('课程', { exact: true }).count();
    console.log('课程 count in', f.url().slice(0, 60), '=', c);
    if (c > 0 && f === mainFr) {
      await f.getByText('课程', { exact: true }).first().click({ timeout: 5000 }).catch(e => console.log('CLICK_C_ERR', e.message));
      await page.waitForTimeout(6000);
      console.log('AFTER CLICK URL:', page.url());
      for (const g of page.frames()) {
        try {
          const txt = (await g.locator('body').innerText()).replace(/\s+/g, ' ');
          console.log('\nFRAME2', g.url().slice(0, 160));
          console.log('TEXT2:', txt.slice(0, 900));
        } catch {}
      }
      await page.screenshot({ path: ROOT + '/menu-courses.png', fullPage: true });
      fs.writeFileSync(ROOT + '/menu-courses.html', await page.content());
    }
  } catch (e) { console.log('ERR', e.message); }
}

console.log('\nXHR LAST:\n' + [...new Set(xhrs)].slice(-30).join('\n'));
await ctx.storageState({ path: STATE });
await browser.close();
