import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

async function enterVocab() {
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

const cp = await enterVocab();
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 });
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/studentcourse'));
await toc.locator('text=balance').first().click({ timeout: 8000 });
await cp.waitForTimeout(8000);

const ss = cp.frames().find(f => f.url().includes('/mooc-smartcourse/mycourse/studentstudy'));
const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
if (cards) {
  const icons = await cards.evaluate(() => [...document.querySelectorAll('[class*=job-icon], .ans-job-icon')].map(e => ({
    cls: e.className, label: e.getAttribute('aria-label'), text: (e.textContent || '').replace(/\s+/g, ' ').slice(0, 120),
    html: e.outerHTML.slice(0, 500)
  })));
  console.log('JOB ICONS:', JSON.stringify(icons, null, 1).slice(0, 2500));
  const pdf = await cards.evaluate(() => [...document.querySelectorAll('iframe')].map(i => ({ src: i.getAttribute('src'), cls: i.className, objectid: i.getAttribute('objectid') })));
  console.log('PDF IFRAME:', JSON.stringify(pdf, null, 1));
}

// find the 练习题 tab
const tabs = await ss.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.children.length === 0 && /练习题|学习材料/.test(e.textContent || '')).map(e => ({
  tag: e.tagName, cls: e.className, text: e.textContent.trim().slice(0, 30), html: e.outerHTML.slice(0, 300), parent: (e.parentElement?.outerHTML || '').slice(0, 500)
})));
console.log('TABS:', JSON.stringify(tabs, null, 1).slice(0, 2500));

const tab = ss.getByText('练习题', { exact: false }).first();
console.log('练习题 count:', await ss.getByText('练习题', { exact: false }).count());
await tab.click({ timeout: 6000 }).catch(e => console.log('TAB CLICK ERR', e.message.slice(0, 200)));
await cp.waitForTimeout(8000);

console.log('\n=== FRAMES AFTER 练习题 ===');
for (const f of cp.frames()) {
  if (!f.url().includes('smartcourse')) continue;
  const txt = await f.locator('body').innerText().catch(() => '');
  console.log('\nURL:', f.url().replace('https://smartcourse.hust.edu.cn', '').slice(0, 170));
  console.log('TEXT:', txt.replace(/\s+/g, ' ').slice(0, 500));
}
await cp.screenshot({ path: ROOT + '/vocab-exercise.png', fullPage: true }).catch(() => {});
// save the exercise frame html
for (const f of cp.frames()) {
  try {
    if (f.url().includes('doHomeWork') || f.url().includes('work') && !f.url().includes('studentstudy')) {
      fs.writeFileSync(ROOT + '/vocab-exercise-frame.html', await f.content());
    }
  } catch {}
}
await ctx.storageState({ path: STATE });
await browser.close();
