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
cp.on('request', r => {
  const u = r.url();
  if (u.includes('/multimedia/log')) console.log(`\n[LOG] ${u.slice(0, 700)}`);
});
cp.on('response', async r => {
  if (r.url().includes('/multimedia/log')) console.log('[LOG-RESP]', r.status(), (await r.text().catch(() => '')).slice(0, 200));
});

const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 });
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/studentcourse'));
await toc.locator('text=balance').first().click({ timeout: 8000 });
await cp.waitForTimeout(9000);

const vf = cp.frames().find(f => f.url().includes('/ananas/modules/video/index.html'));
if (!vf) { console.log('NO VIDEO FRAME'); await browser.close(); process.exit(1); }

const state = () => vf.evaluate(() => {
  const v = document.querySelector('video');
  return v ? { cur: +v.currentTime.toFixed(2), dur: v.duration ? Math.round(v.duration) : null, paused: v.paused, rate: v.playbackRate } : null;
}).catch(e => ({ err: e.message }));

console.log('INIT', JSON.stringify(await state()));
const playBtn = vf.locator('.vjs-big-play-button');
if (await playBtn.count()) await playBtn.first().click({ timeout: 5000 }).catch(e => console.log('PLAYBTN ERR', e.message.slice(0, 120)));
await cp.waitForTimeout(8000);
console.log('AFTER 8s', JSON.stringify(await state()));

// try speed 2 on an unfinished task
await vf.evaluate(() => { const v = document.querySelector('video'); v.playbackRate = 2; }).catch(e => console.log('RATE ERR', e.message.slice(0, 120)));
await cp.waitForTimeout(2000);
console.log('AFTER RATE=2 +2s', JSON.stringify(await state()));
await cp.waitForTimeout(6000);
console.log('AFTER RATE=2 +8s', JSON.stringify(await state()));

// try seek forward
await vf.evaluate(() => { const v = document.querySelector('video'); v.currentTime = Math.min(v.duration - 5, v.currentTime + 60); }).catch(e => console.log('SEEK ERR', e.message.slice(0, 120)));
await cp.waitForTimeout(3000);
console.log('AFTER SEEK', JSON.stringify(await state()));

// wait to reach 60s of watch (log)
for (let i = 0; i < 5; i++) {
  await cp.waitForTimeout(10000);
  console.log(`T${i}`, JSON.stringify(await state()));
}
// check page text in cards for hints
const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
if (cards) console.log('CARDS TEXT:', (await cards.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300));
await cp.screenshot({ path: ROOT + '/video-restrict.png', fullPage: true }).catch(() => {});
await ctx.storageState({ path: STATE });
await browser.close();
