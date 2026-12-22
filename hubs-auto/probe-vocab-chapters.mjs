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
  if (u.includes('smartcourse') && (r.request().resourceType() === 'xhr' || r.request().resourceType() === 'fetch')) xhrs.push(`${r.status()} ${u.slice(0, 200)}`);
});

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const mainFr = page.frames().find(f => f.url().includes('/i-smartcourse/base'));
await mainFr.getByText('课程', { exact: true }).first().click();
await page.waitForTimeout(5000);
const listFr = page.frames().find(f => f.url().includes('/wfw/courselist/course3'));
const title = listFr.getByText('大学英语词汇解析', { exact: false }).first();
const cardLoc = title.locator('xpath=ancestor::*[.//*[normalize-space(text())="进入学习"]][1]').first();
const newPagePromise = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
await cardLoc.getByText('进入学习', { exact: true }).first().click({ timeout: 8000 });
const coursePage = await newPagePromise;
await coursePage.waitForLoadState('domcontentloaded').catch(() => {});
await coursePage.waitForTimeout(7000);
console.log('COURSE URL:', coursePage.url(), '|', await coursePage.title());

let main = coursePage.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
console.log('MAIN:', !!main);
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 }).catch(e => console.log('CLICK_ERR', e.message));
await coursePage.waitForTimeout(7000);

for (const f of coursePage.frames()) {
  try {
    const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim();
    if (!txt) continue;
    console.log('\nFRAME', f.url().slice(0, 170));
    console.log('TEXT:', txt.slice(0, 1600));
  } catch {}
}
await coursePage.screenshot({ path: ROOT + '/vocab-chapters.png', fullPage: true });
fs.writeFileSync(ROOT + '/vocab-chapters.html', await coursePage.content());
console.log('\nXHR:\n' + [...new Set(xhrs)].slice(-30).join('\n'));
await ctx.storageState({ path: STATE });
await browser.close();
