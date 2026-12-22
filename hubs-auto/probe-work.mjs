import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';
const CHAPTER = process.argv[2] || '582274';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

async function enterCourse() {
  await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3000);
  const mainFr = page.frames().find(f => f.url().includes('/i-smartcourse/base'));
  await mainFr.getByText('课程', { exact: true }).first().click();
  await page.waitForTimeout(5000);
  const listFr = page.frames().find(f => f.url().includes('/wfw/courselist/course3'));
  const title = listFr.getByText('大学英语词汇解析', { exact: false }).first();
  const cardLoc = title.locator('xpath=ancestor::*[.//*[normalize-space(text())="进入学习"]][1]').first();
  const np = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
  await cardLoc.getByText('进入学习', { exact: true }).first().click({ timeout: 8000 });
  const cp = await np;
  await cp.waitForLoadState('domcontentloaded').catch(() => {});
  await cp.waitForTimeout(6000);
  return cp;
}

const cp = await enterCourse();
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click();
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
await toc.locator('#cur' + CHAPTER).click({ timeout: 8000 });
await cp.waitForTimeout(9000);

console.log('URL after open:', cp.url().slice(0, 160));
for (const f of cp.frames()) {
  const u = f.url();
  if (u.includes('cards') || u.includes('work/') || u.includes('video/index') || u.includes('pdf/index')) console.log('FRAME', u.slice(0, 170));
}
// list cards iframes with job status
const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
if (cards) {
  const ifrs = await cards.evaluate(() => [...document.querySelectorAll('iframe')].map(i => ({ cls: i.className, id: i.id, objectid: i.getAttribute('objectid'), src: (i.src || '').slice(0, 120) })));
  console.log('CARDS IFRAMES:', JSON.stringify(ifrs, null, 1));
  // container status
  const cont = await cards.evaluate(() => [...document.querySelectorAll('.ans-attach-ct')].map(c => ({ cls: c.className, job: c.querySelector('.ans-job-icon')?.getAttribute('aria-label') || '', objectid: c.querySelector('iframe')?.getAttribute('objectid') })));
  console.log('CONTAINERS:', JSON.stringify(cont, null, 1));
}
// click 练习题 tab in studentstudy main frame
const ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
const hasTab = await ss.getByText('练习题', { exact: true }).count().catch(() => 0);
console.log('练习题 tab count:', hasTab);
if (hasTab) {
  await ss.getByText('练习题', { exact: true }).first().click({ timeout: 8000 }).catch(e => console.log('TAB ERR', e.message.slice(0, 100)));
  await cp.waitForTimeout(9000);
  for (const f of cp.frames()) {
    const u = f.url();
    if (u.includes('work/') || u.includes('doHomeWorkNew') || u.includes('selectWork')) {
      console.log('WORK FRAME:', u.slice(0, 400));
      if (u.includes('doHomeWorkNew') || u.includes('selectWork')) {
        fs.writeFileSync(ROOT + `/work-${CHAPTER}.html`, await f.content());
        console.log('SAVED work-' + CHAPTER + '.html');
        const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim();
        console.log('TEXT:', txt.slice(0, 1200));
      }
    }
  }
}
await cp.screenshot({ path: ROOT + `/work-${CHAPTER}.png`, fullPage: true }).catch(() => {});
await browser.close();
