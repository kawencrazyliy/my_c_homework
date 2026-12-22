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
  if (u.includes('smartcourse') && (r.request().resourceType() === 'xhr' || r.request().resourceType() === 'fetch')) xhrs.push(`${r.status()} ${u.slice(0, 190)}`);
});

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

let cp = await enterCourse();
console.log('COURSE:', cp.url().slice(0, 150));
let main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 });
await cp.waitForTimeout(6000);

let toc = cp.frames().find(f => f.url().includes('/studentcourse'));
console.log('TOC:', toc && toc.url().slice(0, 150));
const item = toc.getByText(/^1\.1 /).first();
console.log('ITEM 1.1 COUNT:', await item.count());
const itemHtml = await item.evaluate(el => el.outerHTML.slice(0, 800)).catch(() => '');
console.log('ITEM HTML:', itemHtml);

await item.click({ timeout: 8000 }).catch(e => console.log('CLICK_ERR', e.message));
await cp.waitForTimeout(9000);

console.log('\n=== AFTER OPEN 1.1 ===');
for (const f of cp.frames()) {
  try {
    const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim();
    if (!txt) continue;
    console.log('\nFRAME', f.url().slice(0, 180));
    console.log('TEXT:', txt.slice(0, 600));
  } catch {}
}
for (const f of cp.frames()) {
  const v = await f.$$eval('video', vs => vs.map(v => ({ src: (v.currentSrc || v.src || '').slice(0, 120), duration: v.duration, current: v.currentTime, paused: v.paused, rate: v.playbackRate }))).catch(() => []);
  if (v.length) console.log('VIDEO in', f.url().slice(0, 120), JSON.stringify(v));
}
await cp.screenshot({ path: ROOT + '/vocab-task-1-1.png', fullPage: true }).catch(() => {});
fs.writeFileSync(ROOT + '/vocab-task-1-1.html', await cp.content().catch(() => ''));
console.log('\nXHR AFTER 1.1:\n' + [...new Set(xhrs)].slice(-25).join('\n'));

// now unit test
console.log('\n=== NOW UNIT TEST ===');
await cp.goto('about:blank');
cp = await enterCourse();
main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 });
await cp.waitForTimeout(6000);
toc = cp.frames().find(f => f.url().includes('/studentcourse'));
const test = toc.getByText(/Unit 1\s*单元测试/).first();
console.log('TEST COUNT:', await test.count());
await test.click({ timeout: 8000 }).catch(e => console.log('TEST_CLICK_ERR', e.message));
await cp.waitForTimeout(9000);
console.log('PAGES:');
for (const p of ctx.pages()) { console.log(' -', p.url().slice(0, 180)); }
for (const f of cp.frames()) {
  try {
    const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim();
    if (!txt) continue;
    console.log('\nFRAME', f.url().slice(0, 180));
    console.log('TEXT:', txt.slice(0, 800));
  } catch {}
}
await cp.screenshot({ path: ROOT + '/vocab-test-1.png', fullPage: true }).catch(() => {});
fs.writeFileSync(ROOT + '/vocab-test-1.html', await cp.content().catch(() => ''));
await ctx.storageState({ path: STATE });
await browser.close();
